// Prueba de humo de extremo a extremo (sin dependencias): abre la app compilada en Chrome headless
// mediante el protocolo DevTools y juega la primera lección en cada idioma.
//   npm run build && npx vite preview --port 4391 --strictPort &   (o cualquier servidor estático)
//   node e2e/smoke.mjs [url]
// Variables: CHROME (ruta del navegador), SMOKE_URL. Sale con código ≠ 0 si algo falla.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { placementTiers, tierQuestions } from '../src/lib/placement.js';
import { buildChart } from '../src/trading/market.js';
import { solved, TRADING_SIMS } from '../src/trading/solve.js';
import { costSolved } from '../src/aws/prices.js';

const URL_BASE = process.argv[2] || process.env.SMOKE_URL || 'http://localhost:4391/AprendeIA/';
const PORT = 9300 + Math.floor(Math.random() * 600);
const CANDIDATES = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];
const CHROME = CANDIDATES.find((p) => p && existsSync(p));
if (!CHROME) throw new Error('No se encontró Chrome; define CHROME=/ruta/al/navegador');

// Presupuestos medidos en un navegador real (Lighthouse CI añade LCP, TBT y CLS).
const MIN_FPS = 45;
const MAX_LOAD_MS = 1500;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'aprendeia-smoke-'));
const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--no-sandbox',
    'about:blank',
  ],
  { stdio: 'ignore' },
);
const failures = [];
const cleanup = () => {
  chrome.kill();
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    /* ya borrado */
  }
};
process.on('exit', cleanup);

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      /* Chrome aún arrancando */
    }
    await sleep(200);
  }
  throw new Error('Chrome no respondió');
}
const ws = new WebSocket(await connect());
await new Promise((r) => (ws.onopen = r));
let seq = 0;
const pending = new Map();
const errors = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) {
    pending.get(d.id)(d);
    pending.delete(d.id);
  }
  if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map((a) => a.value ?? a.description).join(' '));
};
const send = (method, params = {}) =>
  new Promise((r) => {
    const id = ++seq;
    pending.set(id, r);
    ws.send(JSON.stringify({ id, method, params }));
  });
async function ev(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'error al evaluar');
  return r.result?.result?.value;
}
async function waitFor(expr, ms = 8000) {
  for (let t = 0; t < ms; t += 100) {
    if (await ev(`!!(${expr})`)) return;
    await sleep(100);
  }
  console.log('Pantalla:', await ev(`location.href + ' | ' + document.body.innerText.slice(0, 500)`), errors);
  throw new Error('Tiempo agotado esperando: ' + expr);
}
function check(cond, msg) {
  if (!cond) failures.push(msg);
  console.log(`${cond ? '✓' : '✗'} ${msg}`);
}

await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

const HELPERS = `
  window.$label = (b) => [...b.childNodes].filter((n) => !(n.classList && n.classList.contains('key'))).map((n) => n.textContent).join('').trim().replace(/\\s+/g, ' ');
  window.$click = (text, sel = '.lesson-body button') => {
    const b = [...document.querySelectorAll(sel)].filter((x) => !x.disabled).find((x) => [$label(x), $label(x).replace(/^\\d /, '')].includes(text));
    if (!b) throw new Error('No hay botón: ' + text); b.click();
  };
  true`;

/** Toque real (con coordenadas) sobre una vela del gráfico. */
async function tapChart(s, i) {
  const n = buildChart(s.chart).candles.length;
  const [x, y] = await ev(
    `(() => { const svg = document.querySelector('.tc svg'); svg.scrollIntoView({ block: 'center' }); const r = svg.getBoundingClientRect(); return [r.left + (r.width * 310 * ${(i + 0.5) / n}) / 360, r.top + r.width * 0.3]; })()`,
  );
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await sleep(60);
}

