// Gráfico de velas en SVG, sin librerías. Las velas alcistas van huecas y las bajistas rellenas: no depende solo del color.
import { useMemo, useRef } from 'preact/hooks';
import { buildChart } from './market.js';
import { isUp } from './patterns.js';
import { g, num } from './text.js';

const W = 360;
const AXIS = 50; // columna de precios
const PW = W - AXIS;
const PH = 206; // alto del panel de precio
const SUB = 70; // alto de cada panel inferior
const GAP = 10;

/** Marcas «redondas» para un eje. */
function ticks(lo, hi, n = 4) {
  const raw = (hi - lo) / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v);
  return { values: out, dec: Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) };
}
const pathOf = (ys, x, y) => {
  let d = '';
  ys.forEach((v, i) => v !== null && (d += `${d ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`));
  return d;
};

/** Panel de RSI o de MACD bajo el precio. */
function Pane({ kind, data, x, top, w }) {
  if (kind === 'rsi') {
    const y = (v) => top + SUB - (v / 100) * SUB;
    return (
      <g>
        <rect class="tc-band" x="0" width={PW} y={y(70)} height={y(30) - y(70)} />
        {[70, 30].map((v) => (
          <g>
            <line class="tc-guide" x1="0" x2={PW} y1={y(v)} y2={y(v)} />
            <text class="tc-tick" x={PW + 5} y={y(v) + 4}>
              {v}
            </text>
          </g>
        ))}
        <path class="tc-l1" d={pathOf(data.rsi, x, y)} />
        <text class="tc-name" x="4" y={top + 11}>
          RSI 14
        </text>
      </g>
    );
  }
  const all = [...data.macd.line, ...data.macd.signal, ...data.macd.hist].filter((v) => v !== null);
  const m = Math.max(...all.map(Math.abs)) * 1.1 || 1;
  const y = (v) => top + SUB / 2 - (v / m) * (SUB / 2);
  return (
    <g>
      <line class="tc-guide" x1="0" x2={PW} y1={y(0)} y2={y(0)} />
      {data.macd.hist.map(
        (v, i) =>
          v !== null && <rect class={`tc-hist ${v >= 0 ? 'up' : 'dn'}`} x={x(i) - w / 2} width={w} y={Math.min(y(0), y(v))} height={Math.abs(y(v) - y(0))} />,
      )}
      <path class="tc-l1" d={pathOf(data.macd.line, x, y)} />
      <path class="tc-l2" d={pathOf(data.macd.signal, x, y)} />
      <text class="tc-tick" x={PW + 5} y={y(0) + 4}>
        0
      </text>
      <text class="tc-name" x="4" y={top + 11}>
        MACD 12 26 9
      </text>
    </g>
  );
}

/**
 * @param {object} p
 * @param {object} p.chart datos (ver market.js) más `title`, `volume`, `panes`, `ma`, `bb`, `levels`, `trends` y `tags`
 * @param {(price:number, index:number) => void} [p.onPick] toque en el gráfico: precio y vela más cercana
 * @param {{p:number,kind:string,label?:string}[]} [p.lines] líneas horizontales añadidas por el ejercicio
 * @param {{p:number, onDrag:(price:number)=>void}} [p.handle] línea que se puede arrastrar
 * @param {[number,number]} [p.zone] franja de respuestas correctas
 * @param {Record<number,string>} [p.hits] velas resaltadas: 'sel' | 'ok' | 'bad'
 * @param {number[]} [p.include] precios que deben caber en el eje
 */
