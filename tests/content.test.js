// Valida que todo el contenido tenga una estructura correcta y que las simulaciones tengan solución.
import { describe, expect, it } from 'vitest';
import { allLessons, courseOfUnit, courseProgress, courses, isLessonUnlocked, nextLessonId, units, unitsOf } from '../src/content/index.js';
import { lessonsOf, unitFiles } from './helpers/content.js';
import { checkAnswer } from '../src/lib/checker.js';
import { boundaryAccuracy, neuronSolves, softmax, simSolved } from '../src/lib/sims.js';
import { gdStep, initNet, loss, step } from '../src/lib/nn.js';
import { FIGURES as IA_FIGURES } from '../src/kits/ia-figures.jsx';
import { FIGURES as AWS_FIGURES } from '../src/kits/aws.js';
import { TRADING_SIMS } from '../src/trading/solve.js';
import { KERNELS } from '../src/lib/vision.js';

const FIGURES = { ...IA_FIGURES, ...AWS_FIGURES };

// Lecciones completas de todos los idiomas (las traducciones se validan igual que el original).
const fullLessons = [...new Set(unitFiles.map((f) => f.locale))].flatMap((loc) => lessonsOf(loc));
const steps = fullLessons.flatMap((l) => l.steps.map((s) => ({ ...s, lesson: l.id, key: `${l.locale}:${s.id}` })));

function solveSim(s) {
  if (s.sim === 'neuron') {
    const { w, b, step: inc } = s.range;
    const vals = (lo, hi) => Array.from({ length: Math.round((hi - lo) / inc) + 1 }, (_, i) => lo + i * inc);
    for (const w1 of vals(...w))
      for (const w2 of vals(...w)) for (const bb of vals(...b)) if (neuronSolves([w1, w2], bb, s.rows)) return { weights: [w1, w2], bias: bb };
  }
  if (s.sim === 'boundary') {
    for (let angle = 0; angle < 360; angle += 5)
      for (let o = -50; o <= 50; o += 2) {
        const line = { angle, offset: o / 100 };
        if (boundaryAccuracy(line, s.points) >= s.target) return line;
      }
  }
  if (s.sim === 'temperature') {
    const [lo, hi] = s.range.T;
    for (let T = lo; T <= hi + 1e-9; T += s.range.step) if (simSolved(s, { T })) return { T };
  }
  if (s.sim === 'regression') {
    const [m0, m1, ms] = s.range.m;
    const [b0, b1, bs] = s.range.b;
    for (let i = 0; m0 + i * ms <= m1 + 1e-9; i++)
      for (let j = 0; b0 + j * bs <= b1 + 1e-9; j++) {
        const st = { m: m0 + i * ms, b: b0 + j * bs };
        if (simSolved(s, st)) return st;
      }
  }
  if (s.sim === 'network') {
    // Entrenar con la configuración inicial del ejercicio debe alcanzar el objetivo a tiempo.
    let params = initNet(s.hidden, s.seed);
    for (let e = 0; e < s.maxEpochs; e++) {
      if (loss(params, s.data) <= s.target) return { params };
      params = step(params, s.data, s.lr);
    }
  }
  if (s.sim === 'gradient') {
    for (let lr = s.range[0]; lr <= s.range[1] + 1e-9; lr += s.range[2]) {
      let w = s.initial.w;
      for (let n = 1; n <= (s.maxSteps ?? 50); n++) {
        w = gdStep(s.f, w, lr);
        if (simSolved(s, { w, steps: n })) return { w, steps: n, lr };
      }
    }
  }
  if (s.sim === 'tokenizer') return simSolved(s, { text: s.example }) ? { text: s.example } : null;
  if (s.sim === 'attention') return simSolved(s, { pick: s.goal }) ? { pick: s.goal } : null;
  if (s.sim === 'topp') {
    for (let T = s.range.T[0]; T <= s.range.T[1] + 1e-9; T += 0.1)
      for (let p = 0.1; p <= 1 + 1e-9; p += 0.05) {
        // la segunda variante pide no tocar la temperatura: probamos primero con la inicial
        const st = { T: s.initial.T, p: Math.round(p * 100) / 100 };
        if (simSolved(s, st)) return st;
      }
  }
  if (s.sim === 'overfit') {
    if (s.controls.includes('degree')) for (let degree = 1; degree <= s.maxDegree; degree++) if (simSolved(s, { degree })) return { degree };
    if (s.controls.includes('lambda'))
      for (let l = -6; l <= 0; l += 0.5) {
        const st = { degree: s.degree, lambda: l <= -6 ? 0 : 10 ** l };
        if (simSolved(s, st)) return st;
      }
  }
  if (s.sim === 'curves') for (let epoch = 0; epoch <= s.maxEpoch; epoch++) if (simSolved(s, { epoch })) return { epoch };
  if (s.sim === 'pixels') {
    const grid = s.target.map((r) => [...r].map(Number));
    return simSolved(s, { grid }) ? { grid } : null;
  }
  if (s.sim === 'convolution') {
    if (s.goal.preset) return s.presets.includes(s.goal.preset) && simSolved(s, { preset: s.goal.preset, kernel: KERNELS[s.goal.preset].k }) ? s.goal : null;
    // el filtro debe poder construirse con los valores que permite la interfaz (enteros −2..2)
    const k = KERNELS[s.goal.edges].k;
    return k.flat().every((v) => Number.isInteger(v) && Math.abs(v) <= 2) && simSolved(s, { kernel: k }) ? { kernel: k } : null;
  }
  if (s.sim === 'diffusion') {
    for (let t = 0; t <= s.T; t++) for (const p of s.prompts) if (simSolved(s, { t, prompt: p.id })) return { t, prompt: p.id };
    return null;
  }
  if (s.sim === 'fairness') {
    for (let a = 0.05; a <= 0.951; a += 0.05)
      for (let b = 0.05; b <= 0.951; b += 0.05) {
        const st = { thresholds: [Math.round(a * 100) / 100, Math.round(b * 100) / 100] };
        if (simSolved(s, st)) return st;
      }
    return null;
  }
  if (s.sim === 'apicost') {
    for (const m of s.models)
      for (let chunks = 0; chunks <= s.maxChunks; chunks++)
        for (let outTokens = 100; outTokens <= 1000; outTokens += 100)
          if (simSolved(s, { model: m.id, chunks, outTokens })) return { model: m.id, chunks, outTokens };
    return null;
  }
  if (s.sim === 'compound') {
    const [m0, m1, ms] = s.limits.monthly;
    const [y0, y1] = s.limits.years;
    for (let monthly = m0; monthly <= m1; monthly += ms)
      for (let years = y0; years <= y1; years++) {
        const st = {
          ...s.initial,
          monthly: s.controls.includes('monthly') ? monthly : s.initial.monthly,
          years: s.controls.includes('years') ? years : s.initial.years,
        };
        if (simSolved(s, st)) return st;
      }
    return null;
  }
  if (s.sim === 'baserate') {
    const [lo, hi, inc] = s.limits;
    for (let i = 0; lo + i * inc <= hi + 1e-9; i++) {
      const st = { [s.control]: Math.round((lo + i * inc) * 1e6) / 1e6 };
      if (simSolved(s, st)) return st;
    }
    return null;
  }
  if (s.sim === 'knn') {
    for (const k of s.ks) if (simSolved(s, { k })) return { k };
  }
  return null;
}