async function answer(s, ui) {
  const q = JSON.stringify;
  if (s.type === 'mc') await ev(`$click(${q(s.options[s.answer])})`);
  else if (s.type === 'tf') await ev(`$click(${q(s.answer ? ui.ex.true : ui.ex.false)})`);
  else if (s.type === 'fill') await ev(`$click(${q(s.answer)})`);
  else if (s.type === 'order')
    for (const it of s.items) {
      await ev(`$click(${q(it)}, '.bank button')`);
      await sleep(80);
    }
  else if (s.type === 'classify')
    for (let i = 0; i < s.items.length; i++)
      await ev(`document.querySelectorAll('.classify .item')[${i}].querySelectorAll('button')[${s.items[i].cat}].click()`);
  else if (s.type === 'match')
    for (const [a, b] of s.pairs) {
      await ev(`$click(${q(a)}, '.match .col:first-child button')`);
      await sleep(80);
      await ev(`$click(${q(b)}, '.match .col:nth-child(2) button')`);
      await sleep(80);
    }
  else if (s.type === 'spot') for (const x of s.segments.filter((y) => y.wrong)) await ev(`$click(${q(x.text.trim())}, '.lesson-body button')`);
  else if (s.type === 'calc' || s.type === 'cost')
    await ev(
      `(() => { const i = document.querySelector('.tc-input input'); i.value = ${q(String(s.answer).replace('.', ','))}; i.dispatchEvent(new Event('input', { bubbles: true })); })()`,
    );
  else if (s.type === 'candle') await tapChart(s, s.answer[Math.floor(s.answer.length / 2)]);
  else if (s.type === 'level') {
    // Un toque cualquiera y, desde ahí, los botones − y + hasta entrar en la zona.
    await tapChart(s, 3);
    const price = `Number(document.querySelector('.tc-ctl strong').textContent.replace(/[^\\d,]/g, '').replace(',', '.'))`;
    for (let i = 0; i < 80; i++) {
      const p = await ev(price);
      if (p >= s.zone[0] && p <= s.zone[1]) break;
      await ev(`document.querySelectorAll('.tc-ctl > button')[${p < s.zone[0] ? 1 : 0}].click()`);
      await sleep(15);
    }
  } else if (s.type === 'sim' && TRADING_SIMS.includes(s.sim)) {
    const [lo, hi, inc] = s.range;
    let x = lo;
    while (x < hi && !solved(s, x)) x += inc;
    await ev(`(() => { const i = document.querySelector('input[type=range]'); i.value = ${x}; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  } else if (s.type === 'policy') {
    for (const i of s.answer.actions) await ev(`$click(${q(s.actions[i])}, '.aw-policy fieldset .aw-chip')`);
    await ev(`$click(${q(s.resources[s.answer.resource])}, '.aw-policy [role=radio]')`);
    if (s.conditions) await ev(`$click(${q(s.conditions[s.answer.condition].label)}, '.aw-policy [role=radio]')`);
  } else if (s.type === 'vpc') {
    for (const it of s.items) {
      await ev(`document.querySelector('.aw-tray [data-piece="${it.res}"]').click()`);
      await sleep(40);
      await ev(`document.querySelector('.aw-drop[data-zone="${it.zone}"]').click()`);
      await sleep(40);
    }
  } else if (s.type === 'tfplan') {
    if (s.ask === 'destroyed') for (const i of s.answer) await ev(`document.querySelector('[data-res="${i}"]').click()`);
    else
      for (const [i, n] of s.answer.entries())
        for (let k = 0; k < n; k++) {
          await ev(`document.querySelector('[data-more="${i}"]').click()`);
          await sleep(30);
        }
  } else if (s.type === 'sim' && s.sim === 'awscost') {
    // La primera combinación de controles que cumple el objetivo, puesta control a control.
    const states = Object.entries(s.range).reduce(
      (acc, [k, [lo, hi, inc = 1]]) => acc.flatMap((o) => Array.from({ length: Math.round((hi - lo) / inc) + 1 }, (_, i) => ({ ...o, [k]: lo + i * inc }))),
      [{}],
    );
    for (const [k, v] of Object.entries(states.find((x) => costSolved(s, x)))) {
      await ev(
        `(() => { const c = document.querySelector('[data-control="${k}"]'); const i = c.querySelector('input'); if (!i) return c.querySelector('[data-value="${v}"]').click(); i.value = ${v}; i.dispatchEvent(new Event('input', { bubbles: true })); })()`,
      );
      await sleep(40);
    }
  } else throw new Error('Tipo no soportado en la prueba de humo: ' + s.type);
}

for (const locale of ['es', 'en']) {
  console.log(`\n— ${locale} —`);
  const ui = JSON.parse(readFileSync(new URL(`../src/i18n/${locale}.json`, import.meta.url)));
  const unit = JSON.parse(readFileSync(new URL(`../src/content/courses/ia/${locale}/units/u1.json`, import.meta.url)));
  const lesson = unit.lessons[0];
  errors.length = 0;
  await send('Page.navigate', { url: URL_BASE });
  await waitFor(`document.querySelector('#app')?.children.length`);
  await ev(`localStorage.clear(); localStorage.setItem('aprendeia:locale', '${locale}'); true`);
  await send('Page.reload');
  // Bienvenida: en español, prueba de nivel (aprueba el tramo 1 y falla el 2 → unidad 3); en inglés, desde cero.
  await waitFor(`document.querySelector('.onb-next')`);
  await ev(`document.querySelector('.onb-next').click()`);
  // Elección de curso: el primero (IA) viene marcado.
  await waitFor(`document.querySelector('.course-card[aria-checked="true"]')`);
  check((await ev(`document.querySelectorAll('.course-card').length`)) >= 3, 'la bienvenida ofrece varios cursos');
  await ev(`document.querySelector('.onb-next').click()`);
  await waitFor(`document.querySelector('.goal-pick')`);
  await ev(`document.querySelector('.onb-next').click()`);
  await waitFor(`document.querySelector('.onb-test')`);
  if (locale === 'es') {
    await ev(`document.querySelector('.onb-test').click()`);
    const ids = JSON.parse(readFileSync(new URL('../src/content/courses/ia/course.json', import.meta.url))).units.map((u) => u.id);
    const unitOf = (id) => JSON.parse(readFileSync(new URL(`../src/content/courses/ia/es/units/${id}.json`, import.meta.url)));
    const tiers = placementTiers(ids);
    for (const [ti, wantRight] of [
      [0, true],
      [1, false],
    ]) {
      for (const q of tierQuestions(unitOf(tiers[ti][0]), unitOf(tiers[ti][1]))) {
        await waitFor(`document.querySelector('.placement .options')`);
        await ev(HELPERS);
        const pick =
          q.type === 'tf' ? (q.answer === wantRight ? ui.ex.true : ui.ex.false) : q.options[wantRight ? q.answer : (q.answer + 1) % q.options.length];
        await ev(`$click(${JSON.stringify(pick)})`);
        await ev(`document.querySelector('.lesson-foot .btn').click()`);
        await waitFor(`document.querySelector('.lesson-foot .btn.ok, .lesson-foot .btn.bad')`);
        await ev(`document.querySelector('.lesson-foot .btn').click()`);
        await sleep(80);
      }
    }
    await waitFor(`document.querySelector('.onb .onb-next')`);
    await ev(`document.querySelector('.onb-next').click()`);
    await waitFor(`document.querySelector('.unit')`);
    const placed = await ev(`JSON.parse(localStorage.getItem('aprendeia:progress:v1')).placements?.ia?.unit`);
    check(placed === 'u3', `prueba de nivel: empieza en ${placed} (esperado u3)`);
  } else {
    await ev(`document.querySelector('.onb-scratch').click()`);
    await waitFor(`document.querySelector('.unit')`);
    check(true, 'bienvenida completada (desde cero)');
  }
  const load = await ev(`Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd)`);
  check(load <= MAX_LOAD_MS, `carga rápida: DOMContentLoaded en ${load} ms (máximo ${MAX_LOAD_MS})`);
  check((await ev(`document.documentElement.lang`)) === locale, `el documento declara lang="${locale}"`);
  check((await ev(`document.body.textContent`)).includes(unit.title), `el mapa muestra «${unit.title}»`);

  await ev(`location.hash = '/leccion/${lesson.id}'`);
  await waitFor(`document.querySelector('.lesson-foot .btn')`);
  await ev(HELPERS);
  for (const s of lesson.steps) {
    await sleep(120);
    if (s.type !== 'info') await answer(s, ui);
    await ev(`document.querySelector('.lesson-foot .btn').click()`);
    if (s.type === 'info') continue;
    await waitFor(`document.querySelector('.feedback')`);
    if (!(await ev(`!!document.querySelector('.feedback.ok')`))) failures.push(`${locale}: respuesta marcada como incorrecta en ${s.id}`);
    await ev(`document.querySelector('.feedback .btn').click()`);
  }
  await waitFor(`document.querySelector('.result h1')`);
  const title = await ev(`document.querySelector('.result h1').textContent`);
  if (locale === 'es') {
    // FPS durante la celebración (confeti + animación del pingüino): fotogramas pintados en 1 s.
    const fps = await ev(
      `new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = (t) => { n++; t - t0 < 1000 ? requestAnimationFrame(f) : ok(Math.round((n * 1000) / (t - t0))); }; requestAnimationFrame(f); })`,
    );
    check(fps >= MIN_FPS, `animación fluida: ${fps} fps (mínimo ${MIN_FPS})`);
  }
  check(title === ui.result.perfect, `lección completa: «${title}»`);
  const progress = await ev(`JSON.parse(localStorage.getItem('aprendeia:progress:v1'))`);
  check(progress?.completed?.[lesson.id] && progress.xp > 0, 'el progreso se guarda (XP y lección completada)');
  check(errors.length === 0, 'sin errores en la consola' + (errors.length ? ': ' + errors.join(' | ').slice(0, 300) : ''));
}

await send('Page.navigate', { url: URL_BASE });
await waitFor(`document.querySelector('.unit')`);
// Pantalla de racha: tras practicar hoy, el pingüino abraza la llama y la imagen carga de verdad.
await ev(`document.querySelector('.chip.streak').click()`);
await waitFor(`document.querySelector('.streak-screen.active .mascot img')?.naturalWidth > 0`);
check(await ev(`document.querySelector('.streak-screen .mascot img').currentSrc.includes('abraza_llama')`), 'racha activa: el pingüino abraza la llama');
await ev(`document.querySelector('.streak-foot .btn').click()`);
await waitFor(`document.querySelector('.unit')`);
check(await ev(`navigator.serviceWorker.ready.then((r) => !!r.active)`), 'el service worker queda activo (modo sin conexión)');

// La mascota de la corrección no tapa las opciones ni el texto, y «Continuar» siempre se ve (varios tamaños).
{
  const ui = JSON.parse(readFileSync(new URL('../src/i18n/en.json', import.meta.url)));
  const u2 = JSON.parse(readFileSync(new URL('../src/content/courses/ia/es/units/u2.json', import.meta.url)));
  const lesson = u2.lessons.find((l) => l.steps.some((s) => s.type === 'mc'));
  const steps = lesson.steps.slice(0, lesson.steps.findIndex((s) => s.type === 'mc') + 1);
  const mc = steps.at(-1);
  for (const [width, height] of [
    [390, 844],
    [360, 640],
    [844, 390],
    [640, 360],
  ]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    for (const right of [true, false]) {
      await ev(`location.hash = '/'`);
      await waitFor(`document.querySelector('.unit')`);
      await ev(`location.hash = '/leccion/${lesson.id}'`);
      await waitFor(`document.querySelector('.lesson-foot .btn')`);
      await ev(HELPERS);
      for (const s of steps.slice(0, -1)) {
        if (s.type !== 'info') await answer(s, ui);
        await sleep(80);
        await ev(`document.querySelector('.lesson-foot .btn').click()`);
        if (s.type !== 'info') {
          await waitFor(`document.querySelector('.feedback')`);
          await ev(`document.querySelector('.feedback .btn').click()`);
        }
        await sleep(120);
      }
      await ev(`$click(${JSON.stringify(mc.options[right ? mc.answer : (mc.answer + 1) % mc.options.length])})`);
      await sleep(80);
      await ev(`document.querySelector('.lesson-foot .btn').click()`);
      await waitFor(`document.querySelector('.feedback .peek img')?.naturalWidth > 0`);
      await sleep(800); // fin de la animación de entrada
      const bad = await ev(`(() => {
        const box = (e) => e.getBoundingClientRect();
        const area = box(document.querySelector('.lesson-body'));
        const m = box(document.querySelector('.feedback .peek'));
        const hit = (r) => Math.min(r.right, m.right) - Math.max(r.left, m.left) > 1 && Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top) > 1;
        const out = [];
        const opts = [...document.querySelectorAll('.lesson-body .option')];
        if (!opts.length) out.push('no hay opciones');
        opts.forEach((o, i) => {
          const r = box(o); // solo cuenta la parte visible dentro de la zona con desplazamiento
          const v = { left: r.left, right: r.right, top: Math.max(r.top, area.top), bottom: Math.min(r.bottom, area.bottom) };
          if (v.bottom > v.top && hit(v)) out.push('opción ' + (i + 1));
        });
        if (hit(box(document.querySelector('#fb-body')))) out.push('explicación');
        const t = document.createRange(); t.selectNodeContents(document.querySelector('.feedback h3'));
        if (hit(t.getBoundingClientRect())) out.push('título');
        const b = box(document.querySelector('.feedback .btn'));
        if (b.top < 0 || b.bottom > innerHeight || m.top < 0) out.push('botón o mascota fuera de pantalla');
        const pick = box(document.querySelector('.option.correct, .option.wrong'));
        if (Math.min(pick.bottom, area.bottom) - Math.max(pick.top, area.top) < 30) out.push('respuesta elegida oculta');
        if (document.documentElement.scrollWidth > innerWidth) out.push('desborde horizontal');
        return out.join(', ');
      })()`);
      check(bad === '', `${width}×${height}, ${right ? 'acierto' : 'error'}: la mascota no tapa nada${bad ? ' → ' + bad : ''}`);
    }
  }
}

// Curso de ajedrez: tocar-tocar, arrastrar y teclado sobre el tablero de verdad; repaso del puzzle fallado.
{
  console.log('\n— ajedrez —');
  errors.length = 0;
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const early = await ev(`performance.getEntriesByType('resource').some((r) => /ChessExercise|puzzles-|ajeu/.test(r.name))`);
  check(!early, 'el tablero no se descarga hasta que hace falta');
  const unit = JSON.parse(readFileSync(new URL('../src/content/courses/ajedrez/es/units/ajeu3.json', import.meta.url)));
  const steps = unit.lessons[1].steps;
  const prev = unit.lessons[0].id;
  await ev(
    `(() => { const k = 'aprendeia:progress:v1'; const s = JSON.parse(localStorage.getItem(k)); s.currentCourse = 'ajedrez'; s.cards = {}; s.hearts = { hearts: 5, lastRegen: Date.now() }; s.completed['${prev}'] = { bestAccuracy: 1, times: 1 }; localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem('aprendeia:locale', 'es'); location.hash = '/leccion/${unit.lessons[1].id}'; })()`,
  );
  await send('Page.reload');
  await waitFor(`document.querySelector('.cb')`);
  check((await ev(`document.querySelectorAll('.cb [role=gridcell]').length`)) === 64, 'la explicación muestra un tablero de 64 casillas');
  const center = (sq) =>
    ev(`(() => { const r = document.querySelector('[data-sq="${sq}"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  const touch = (type, p) => send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
  const tap = async (sq) => {
    await touch('touchStart', await center(sq));
    await touch('touchEnd');
    await sleep(60);
  };
  const drag = async (a, b) => {
    const [p, q] = [await center(a), await center(b)];
    await touch('touchStart', p);
    for (let i = 1; i <= 6; i++) {
      await touch('touchMove', [p[0] + ((q[0] - p[0]) * i) / 6, p[1] + ((q[1] - p[1]) * i) / 6]);
      await sleep(16);
    }
    await touch('touchEnd');
    await sleep(60);
  };
  const press = async (sq) => {
    // Teclado: foco con flechas desde la casilla activa y Enter para elegir.
    await ev(`document.querySelector('.cb [tabindex="0"]').focus()`);
    for (let i = 0; i < 16; i++) {
      const cur = await ev(`document.activeElement.dataset.sq`);
      if (cur === sq) break;
      const dir = await ev(
        `(() => { const r = (s) => document.querySelector('[data-sq="' + s + '"]').getBoundingClientRect(); const [a, b] = [r('${cur}'), r('${sq}')]; return b.x - a.x > 5 ? 'ArrowRight' : a.x - b.x > 5 ? 'ArrowLeft' : b.y > a.y ? 'ArrowDown' : 'ArrowUp'; })()`,
      );
      for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: dir, code: dir });
    }
    for (const type of ['keyDown', 'keyUp'])
      await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' && { text: '\r' }) });
    await sleep(60);
  };
  const solve = async (line, how) => {
    const l = line.split(' ');
    for (let i = 0; i < l.length; i += 2) {
      const [a, b] = [l[i].slice(0, 2), l[i].slice(2, 4)];
      if (how === 'drag') await drag(a, b);
      else for (const s of [a, b]) await (how === 'tap' ? tap(s) : press(s));
      if (l[i][4]) await ev(`document.querySelector('.cb-promo button').click()`);
      await sleep(900);
    }
  };
  await ev(HELPERS);
  const ui = JSON.parse(readFileSync(new URL('../src/i18n/es.json', import.meta.url)));
  const hows = ['tap', 'drag', 'keys'];
  let n = 0;
  for (const s of steps) {
    await sleep(150);
    if (s.type === 'info' || s.type === 'tf') {
      if (s.type === 'tf') await answer(s, ui);
      await ev(`document.querySelector('.lesson-foot .btn').click()`);
    } else {
      await waitFor(`document.querySelector('.cb.can-move')`);
      await solve(s.line, hows[n % 3]);
      await waitFor(`document.querySelector('.feedback')`);
      check(
        await ev(`!!document.querySelector('.feedback.ok')`),
        `${s.id} resuelto (${{ tap: 'tocar-tocar', drag: 'arrastrar', keys: 'teclado' }[hows[n % 3]]})`,
      );
      const cut = await ev(
        `(() => { const a = document.querySelector('.lesson-body').getBoundingClientRect(); const b = document.querySelector('.cb').getBoundingClientRect(); return b.top < a.top - 1 || b.bottom > a.bottom + 1; })()`,
      );
      if (cut) failures.push(`${s.id}: el tablero queda cortado al corregir`);
      n++;
    }
    if (s.type !== 'info') await ev(`document.querySelector('.feedback .btn').click()`);
  }
  await waitFor(`document.querySelector('.result h1')`);
  check(true, 'lección de táctica completa');

  // Serie de puzzles: se falla el primero a propósito y debe quedar en el repaso.
  // Se recarga antes: el tablero llega por la red en ese mismo ejercicio, como en una primera visita.
  await ev(`location.hash = '/puzzles'`);
  await waitFor(`document.querySelectorAll('.pz-card').length >= 10`);
  await ev(`location.hash = '/puzzles/mate1'`);
  await send('Page.reload');
  await waitFor(`document.querySelector('.cb.can-move')`);
  const hearts = await ev(`JSON.parse(localStorage.getItem('aprendeia:progress:v1')).hearts.hearts`);
  const wrong = await ev(`(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const sq of [...document.querySelectorAll('.sq.mine')].map((b) => b.dataset.sq)) {
      document.querySelector('[data-sq="' + sq + '"]').click(); await wait(40);
      const to = document.querySelector('.sq.dest');
      if (to) { to.click(); await wait(700); return !!document.querySelector('.feedback.bad'); }
    }
  })()`);
  const saved = await ev(`JSON.parse(localStorage.getItem('aprendeia:progress:v1'))`);
  const ids = Object.keys(saved.cards).filter((k) => k.startsWith('pz-mate1-'));
  check(wrong && ids.length === 1, 'un puzzle fallado entra en el repaso');
  check(saved.hearts.hearts === hearts && saved.puzzles.mate1.r < 800, 'los puzzles no gastan energía y ajustan tu nivel');
  await ev(
    `(() => { const k = 'aprendeia:progress:v1'; const s = JSON.parse(localStorage.getItem(k)); s.cards = { '${ids[0]}': s.cards['${ids[0]}'] }; localStorage.setItem(k, JSON.stringify(s)); location.hash = '/repaso/empezar'; })()`,
  );
  await send('Page.reload');
  await waitFor(`document.querySelector('.cb.can-move')`);
  check(true, 'el repaso vuelve a mostrar ese puzzle');
  check(errors.length === 0, 'sin errores en la consola' + (errors.length ? ': ' + errors.join(' | ').slice(0, 300) : ''));
}