export function Chart({ chart, onPick, lines = [], handle, zone, hits = {}, include = [] }) {
  const svg = useRef(null);
  const data = useMemo(() => buildChart(chart), [chart]);
  const { candles: ks, mas, bb } = data;
  const dec = chart.dec ?? 2;
  const all = [...(chart.levels ?? []), ...lines];
  const extra = [...all.map((l) => l.p), ...include, ...(chart.trends ?? []).flatMap((t) => [t[1], t[3]])];
  const series = [...mas.flatMap((m) => m.ys), ...(bb ? [...bb.upper, ...bb.lower] : [])].filter((v) => v !== null);
  const min = Math.min(...ks.map((k) => k.l), ...extra, ...series);
  const max = Math.max(...ks.map((k) => k.h), ...extra, ...series);
  const pad = (max - min) * 0.07 || 1;
  const volH = chart.volume ? 36 : 0;
  const y = (p) => 8 + ((max + pad - p) / (max - min + 2 * pad)) * (PH - 8 - volH);
  const priceAt = (py) => max + pad - ((py - 8) / (PH - 8 - volH)) * (max - min + 2 * pad);
  const slot = PW / ks.length;
  const x = (i) => (i + 0.5) * slot;
  const w = Math.max(2, Math.min(16, slot * 0.64));
  const maxV = Math.max(...ks.map((k) => k.v));
  const panes = (chart.panes ?? []).filter((p) => data[p]);
  const H = PH + panes.length * (SUB + GAP) + 4;

  const axis = ticks(min - pad * 0.5, max + pad * 0.5);

  const locate = (e) => {
    const b = svg.current.getBoundingClientRect();
    const px = ((e.clientX - b.left) / b.width) * W;
    const py = ((e.clientY - b.top) / b.height) * H;
    return [priceAt(Math.min(PH - volH, Math.max(8, py))), Math.min(ks.length - 1, Math.max(0, Math.floor(px / slot)))];
  };
  const last = ks.at(-1);
  const label =
    g('chart', {
      n: ks.length,
      a: num(ks[0].o, dec),
      b: num(last.c, dec),
      h: num(Math.max(...ks.map((k) => k.h)), dec),
      l: num(Math.min(...ks.map((k) => k.l)), dec),
    }) + (data.rsi ? ` ${g('withRsi', { v: num(data.rsi.at(-1), 0) })}` : '');

  // Velas resaltadas: las seguidas forman una sola franja.
  const bands = [];
  for (const [i, kind] of Object.entries(hits)) {
    const prev = bands.at(-1);
    if (prev && prev[1] === i - 1 && prev[2] === kind) prev[1] = Number(i);
    else bands.push([Number(i), Number(i), kind]);
  }
  /** Rincón libre para el nombre de una línea: a un lado u otro, encima o debajo, donde menos velas tape. */
  const spot = (l) => {
    const n = Math.ceil((l.label.length * 6.2 + 8) / slot);
    const py = y(l.p);
    const options = [
      ['start', 4, py - 4, ks.slice(0, n)],
      ['end', PW - 4, py - 4, ks.slice(-n)],
      ['start', 4, py + 12, ks.slice(0, n)],
      ['end', PW - 4, py + 12, ks.slice(-n)],
    ];
    const hidden = ([, , ty, near]) => near.filter((k) => y(k.h) < ty + 2 && y(k.l) > ty - 10).length;
    return options.reduce((best, o) => (hidden(o) < hidden(best) ? o : best));
  };

  // Las etiquetas de la derecha no se pisan entre sí: se reparten de arriba abajo.
  const tagsY = all.map((l, i) => ({ i, y: y(l.p) })).sort((a, b) => a.y - b.y); // prettier-ignore
  tagsY.forEach((t, i) => i && (t.y = Math.max(t.y, tagsY[i - 1].y + 16)));
  const tagY = Object.fromEntries(tagsY.map((t) => [t.i, t.y]));

  return (
    <figure class="tc">
      <figcaption>
        <b>{chart.title}</b>
        <span class="tc-legend">
          <i class="tc-key up" /> {g('up')} <i class="tc-key dn" /> {g('down')}
        </span>
        <span class="tc-sim">{g('sim')}</span>
      </figcaption>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} class={onPick ? 'pick' : ''} onClick={onPick && ((e) => onPick(...locate(e)))}>
        {axis.values.map((v) => (
          <g>
            <line class="tc-grid" x1="0" x2={PW} y1={y(v)} y2={y(v)} />
            {!all.some((_, i) => Math.abs(tagY[i] - y(v)) < 14) && (
              <text class="tc-tick" x={PW + 5} y={y(v) + 4}>
                {num(v, axis.dec)}
              </text>
            )}
          </g>
        ))}
        {zone && <rect class="tc-zone" x="0" width={PW} y={y(zone[1])} height={Math.max(3, y(zone[0]) - y(zone[1]))} />}
        {bands.map(([a, b, kind]) => {
          const bw = Math.max((b - a + 1) * slot, 10);
          return <rect class={`tc-hit ${kind}`} x={(x(a) + x(b) - bw) / 2} width={bw} y="0" height={H - 4} rx="4" />;
        })}
        {bb && (
          <>
            <path class="tc-bb" d={`${pathOf(bb.upper, x, y)}${pathOf([...bb.lower].reverse(), (i) => x(ks.length - 1 - i), y).replace('M', 'L')}Z`} />
            <path class="tc-l1 thin" d={pathOf(bb.mid, x, y)} />
          </>
        )}
        {chart.volume &&
          ks.map((k, i) => (
            <rect class={`tc-vol ${isUp(k) ? 'up' : 'dn'}`} x={x(i) - w / 2} width={w} y={PH - (k.v / maxV) * (volH - 6)} height={(k.v / maxV) * (volH - 6)} />
          ))}
        {ks.map((k, i) => (
          <g class={isUp(k) ? 'tc-up' : 'tc-dn'}>
            <line x1={x(i)} x2={x(i)} y1={y(k.h)} y2={y(Math.max(k.o, k.c))} />
            <line x1={x(i)} x2={x(i)} y1={y(Math.min(k.o, k.c))} y2={y(k.l)} />
            <rect x={x(i) - w / 2} width={w} y={y(Math.max(k.o, k.c))} height={Math.max(1.4, Math.abs(y(k.o) - y(k.c)))} rx="1" />
          </g>
        ))}
        {mas.map((m, i) => (
          <path class={`tc-l${i + 1}`} d={pathOf(m.ys, x, y)} />
        ))}
        {(chart.trends ?? []).map(([a, pa, b, pb]) => (
          <line class="tc-trend" x1={x(a)} y1={y(pa)} x2={x(b)} y2={y(pb)} />
        ))}
        {(chart.tags ?? []).map(([i, text, where]) => {
          const up = where !== 'below';
          return (
            <text class="tc-tag" x={Math.min(PW - 14, Math.max(14, x(i)))} y={up ? Math.max(11, y(ks[i].h) - 7) : Math.min(PH - 3, y(ks[i].l) + 15)}>
              {text}
            </text>
          );
        })}
        {all.map((l, i) => (
          <g class={`tc-level ${l.kind ?? ''}`}>
            <line x1="0" x2={PW} y1={y(l.p)} y2={y(l.p)} />
            <rect x={PW} width={AXIS} y={tagY[i] - 8} height="16" rx="5" />
            <text x={PW + AXIS / 2} y={tagY[i] + 4}>
              {num(l.p, l.p >= 1000 ? 0 : dec)}
            </text>
            {l.label &&
              [spot(l)].map(([anchor, tx, ty]) => (
                <text class="tc-ln" style={{ textAnchor: anchor }} x={tx} y={ty}>
                  {l.label}
                </text>
              ))}
          </g>
        ))}
        {handle && (
          <g
            class="tc-handle"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              e.preventDefault();
            }}
            onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && handle.onDrag(locate(e)[0])}
            onClick={(e) => e.stopPropagation()}
          >
            <rect x="0" width={W} y={y(handle.p) - 14} height="28" />
            <circle cx={PW - 22} cy={y(handle.p)} r="11" />
            <path d={`M${PW - 26} ${y(handle.p) - 2}l4-4 4 4M${PW - 26} ${y(handle.p) + 2}l4 4 4-4`} />
          </g>
        )}
        {panes.map((p, i) => (
          <Pane kind={p} data={data} x={x} w={w} top={PH + GAP + i * (SUB + GAP)} />
        ))}
      </svg>
      {(mas.length > 0 || bb || panes.includes('macd')) && (
        <p class="tc-series">
          {mas.map((m, i) => (
            <span>
              <i class={`tc-sw l${i + 1}`} /> {m.kind.toUpperCase()} {m.n}
            </span>
          ))}
          {bb && (
            <span>
              <i class="tc-sw bb" /> Bollinger {chart.bb.join(', ')}
            </span>
          )}
          {panes.includes('macd') && (
            <>
              <span>
                <i class="tc-sw l1" /> MACD
              </span>
              <span>
                <i class="tc-sw l2" /> {g('signal')}
              </span>
            </>
          )}
        </p>
      )}
    </figure>
  );
}
