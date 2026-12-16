// Ejercicios interactivos del curso de AWS. Cada respuesta lleva `solution`: el texto para la hoja de corrección.
import { useEffect, useRef } from 'preact/hooks';
import { Meter } from '../components/Meter.jsx';
import { Slider } from '../sims/Slider.jsx';
import { Calc } from '../exercises/Calc.jsx';
import { Code } from './Code.jsx';
import { Tile } from './icons.jsx';
import { buildPolicy, tryRequests } from './iam.js';
import { ZONES } from './vpc.js';
import { bill, costChecks, PRICE_DATE, SIZES } from './prices.js';
import { day, g, PIECES, short, usd } from './text.js';

const Verdict = ({ ok, children }) => (
  <li class={ok ? 'ok' : 'bad'}>
    <span aria-hidden="true">{ok ? '✓' : '✗'}</span> {children}
  </li>
);

/** Arma una política de mínimo privilegio: acciones, recurso y, a veces, una condición. */
export function Policy({ ex, value, onChange, locked }) {
  const v = value ?? { actions: [], resource: null, condition: null };
  const tests = useRef(null);
  useEffect(() => {
    // Al corregir, lo que enseña es la lista de permitido y denegado: se lleva a la vista cuando la hoja ya está puesta.
    if (!locked) return undefined;
    const id = setTimeout(() => tests.current?.scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 350); // prettier-ignore
    return () => clearTimeout(id);
  }, [locked]);
  const { answer } = ex;
  const solution = [answer.actions.map((i) => ex.actions[i]).join(', '), ex.resources[answer.resource], ex.conditions?.[answer.condition]?.label]
    .filter(Boolean)
    .join(' · ');
  const set = (next) => onChange({ ...v, ...next, solution });
  const toggle = (i) => set({ actions: v.actions.includes(i) ? v.actions.filter((x) => x !== i) : [...v.actions, i] });
  const mark = (picked, right) => (locked ? (right ? 'right' : picked ? 'wrong' : '') : '');
  return (
    <div class="aw-policy">
      <fieldset>
        <legend>
          {g('actions')} <small>{g('actionsHint')}</small>
        </legend>
        <div class="aw-chips">
          {ex.actions.map((a, i) => (
            <button
              type="button"
              class={`aw-chip ${mark(v.actions.includes(i), answer.actions.includes(i))}`}
              aria-pressed={v.actions.includes(i)}
              disabled={locked}
              onClick={() => toggle(i)}
            >
              {a}
            </button>
          ))}
        </div>
      </fieldset>
      {[
        ['resource', ex.resources],
        ['condition', ex.conditions?.map((c) => c.label)],
      ].map(
        ([key, options]) =>
          options && (
            <div class="aw-field">
              <p id={`${ex.id}-${key}`}>{g(key)}</p>
              <div class="aw-chips col" role="radiogroup" aria-labelledby={`${ex.id}-${key}`}>
                {options.map((o, i) => (
                  <button
                    type="button"
                    role="radio"
                    class={`aw-chip ${mark(v[key] === i, answer[key] === i)}`}
                    aria-checked={v[key] === i}
                    disabled={locked}
                    onClick={() => set({ [key]: i })}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          ),
      )}
      {locked ? (
        <div class="aw-tests" ref={tests}>
          <p>{g('tests')}</p>
          <ul class="checks">
            {tryRequests(ex, v).map((r) => (
              <Verdict ok={r.pass}>
                {r.label}: <b>{g(r.allowed ? 'allowed' : 'denied')}</b>
                <span class="sr-only">, {g(r.pass ? 'asWanted' : 'notWanted')}</span>
              </Verdict>
            ))}
          </ul>
        </div>
      ) : (
        <Code code={{ title: g('preview'), text: JSON.stringify(buildPolicy(ex, v), null, 2) }} />
      )}
    </div>
  );
}

/** Coloca cada pieza en su zona de la red: se toca la pieza y después el sitio. */
export function Vpc({ ex, value, onChange, locked, result }) {
  const n = ex.items.length;
  const v = value ?? { at: Array(n).fill(null), active: null };
  const { at } = v;
  const zones = ZONES.filter((z) => ex.zones.includes(z));
  const zoneName = (z) => g(`zones.${z}`);
  const solution = zones.map((z) => [zoneName(z), ex.items.filter((it) => it.zone === z).map((it) => PIECES[it.res])]).filter(([, xs]) => xs.length).map(([z, xs]) => `${z}: ${xs.join(', ')}`).join(' · '); // prettier-ignore
  const pending = at.flatMap((z, i) => (z === null ? [i] : []));
  // Si no se ha elegido pieza, la siguiente de la bandeja ya está lista para colocar.
  const active = v.active ?? pending[0] ?? null;
  const set = (next) => !locked && onChange({ ...v, ...next, solution });
  const put = (z) => active !== null && set({ at: at.map((x, i) => (i === active ? z : x)), active: null });
  const zone = (z) => (
    <div class={`aw-zone z-${z}`} role="group" aria-label={zoneName(z)}>
      <button
        type="button"
        class="aw-drop"
        data-zone={z}
        disabled={locked || active === null}
        onClick={() => put(z)}
        aria-label={active === null ? zoneName(z) : g('put', { name: PIECES[ex.items[active].res], zone: zoneName(z) })}
      >
        {zoneName(z)}
      </button>
      <div class="aw-in">
        {ex.items.map((it, i) => {
          if (at[i] !== z) return null;
          const ok = it.zone === z;
          return (
            <button
              type="button"
              class={`aw-piece ${locked ? (ok ? 'right' : 'wrong') : ''}`}
              disabled={locked}
              aria-label={locked ? undefined : g('remove', { name: PIECES[it.res] })}
              onClick={() => set({ at: at.map((x, j) => (j === i ? null : x)), active: i })}
            >
              <Tile name={it.res} small />
              {PIECES[it.res]}
              {locked && (
                <>
                  <i aria-hidden="true">{ok ? '✓' : '✗'}</i>
                  <span class="sr-only">{ok ? g('right') : g('wrong', { zone: zoneName(it.zone) })}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
  const inner = zones.filter((z) => z === 'public' || z === 'private');
  return (
    <div class="aw-net">
      {!locked && (
        <div class="aw-tray">
          <p role="status">
            {active === null ? g('allPlaced') : v.active === null && pending.length === n ? g('pickPiece') : g('place', { name: PIECES[ex.items[active].res] })}
          </p>
          <div class="aw-in" role="group" aria-label={g('tray')}>
            {pending.map((i) => (
              <button type="button" class="aw-piece" data-piece={ex.items[i].res} aria-pressed={active === i} onClick={() => set({ active: i })}>
                <Tile name={ex.items[i].res} small />
                {PIECES[ex.items[i].res]}
              </button>
            ))}
          </div>
        </div>
      )}
      <p class="aw-sky">{g('internet')}</p>
      <div class="aw-vpc">
        {zones.includes('edge') && zone('edge')}
        <b class="aw-vpc-name">{g('vpc')}</b>
        <div class="aw-subnets">{inner.map(zone)}</div>
      </div>
      {zones.includes('region') && zone('region')}
      {locked && result && ex.path && (
        <p class="aw-path">
          <small>{g('path')}</small> {ex.path.join(' → ')}
        </p>
      )}
    </div>
  );
}

/** Lee un plan de Terraform: cuenta los cambios o señala los recursos por los que se pregunta. */
export function TfPlan({ ex, value, onChange, locked }) {
  const counting = ex.ask === 'count';
  const counts = value?.counts ?? [0, 0, 0];
  const picks = value?.picks ?? [];
  const names = ['add', 'change', 'destroy'];
  const solution = counting ? ex.answer.map((n, i) => `${n} ${g(names[i])}`).join(', ') : ex.answer.map((i) => ex.resources[i].addr).join(', ');
  const step = (i, d) => onChange({ counts: counts.map((n, j) => (j === i ? Math.min(9, Math.max(0, n + d)) : n)), solution });
  const toggle = (i) => onChange({ picks: picks.includes(i) ? picks.filter((x) => x !== i) : [...picks, i], solution });
  return (
    <div class="aw-tf">
      <div class="aw-plan" role="group" aria-label={counting ? g('plan') : g('addressPick')}>
        {ex.resources.map((r, i) => {
          const cls = { '+': 'add', '~': 'chg', '-': 'del', '-/+': 'rep' }[r.op];
          const body = (
            <>
              <span class="op">{r.op}</span>
              <span class="ad">{r.addr}</span>
              {r.attrs?.map((a) => (
                <span class="at">{a}</span>
              ))}
            </>
          );
          if (counting) return <div class={`aw-res ${cls}`}>{body}</div>;
          const on = picks.includes(i);
          const state = locked ? (ex.answer.includes(i) ? 'right' : on ? 'wrong' : '') : '';
          return (
            <button type="button" class={`aw-res ${cls} ${state}`} aria-pressed={on} disabled={locked} data-res={i} onClick={() => toggle(i)}>
              {body}
            </button>
          );
        })}
      </div>
      {counting && (
        <div class="aw-counts">
          {names.map((k, i) => (
            <div class={`aw-count ${locked ? (counts[i] === ex.answer[i] ? 'right' : 'wrong') : ''}`} role="group" aria-label={g(k)}>
              <span>{g(k)}</span>
              <div>
                <button type="button" disabled={locked || counts[i] === 0} aria-label={g('less', { name: g(k) })} onClick={() => step(i, -1)}>
                  −
                </button>
                <output aria-live="polite">{counts[i]}</output>
                <button type="button" disabled={locked} aria-label={g('more', { name: g(k) })} data-more={i} onClick={() => step(i, 1)}>
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const PriceNote = () => <p class="hint aw-note">{g('prices', { date: day(PRICE_DATE) })}</p>;

/** «Calcula» con precios de AWS. */
export const Cost = (props) => (
  <div class="aw-cost">
    <Calc {...props} text={{ answer: g('answer'), bad: g('bad') }} solution={usd(props.ex.answer)} />
    <PriceNote />
  </div>
);

const sizeText = (i) => `${short(SIZES[i][0])} vCPU · ${short(SIZES[i][1])} GB`;

/** Calculadora de la factura del mes con lo que está encendido. */
export function CostSim({ ex, value, onChange, locked }) {
  const state = value ?? ex.initial;
  const s = { ...ex.fixed, ...state };
  const { lines, total } = bill(s);
  const set = (key, n) => onChange({ ...state, [key]: n });
  const top = Math.max(ex.goal.max, ...lines.map(([, v]) => v));
  const checkText = { size: (v) => sizeText(v), max: (v) => usd(v, 0) };
  return (
    <div class="sim aw-bill">
      {Object.entries(ex.range).map(([key, [lo, hi, step = 1]]) =>
        key === 'size' || (lo === 0 && hi === 1) ? (
          <div class="aw-field" data-control={key}>
            <p id={`${ex.id}-${key}`}>{g(key)}</p>
            <div class="seg" role="radiogroup" aria-labelledby={`${ex.id}-${key}`}>
              {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((n) => (
                <button type="button" role="radio" aria-checked={s[key] === n} disabled={locked} data-value={n} onClick={() => set(key, n)}>
                  {key === 'size' ? sizeText(n) : g(n ? 'yes' : 'no')}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div class="aw-slide" data-control={key}>
            <Slider
              label={g(key)}
              min={lo}
              max={hi}
              step={step}
              value={s[key]}
              disabled={locked}
              format={key === 'hours' ? (n) => g('h', { n }) : undefined}
              onInput={(n) => set(key, n)}
            />
          </div>
        ),
      )}
      <div class="aw-total">
        <p>
          <b>{usd(total)}</b> {g('month')}
          <small>
            {usd(s.hours ? total / s.hours : 0, 3)} {g('hour')} · {s.hours === 730 ? g('allMonth', { n: 730 }) : g('h', { n: s.hours })}
          </small>
        </p>
        <ul>
          {lines.map(([k, v]) => (
            <li>
              <span>{g(`lines.${k}`)}</span>
              <span class="aw-bar" aria-hidden="true">
                <i style={`width:${(100 * v) / top}%`} />
              </span>
              <b>{usd(v)}</b>
            </li>
          ))}
          {!lines.length && <li>{g('nothing')}</li>}
        </ul>
      </div>
      <Meter as="ul" class="checks">
        {costChecks(ex, state).map((c) => (
          <Verdict ok={c.pass}>
            {g(`checks.${c.key}`, { v: (checkText[c.key] ?? String)(c.value) })}
            <span class="sr-only"> ({g(c.pass ? 'meets' : 'fails')})</span>
          </Verdict>
        ))}
      </Meter>
      <PriceNote />
    </div>
  );
}