// Motor real (WASM): permiso de descarga, tres jugadas contra el pingüino, análisis de una, resumen y uso sin conexión.
{
  console.log('\n— motor de ajedrez —');
  errors.length = 0;
  await send('Network.enable');
  const tap = (sq) => ev(`document.querySelector('[data-sq="${sq}"]').click()`);
  const press = (text, sel) =>
    ev(
      `(() => { const b = [...document.querySelectorAll('${sel}')].find((x) => !x.disabled && x.textContent.includes('${text}')); if (!b) throw new Error('No hay botón: ${text}'); b.click(); })()`,
    );
  const gotEngine = () => ev(`performance.getEntriesByType('resource').some((r) => r.name.includes('/motor/'))`);
  await ev(`location.hash = '/jugar'`);
  await waitFor(`document.querySelector('.eng-gate .btn')`);
  check(
    !(await gotEngine()) && (await ev(`document.querySelector('.eng-gate').innerText.includes('1,9 MB')`)),
    'avisa del tamaño y no descarga el motor sin permiso',
  );
  await ev(`document.querySelector('.eng-gate .btn').click()`);
  await waitFor(`document.querySelector('.play-levels')`, 20000);
  await press('Aficionado', '.play-levels button');
  await press('Empezar', '.lesson-foot button');
  for (const [a, b] of ['a2a3', 'h2h3', 'a3a4'].map((m) => [m.slice(0, 2), m.slice(2)])) {
    await waitFor(`document.querySelector('.cb.can-move')`, 20000);
    await sleep(100);
    await tap(a);
    await sleep(60);
    await tap(b);
    await sleep(200);
  }
  await waitFor(`document.querySelector('.cb.can-move')`, 20000);
  const saved = await ev(`JSON.parse(localStorage.getItem('aprendeia:progress:v1')).game.moves.length`);
  check(saved === 6, 'tres jugadas contra el motor, con sus respuestas, y la partida guardada');
  await press('Pista', '.play-tools button');
  await waitFor(`document.querySelector('.m-hint')`, 20000);
  const steps = [await ev(`document.querySelectorAll('.m-hintTo').length`)];
  await press('Más pista', '.play-tools button');
  await sleep(80);
  steps.push(await ev(`document.querySelectorAll('.m-hintTo').length`), await ev(`document.querySelectorAll('.cb-arrows').length`));
  await press('Más pista', '.play-tools button');
  await sleep(80);
  steps.push(await ev(`document.querySelectorAll('.cb-arrows').length`));
  check(steps.join() === '0,1,0,1', 'pistas en orden: pieza, casilla y flecha');
  await press('¿Fue buena', 'button');
  await waitFor(`document.querySelector('.review .grade') && document.querySelector('.review-why').innerText.length > 10`, 30000);
  check(
    true,
    'analiza la última jugada: ' +
      (await ev(`document.querySelector('.review .grade').innerText.trim() + '. ' + document.querySelector('.review-why').innerText`)),
  );
  await ev(`document.querySelector('.review-dlg').close()`);

  // Sin red: se recarga, se retoma la partida y el motor sigue respondiendo.
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await send('Page.reload');
  await waitFor(`document.querySelector('.play-levels')`, 15000);
  await press('Seguir la partida', '.play-setup button');
  await waitFor(`document.querySelector('.cb.can-move')`);
  await sleep(100);
  await tap('h3');
  await sleep(60);
  await tap('h4');
  await sleep(300);
  await waitFor(`document.querySelector('.cb.can-move')`, 20000);
  check(
    (await ev(`JSON.parse(localStorage.getItem('aprendeia:progress:v1')).game.moves.length`)) === 8,
    'sin conexión se retoma la partida y el motor responde',
  );
  await press('Rendirse', '.play-tools button');
  await sleep(80);
  await press('Rendirse', '.play-quit button');
  await waitFor(`document.querySelector('.grade-count')`, 60000);
  const total = await ev(`[...document.querySelectorAll('.grade-count dd')].reduce((a, d) => a + Number(d.textContent), 0)`);
  check(total === 4, 'el resumen clasifica las cuatro jugadas');
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

  await ev(`location.hash = '/acerca'`);
  await waitFor(`document.querySelector('.about')`);
  const links = await ev(`[...document.querySelectorAll('.about a')].map((a) => a.href).join(' ')`);
  check(
    /aloeta-cmd\/AprendeIA/.test(links) && /stockfish\.js\/tree\/v19/.test(links) && /official-stockfish/.test(links),
    'licencias: enlaces al código del proyecto y de Stockfish',
  );
  check(errors.length === 0, 'sin errores en la consola' + (errors.length ? ': ' + errors.join(' | ').slice(0, 300) : ''));
}

