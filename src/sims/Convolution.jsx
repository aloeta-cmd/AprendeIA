// Mini simulación: aplicar un filtro 3×3 (convolución) a una imagen pequeña.
import { lang } from '../i18n/index.js';
import { convolve, KERNELS, parseImage } from '../lib/vision.js';

const CYCLE = [0, 1, 2, -2, -1];

export function Img({ data, signed, label }) {
  const h = data.length;
  const w = data[0].length;
  const max = Math.max(1e-9, ...data.flat().map(Math.abs));
  return (
    <svg viewBox={`0 0 ${w} ${h}`} class="figure pixelated" role="img" aria-label={label} shape-rendering="crispEdges">
      {data.map((row, y) =>
        row.map((v, x) => {
          const g = signed ? 0.5 + v / (2 * max) : Math.max(0, Math.min(1, v));
          const c = Math.round(g * 255);
          return <rect x={x} y={y} width="1.02" height="1.02" fill={`rgb(${c},${c},${c})`} />;
        }),
      )}
    </svg>
  );
}

export function ConvolutionSim({ ex, value, onChange, locked }) {
  const img = parseImage(ex.image);
  const st = value ?? { kernel: KERNELS.identity.k, preset: 'identity' };
  const out = convolve(img, st.kernel);
  const signed = st.kernel.flat().some((v) => v < 0);
  const setCell = (i, j) => {
    const k = st.kernel.map((r) => [...r]);
    const cur = Math.round(k[i][j]);
    k[i][j] = CYCLE[(CYCLE.indexOf(CYCLE.includes(cur) ? cur : 0) + 1) % CYCLE.length];
    onChange({ kernel: k, preset: null });
  };
  const fmt = (v) => (Number.isInteger(v) ? String(v) : v.toLocaleString(lang, { maximumFractionDigits: 2 }));
  return (
    <div class="sim">
      <div class="conv-row">
        <div>
          <Img data={img} label="Imagen original" />
          <span class="hint">original</span>
        </div>
        <div class="kernel" role="group" aria-label="Filtro 3 por 3">
          {st.kernel.map((r, i) =>
            r.map((v, j) => (
              <button
                type="button"
                class={`kcell ${v > 0 ? 'pos' : v < 0 ? 'neg' : ''}`}
                disabled={locked || !ex.editable}
                aria-label={`Peso fila ${i + 1} columna ${j + 1}: ${fmt(v)}`}
                onClick={() => setCell(i, j)}
              >
                {fmt(v)}
              </button>
            )),
          )}
        </div>
        <div>
          <Img data={out} signed={signed} label="Imagen filtrada" />
          <span class="hint">resultado</span>
        </div>
      </div>
      {ex.editable && <p class="hint">Toca una casilla del filtro para cambiar su peso (0 → 1 → 2 → −2 → −1).</p>}
      <div class="seg" role="radiogroup" aria-label="Filtros predefinidos">
        {(ex.presets ?? Object.keys(KERNELS)).map((key) => (
          <button
            type="button"
            role="radio"
            aria-checked={st.preset === key}
            disabled={locked}
            onClick={() => onChange({ kernel: KERNELS[key].k, preset: key })}
          >
            {KERNELS[key].name}
          </button>
        ))}
      </div>
    </div>
  );
}