describe('contenido', () => {
  it('la unidad 1 está lista y tiene lecciones', () => {
    expect(units[0].ready).toBe(true);
    expect(units[0].lessons.length).toBeGreaterThanOrEqual(4);
  });
  it('los ids son únicos', () => {
    for (const loc of new Set(fullLessons.map((l) => l.locale))) {
      const ls = fullLessons.filter((l) => l.locale === loc);
      const ids = [...ls.map((l) => l.id), ...ls.flatMap((l) => l.steps.map((s) => s.id))];
      expect(new Set(ids).size, loc).toBe(ids.length);
    }
  });
  it('cada lección tiene título, resumen y al menos 5 ejercicios corregibles', () => {
    for (const l of fullLessons) {
      expect(l.title).toBeTruthy();
      expect(l.summary?.length).toBeGreaterThan(0);
      expect(l.steps.filter((s) => s.type !== 'info').length).toBeGreaterThanOrEqual(5);
    }
  });
  it.each(steps.map((s) => [s.key, s]))('%s es válido', (_, s) => {
    if (s.type === 'info') {
      expect(s.title && s.body).toBeTruthy();
      return;
    }
    expect(s.explain, 'todo ejercicio explica el porqué').toBeTruthy();
    switch (s.type) {
      case 'mc':
        expect(s.options.length).toBeGreaterThanOrEqual(2);
        expect(s.answer).toBeGreaterThanOrEqual(0);
        expect(s.answer).toBeLessThan(s.options.length);
        expect(new Set(s.options).size).toBe(s.options.length);
        break;
      case 'tf':
        expect(typeof s.answer).toBe('boolean');
        break;
      case 'order':
        expect(s.items.length).toBeGreaterThanOrEqual(3);
        expect(
          checkAnswer(
            s,
            s.items.map((_, i) => i),
          ),
        ).toBe(true);
        break;
      case 'match':
        expect(s.pairs.length).toBeGreaterThanOrEqual(3);
        expect(new Set(s.pairs.map((p) => p[1])).size).toBe(s.pairs.length);
        break;
      case 'fill':
        expect(s.prompt).toContain('___');
        expect(s.options).toContain(s.answer);
        break;
      case 'classify':
        expect(s.categories.length).toBeGreaterThanOrEqual(2);
        for (const item of s.items) expect(item.cat).toBeLessThan(s.categories.length);
        // cada categoría tiene al menos un ejemplo
        s.categories.forEach((_, ci) => expect(s.items.some((item) => item.cat === ci)).toBe(true));
        break;
      case 'spot':
        expect(s.segments.length).toBeGreaterThanOrEqual(3);
        expect(s.segments.some((x) => x.wrong)).toBe(true);
        expect(s.segments.some((x) => !x.wrong)).toBe(true);
        for (const x of s.segments.filter((y) => y.wrong)) expect(x.why, 'cada error explica por qué').toBeTruthy();
        expect(
          checkAnswer(
            s,
            s.segments.map((x, i) => (x.wrong ? i : -1)).filter((i) => i >= 0),
          ),
        ).toBe(true);
        break;
      // Los gráficos y las cuentas de trading se comprueban en tests/trading.test.js; lo de AWS, en tests/aws.test.js
      case 'candle':
      case 'level':
      case 'calc':
      case 'policy':
      case 'vpc':
      case 'tfplan':
      case 'cost':
        expect(s.prompt).toBeTruthy();
        break;
      case 'sim': {
        // «awscost» se resuelve en tests/aws.test.js
        if (TRADING_SIMS.includes(s.sim) || s.sim === 'awscost') break;
        if (s.sim === 'attention') {
          for (const r of s.weights) expect(r.reduce((a, b) => a + b)).toBeCloseTo(1, 2);
          expect(s.weights).toHaveLength(s.tokens.length);
          const row = s.weights[s.query];
          const best = s.choices.reduce((a, b) => (row[b] > row[a] ? b : a));
          expect(best, 'la respuesta es la palabra con más atención').toBe(s.goal);
        }
        const sol = solveSim(s);
        expect(sol, 'la simulación debe tener solución con los controles disponibles').not.toBeNull();
        expect(simSolved(s, s.initial), 'no debe empezar resuelta').toBe(false);
        if (s.sim === 'temperature') expect(s.logits.length).toBe(s.tokens.length);
        break;
      }
      // Ejercicios con tablero: posiciones y soluciones se comprueban en tests/chess.test.js
      case 'plan':
        expect(checkAnswer(s, s.answer)).toBe(true);
        expect(s.answer).toBeLessThan(s.options.length);
        break;
      case 'dests':
      case 'line':
      case 'status':
      case 'material':
        expect(s.prompt && s.fen).toBeTruthy();
        break;
      default:
        throw new Error(`tipo desconocido: ${s.type}`);
    }
  });
  it('todas las figuras referenciadas existen', () => {
    for (const s of steps.filter((x) => x.figure)) expect(Object.keys(FIGURES), s.id).toContain(s.figure);
  });
  it('desbloqueo secuencial', () => {
    expect(isLessonUnlocked(allLessons[0].id, {})).toBe(true);
    expect(isLessonUnlocked(allLessons[1].id, {})).toBe(false);
    expect(isLessonUnlocked(allLessons[1].id, { [allLessons[0].id]: {} })).toBe(true);
  });
  it('softmax de cada simulación de temperatura suma 1', () => {
    for (const s of steps.filter((x) => x.sim === 'temperature')) expect(softmax(s.logits, 1).reduce((a, b) => a + b)).toBeCloseTo(1);
  });
});