// Trading: lecciones enteras con gráficos. TRADING=todo recorre las 30; CAPTURAS=<carpeta> guarda cada paso.
{
  console.log('\n— trading —');
  errors.length = 0;
  const ui = JSON.parse(readFileSync(new URL('../src/i18n/es.json', import.meta.url)));
  const unitOf = (n) => JSON.parse(readFileSync(new URL(`../src/content/courses/trading/es/units/trau${n}.json`, import.meta.url)));
  const lessons = [1, 2, 3, 4, 5, 6].flatMap((n) => unitOf(n).lessons);
  const some = ['trau2l3', 'trau3l3', 'trau5l2', 'trau5l4'];
  const early = await ev(`performance.getEntriesByType('resource').some((r) => /TradingExercise|trau/.test(r.name))`);
  check(!early, 'los gráficos no se descargan hasta abrir el curso');
  const setup = (extra = '') =>
    ev(
      `(() => { const k = 'aprendeia:progress:v1'; const s = JSON.parse(localStorage.getItem(k)); s.currentCourse = 'trading'; s.placements.trading = { unit: 'trau6' }; s.hearts = { hearts: 5, lastRegen: Date.now() }; ${extra} localStorage.setItem(k, JSON.stringify(s)); location.hash = '/'; })()`,
    );
  await setup(`for (const l of ${JSON.stringify(lessons.map((l) => l.id))}) s.completed[l] = { bestAccuracy: 1, times: 1 };`);
  await send('Page.reload');
  await waitFor(`document.querySelector('.course-notice')`);
  check((await ev(`document.querySelector('.course-notice').textContent`)).includes('No es asesoría financiera'), 'el mapa del curso muestra siempre el aviso');
  // Arrastrar la línea con el dedo (o el ratón) también cambia el precio.
  await ev(`location.hash = '/leccion/trau2l3'`);
  await waitFor(`document.querySelector('.lesson-foot .btn')`);
  await ev(`document.querySelector('.lesson-foot .btn').click()`);
  await waitFor(`document.querySelector('.tc-ctl')`);
  await tapChart(lessons.find((l) => l.id === 'trau2l3').steps[1], 3);
  const lineText = `document.querySelector('.tc-ctl strong').textContent`;
  const before = await ev(lineText);
  const [hx, hy] = await ev(
    `(() => { const r = document.querySelector('.tc-handle circle').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`,
  );
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: hx, y: hy, button: 'left', clickCount: 1 });
  for (let i = 1; i <= 4; i++) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: hx, y: hy + i * 12, button: 'left', buttons: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: hx, y: hy + 48, button: 'left', clickCount: 1 });
  await sleep(80);
  const after = await ev(lineText);
  check(before !== after, `la línea se puede arrastrar (${before} → ${after})`);
  await ev(`location.hash = '/'`);
  await waitFor(`document.querySelector('.course-notice')`);

  for (const l of lessons.filter((x) => process.env.TRADING === 'todo' || some.includes(x.id))) {
    await ev(`location.hash = '/leccion/${l.id}'`);
    await waitFor(`document.querySelector('.lesson-body h2')`);
    await ev(HELPERS);
    const bad = [];
    for (const s of l.steps) {
      if (s.chart || s.type === 'calc' || TRADING_SIMS.includes(s.sim)) await waitFor(`document.querySelector('.tc-wrap')`);
      const snap = async (name) => {
        if (!process.env.CAPTURAS) return;
        await sleep(250);
        const r = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(`${process.env.CAPTURAS}/${name}.png`, Buffer.from(r.result.data, 'base64'));
      };
      if (await ev(`document.documentElement.scrollWidth > innerWidth + 1`)) bad.push(`${s.id}: se sale de la pantalla`);
      if (s.type === 'info') await snap(s.id);
      else {
        await answer(s, ui);
        await snap(s.id);
        await ev(`document.querySelector('.lesson-foot .btn').click()`);
        await waitFor(`document.querySelector('.feedback')`);
        if (!(await ev(`document.querySelector('.feedback').classList.contains('ok')`))) bad.push(`${s.id}: la respuesta correcta no se acepta`);
      }
      await ev(`document.querySelector('.feedback .btn, .lesson-foot .btn').click()`);
      await sleep(60);
    }
    await waitFor(`document.querySelector('.result')`);
    check(!bad.length, `lección «${l.title}» completa${bad.length ? ': ' + bad.join(' · ') : ''}`);
  }
  check(errors.length === 0, 'sin errores en la consola' + (errors.length ? ': ' + errors.join(' | ').slice(0, 300) : ''));
}

// AWS: lecciones enteras con sus ejercicios interactivos. AWS=todo recorre las 35; CAPTURAS=<carpeta> guarda cada paso.
{
  console.log('\n— AWS —');
  errors.length = 0;
  const ui = JSON.parse(readFileSync(new URL('../src/i18n/es.json', import.meta.url)));
  const unitOf = (n) => JSON.parse(readFileSync(new URL(`../src/content/courses/aws/es/units/awsu${n}.json`, import.meta.url)));
  const lessons = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => unitOf(n).lessons);
  const some = ['awsu2l3', 'awsu3l2', 'awsu5l3', 'awsu6l2'];
  check(!(await ev(`performance.getEntriesByType('resource').some((r) => /\\/aws/.test(r.name))`)), 'el material de AWS no se descarga hasta abrir el curso');
  await ev(
    `(() => { const k = 'aprendeia:progress:v1'; const s = JSON.parse(localStorage.getItem(k)); s.currentCourse = 'aws'; s.placements.aws = { unit: 'awsu8' }; s.hearts = { hearts: 5, lastRegen: Date.now() }; for (const l of ${JSON.stringify(lessons.map((l) => l.id))}) s.completed[l] = { bestAccuracy: 1, times: 1 }; localStorage.setItem(k, JSON.stringify(s)); location.hash = '/'; })()`,
  );
  await send('Page.reload');
  await waitFor(`document.querySelector('.course-notice')?.textContent.includes('us-east-2')`);
  check(true, 'el mapa del curso avisa de la fecha de los precios');
  for (const l of lessons.filter((x) => process.env.AWS === 'todo' || some.includes(x.id))) {
    await ev(`location.hash = '/leccion/${l.id}'`);
    await waitFor(`document.querySelector('.lesson-body h2')`);
    await ev(HELPERS);
    const bad = [];
    const snap = async (name) => {
      if (!process.env.CAPTURAS) return;
      await sleep(250);
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
      writeFileSync(`${process.env.CAPTURAS}/${name}.png`, Buffer.from(r.result.data, 'base64'));
    };
    for (const s of l.steps) {
      if (s.figure) await waitFor(`document.querySelector('.aw-fig')`);
      if (s.code) await waitFor(`document.querySelector('.aw-code')`);
      if (['policy', 'vpc', 'tfplan', 'cost'].includes(s.type)) await waitFor(`document.querySelector('.aw-policy, .aw-net, .aw-tf, .aw-cost')`);
      const wide = `[...document.querySelectorAll('.lesson-body *')].some((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.sr-only'))`;
      if (await ev(`document.documentElement.scrollWidth > innerWidth + 1 || ${wide}`)) bad.push(`${s.id}: se sale de la pantalla`);
      if (s.type === 'info') await snap(s.id);
      else {
        await answer(s, ui);
        await snap(s.id);
        await ev(`document.querySelector('.lesson-foot .btn').click()`);
        await waitFor(`document.querySelector('.feedback')`);
        if (!(await ev(`document.querySelector('.feedback').classList.contains('ok')`))) bad.push(`${s.id}: la respuesta correcta no se acepta`);
        if (['policy', 'vpc'].includes(s.type)) {
          if (process.env.CAPTURAS) await sleep(500);
          await snap(`${s.id}-ok`);
        }
      }
      await ev(`document.querySelector('.feedback .btn, .lesson-foot .btn').click()`);
      await sleep(60);
    }
    await waitFor(`document.querySelector('.result')`);
    check(!bad.length, `lección «${l.title}» completa${bad.length ? ': ' + bad.join(' · ') : ''}`);
  }
  check(errors.length === 0, 'sin errores en la consola' + (errors.length ? ': ' + errors.join(' | ').slice(0, 300) : ''));
}