describe('varios cursos', () => {
  it('el desbloqueo es independiente por curso', () => {
    // La primera lección de cada curso está abierta desde el principio.
    expect(isLessonUnlocked('finu1l1', {})).toBe(true);
    expect(isLessonUnlocked('pcu1l1', {})).toBe(true);
    expect(isLessonUnlocked('finu1l2', {})).toBe(false);
    expect(isLessonUnlocked('finu1l2', { finu1l1: {} })).toBe(true);
    // Terminar la última lección de IA no abre nada en otro curso.
    expect(isLessonUnlocked('finu2l1', { u11l5: {} })).toBe(false);
  });
  it('la prueba de nivel de un curso no afecta a otro', () => {
    expect(isLessonUnlocked('u3l1', {}, 'u3')).toBe(true);
    expect(isLessonUnlocked('finu2l1', {}, 'u3')).toBe(false);
  });
  it('siguiente lección y progreso por curso', () => {
    expect(nextLessonId({}, null, 'finanzas')).toBe('finu1l1');
    expect(nextLessonId({ finu1l1: {} }, null, 'finanzas')).toBe('finu1l2');
    expect(nextLessonId({}, null, 'pensamiento')).toBe('pcu1l1');
    expect(courseProgress('finanzas', { finu1l1: {}, u1l1: {} })).toEqual({ done: 1, total: 4, ratio: 0.25 });
  });
  it('cada lección pertenece a un único curso', () => {
    for (const c of courses) for (const u of unitsOf(c.id)) expect(courseOfUnit(u.id)).toBe(c.id);
    expect(allLessons.every((l) => courses.some((c) => c.id === l.courseId))).toBe(true);
  });
});