// Pingüino vivo: entra, reacciona, vuelve a reposo, se pausa fuera de pantalla y respeta «reducir movimiento».
{
  console.log('\n— pingüino animado —');
  errors.length = 0;
  const clip = () => ev(`document.querySelector('.mascot')?.dataset.clip ?? null`);
  // Anota cada clip que se ve, en orden.
  const record = `window.$clips = []; new MutationObserver((ms) => { for (const m of ms) { const c = m.target.dataset?.clip; if (c && $clips.at(-1) !== c) $clips.push(c); } }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-clip'] }); true`;
  const motion = (value) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  await motion('no-preference');
  await ev(
    `(() => { const k = 'aprendeia:progress:v1'; const s = JSON.parse(localStorage.getItem(k)); s.currentCourse = 'ia'; s.hearts = { hearts: 5, lastRegen: Date.now() }; s.xpByDay = {}; s.streak = { count: 0, best: 0, lastDay: null }; localStorage.setItem(k, JSON.stringify(s)); location.hash = '/'; })()`,
  );
  await send('Page.reload');
  await waitFor(`document.querySelector('.mascot[data-clip] video')`, 15000);
  check((await ev(`localStorage.getItem('aprendeia:clips')`)).endsWith('|webm'), 'detecta que el vídeo conserva la transparencia');
  await waitFor(`document.querySelector('.mascot').dataset.clip === 'idle'`);
  const t0 = await ev(`document.querySelector('.mascot video').currentTime`);
  await sleep(400);
  check((await ev(`document.querySelector('.mascot video').currentTime`)) !== t0, 'en el inicio respira en bucle');
  const loaded = await ev(
    `performance.getEntriesByType('resource').filter((r) => r.name.includes('/clips-')).map((r) => r.name.split('/').pop().split('.')[0])`,
  );
  check(
    loaded.every((c) => ['idle', 'aparece'].includes(c)),
    `al inicio solo se descargan idle y aparece (${[...new Set(loaded)].join(', ')})`,
  );

  // Fuera de pantalla se pausa; al volver, sigue.
  await ev(`scrollTo(0, document.body.scrollHeight)`);
  await waitFor(`document.querySelector('.mascot video').paused`);
  await ev(`scrollTo(0, 0)`);
  await waitFor(`!document.querySelector('.mascot video').paused`);
  check(true, 'se pausa fuera de pantalla y sigue al volver');

  // Segunda visita: entra saltando y queda en reposo.
  await waitFor(`performance.getEntriesByType('resource').some((r) => r.name.includes('aparece.webm'))`);
  const s1 = await send('Page.addScriptToEvaluateOnNewDocument', { source: record });
  await send('Page.reload');
  await waitFor(`window.$clips?.join() === 'aparece,idle'`, 10000);
  check(true, 'en la siguiente visita entra con «aparece» y pasa a idle');
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: s1.result.identifier });

  const doubled = `[...document.querySelectorAll('.mascot[data-clip]')].some((m) => getComputedStyle(m.querySelector('img')).opacity !== '0' || m.querySelectorAll('.clip').length !== 1)`;
  await sleep(600); // pasado el repintado que suelta la pose fija
  check(!(await ev(doubled)), 'nunca se ven la pose fija y la animación a la vez');

  // Corrección: la reacción se ve una vez y vuelve a idle.
  const first = JSON.parse(readFileSync(new URL('../src/content/courses/ia/es/units/u1.json', import.meta.url))).lessons[0];
  const texts = JSON.parse(readFileSync(new URL('../src/i18n/es.json', import.meta.url)));
  const goStep = async () => {
    await ev(`location.hash = '/leccion/${first.id}'`);
    await waitFor(`document.querySelector('.lesson-body')`);
    for (const s of first.steps) {
      if (s.type !== 'info') return s;
      await ev(`document.querySelector('.lesson-foot .btn').click()`);
      await sleep(150);
    }
  };
  await ev(HELPERS);
  const step = await goStep();
  await ev(record);
  await answer(step, texts);
  await ev(`document.querySelector('.lesson-foot .btn').click()`);
  await waitFor(`$clips.length >= 1`, 10000);
  await sleep(600);
  check(!(await ev(doubled)), 'tampoco en la hoja de corrección');
  await waitFor(`$clips.length >= 2`, 10000);
  const played = await ev(`$clips.join(' → ')`);
  check(/^(se_anima|celebra) → idle$/.test(played) && (await clip()) === 'idle', `al acertar reacciona y vuelve a reposo (${played})`);

  // Sin conexión: los clips ya usados salen de la caché del service worker.
  await ev(`location.hash = '/'`);
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await send('Page.reload');
  await waitFor(`document.querySelector('.mascot')?.dataset.clip === 'idle'`, 10000);
  check(true, 'sin conexión sigue animado');
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

  // Reducir movimiento: pose fija, sin vídeo ni descargas.
  await ev(`location.hash = '/'`);
  await motion('reduce');
  await send('Page.reload');
  await waitFor(`document.querySelector('.mascot img')`);
  await sleep(1500);
  check(
    await ev(
      `!document.querySelector('.clip, .mascot[data-clip], .mascot.held') && document.querySelector('.mascot img').complete && getComputedStyle(document.querySelector('.mascot img')).opacity === '1' && !performance.getEntriesByType('resource').some((r) => r.name.includes('/clips-'))`,
    ),
    'con «reducir movimiento» queda la pose fija y no se descarga nada',
  );
  await motion('');
  check(errors.length === 0, 'sin errores en la consola' + (errors.length ? ': ' + errors.join(' | ').slice(0, 300) : ''));
}

// Sin conexión: al instalar se guarda el núcleo, y cada curso entero al abrirlo una vez.
{
  console.log('\n— cursos sin conexión —');
  errors.length = 0;
  const ui = JSON.parse(readFileSync(new URL('../src/i18n/es.json', import.meta.url)));
  const sw = await (await fetch(new URL('sw.js', URL_BASE))).text();
  const files = Object.fromEntries(Object.entries(JSON.parse(/const COURSES = (.*);\n/.exec(sw)[1])).map(([id, l]) => [id, l.es]));
  const saved = async (id) =>
    ev(
      `(async () => { const name = (await caches.keys()).find((k) => k.startsWith('aprendeia-v')); if (!name) return 0; const c = await caches.open(name); const hits = await Promise.all(${JSON.stringify(files[id])}.map((f) => c.match(f, { ignoreVary: true }))); return hits.filter(Boolean).length; })()`,
    );
  const waitSaved = async (id) => {
    for (let i = 0; i < 100 && (await saved(id)) < files[id].length; i++) await sleep(100);
    return (await saved(id)) === files[id].length;
  };
  const KEY = 'aprendeia:progress:v1';
  /** Empieza de cero: sin service worker, cachés ni progreso. `before` se ejecuta antes de volver a cargar. */
  const fresh = async (state, before = '') => {
    await ev(
      `(async () => { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); for (const k of await caches.keys()) await caches.delete(k); ${before} })()`,
    );
    // Fuera de la app: al salir de ella no queda nada que vuelva a escribir el progreso.
    await send('Page.navigate', { url: new URL('version.json', URL_BASE).href });
    await waitFor(`location.pathname.endsWith('version.json')`);
    await ev(
      `localStorage.clear(); localStorage.setItem('aprendeia:locale', 'es'); localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify({ v: 2, onboarded: true, ...state }))})`,
    );
    await send('Page.navigate', { url: URL_BASE });
    await waitFor(`document.querySelector('.unit')`);
  };
  // La red se corta en la página y también en el service worker, que es otro proceso con su propia conexión.
  let worker;
  const network = async (offline) => {
    const params = { offline, latency: 0, downloadThroughput: offline ? 0 : -1, uploadThroughput: offline ? 0 : -1 };
    if (!worker) {
      const t = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x) => x.type === 'service_worker');
      worker = new WebSocket(t.webSocketDebuggerUrl);
      await new Promise((r) => (worker.onopen = r));
    }
    await new Promise((r) => {
      worker.onmessage = (m) => JSON.parse(m.data).id === 2 && r();
      worker.send(JSON.stringify({ id: 1, method: 'Network.enable' }));
      worker.send(JSON.stringify({ id: 2, method: 'Network.emulateNetworkConditions', params }));
    });
    await send('Network.enable');
    if (offline) await send('Network.clearBrowserCache');
    await send('Network.emulateNetworkConditions', params);
  };
  const openCourse = async (id) => {
    const title = JSON.parse(readFileSync(new URL(`../src/content/courses/${id}/course.json`, import.meta.url))).title;
    await ev(`location.hash = '/cursos'`);
    await waitFor(`document.querySelector('.course-card')`);
    await ev(`[...document.querySelectorAll('.course-card')].find((b) => b.querySelector('b').textContent === ${JSON.stringify(title.es ?? title)}).click()`);
    await waitFor(`document.querySelector('.unit')`);
  };
  const courseIds = JSON.parse(readFileSync(new URL('../src/content/catalog.json', import.meta.url))).courses;
  const unitsOf = (id) =>
    JSON.parse(readFileSync(new URL(`../src/content/courses/${id}/course.json`, import.meta.url))).units.map((u) =>
      JSON.parse(readFileSync(new URL(`../src/content/courses/${id}/es/units/${u.id}.json`, import.meta.url))),
    );

  await fresh({ currentCourse: 'ia' });
  check(await waitSaved('ia'), 'el curso abierto se guarda entero');
  const others = courseIds.filter((id) => id !== 'ia');
  // Lo compartido entre cursos sí puede estar ya: se mira lo propio de cada uno.
  const alone = (id) => files[id].filter((f) => !files.ia.includes(f)).length;
  const extra = await Promise.all(others.map(async (id) => (await saved(id)) - (files[id].length - alone(id))));
  check(
    extra.every((n) => n === 0),
    `los cursos sin abrir no ocupan sitio (${extra.join(', ')})`,
  );

  const last = others.at(-1);
  for (const id of others.slice(0, -1)) {
    await openCourse(id);
    check(await waitSaved(id), `«${id}» se guarda al abrirlo`);
  }
  await network(true);
  check(await ev(`fetch('version.json', { cache: 'no-store' }).then(() => false, () => true)`), 'la red está cortada de verdad');
  await openCourse(last);
  await ev(`location.hash = '/leccion/${unitsOf(last)[0].lessons[0].id}'`);
  await waitFor(`document.querySelector('.state-screen[role=alert]')`);
  check((await ev(`document.querySelector('.state-screen').textContent`)).includes(ui.loading.offline), 'un curso sin guardar lo explica si no hay conexión');
  await network(false);
  await ev(`[...document.querySelectorAll('.state-screen button')][0].click()`);
  await waitFor(`document.querySelector('.lesson-body h2')`);
  check(true, 'y al volver la conexión, «Reintentar» lo abre');
  await openCourse(last);
  check(await waitSaved(last), `«${last}» se guarda al abrirlo`);

  await network(true);
  await send('Page.reload');
  await waitFor(`document.querySelector('.unit')`);
  for (const id of courseIds) {
    await openCourse(id);
    await ev(`location.hash = '/leccion/${unitsOf(id)[0].lessons[0].id}'`);
    await waitFor(`document.querySelector('.lesson-body h2')`);
    // Un ejercicio de cada tipo del curso (tablero, velas, simulaciones…), abierto desde el repaso.
    const kinds = new Map();
    for (const s of unitsOf(id).flatMap((u) => u.lessons.flatMap((l) => l.steps)))
      if (s.type !== 'info') kinds.set(`${s.type} ${s.sim ?? ''} ${!!s.chart} ${!!s.board}`, s.id);
    const bad = [];
    for (const sid of kinds.values()) {
      await ev(
        `(() => { const s = JSON.parse(localStorage.getItem('${KEY}')); s.cards = { '${sid}': { box: 0, due: 1, seen: 1, wrong: 1, right: 0 } }; localStorage.setItem('${KEY}', JSON.stringify(s)); location.hash = '/repaso/empezar'; })()`,
      );
      await send('Page.reload');
      await waitFor(`document.querySelector('.lesson-body .prompt, .state-screen[role=alert]')`);
      await sleep(120);
      if (await ev(`!!document.querySelector('.state-screen') || document.querySelectorAll('.lesson-body :is(button, input, svg)').length === 0`))
        bad.push(sid);
    }
    check(!bad.length, `sin conexión funciona «${id}»: ${kinds.size} tipos de ejercicio${bad.length ? ' — fallan ' + bad.join(', ') : ''}`);
  }
  for (const route of ['/progreso', '/perfil', '/racha', '/acerca', '/puzzles', '/puzzles/mate1', '/jugar']) {
    await ev(`location.hash = '${route}'`);
    await sleep(350);
    await waitFor(`!document.querySelector('.state-screen[aria-busy]')`);
    if (await ev(`!!document.querySelector('.state-screen') || document.querySelector('main, .lesson, .streak-screen').textContent.length < 40`))
      failures.push(`sin conexión falla ${route}`);
  }
  check(!failures.some((f) => f.startsWith('sin conexión falla')), 'sin conexión se abren todas las pantallas');
  await network(false);

  // Quien viene de la v1.6.0 lo tenía todo guardado: la actualización no le quita ningún curso.
  await fresh({ currentCourse: 'ia' }, `await caches.open('aprendeia-v1.6.0-prueba');`);
  const kept = [];
  for (const id of courseIds) kept.push(await waitSaved(id));
  check(kept.every(Boolean), 'al actualizar desde una versión anterior se conservan todos los cursos');
  worker.close();
  // Los avisos de red son de esperar con la conexión cortada; las excepciones, no.
  const real = errors.filter((e) => !/Failed to fetch|ERR_INTERNET|dynamically imported module/.test(e));
  check(real.length === 0, 'sin errores en la consola' + (real.length ? ': ' + real.join(' | ').slice(0, 300) : ''));
}

ws.close();
cleanup();
if (failures.length) {
  console.error(`\n${failures.length} fallo(s):\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('\nPrueba de humo superada.');
