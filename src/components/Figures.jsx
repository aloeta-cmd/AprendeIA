// Ilustraciones/diagramas de las explicaciones. SVG en línea que respeta tema claro/oscuro.
// Las figuras de la unidad 1 están traducidas (src/i18n → «fig»); el resto, por ahora, solo en español.
import { fmtPct, t } from '../i18n/index.js';
const T = (props) => <text text-anchor="middle" font-size="12" {...props} />;

function AiTasks() {
  const items = [
    [t('fig.see'), t('fig.seeSub')],
    [t('fig.understand'), t('fig.understandSub')],
    [t('fig.predict'), t('fig.predictSub')],
    [t('fig.decide'), t('fig.decideSub')],
  ];
  return (
    <svg viewBox="0 0 320 150" role="img" aria-label={t('fig.aiTasksLabel')}>
      <circle cx="160" cy="75" r="26" class="fv" />
      <T x="160" y="80" class="w" font-size="14">
        {t('fig.ai')}
      </T>
      {items.map(([a, b], i) => {
        const x = i % 2 ? 250 : 70;
        const y = i < 2 ? 38 : 112;
        return (
          <g>
            <line x1="160" y1="75" x2={x} y2={y} class="sv" stroke-width="2" stroke-dasharray="4 4" />
            <rect x={x - 62} y={y - 22} width="124" height="44" rx="12" class="fvs" />
            <T x={x} y={y - 3}>
              {a}
            </T>
            <T x={x} y={y + 13} class="m" font-size="10">
              {b}
            </T>
          </g>
        );
      })}
    </svg>
  );
}

function NarrowGeneral() {
  return (
    <svg viewBox="0 0 320 140" role="img" aria-label={t('fig.narrowLabel')}>
      <rect x="10" y="20" width="140" height="100" rx="14" class="fs" />
      <T x="80" y="40">
        {t('fig.narrow')}
      </T>
      <rect x="60" y="56" width="40" height="40" rx="8" class="fa" />
      <T x="80" y="81" class="d">
        ♞
      </T>
      <T x="80" y="112" class="m" font-size="10">
        {t('fig.narrowSub')}
      </T>
      <rect x="170" y="20" width="140" height="100" rx="14" class="fs" />
      <T x="240" y="40">
        {t('fig.general')}
      </T>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect x={188 + (i % 3) * 36} y={52 + Math.floor(i / 3) * 26} width="30" height="20" rx="6" class="fvs" />
      ))}
      <T x="240" y="112" class="m" font-size="10">
        {t('fig.generalSub')}
      </T>
    </svg>
  );
}

function RulesVsMl() {
  const box = (x, y, label, cls = 'fvs', w = 78) => (
    <g>
      <rect x={x} y={y} width={w} height="30" rx="8" class={cls} />
      <T x={x + w / 2} y={y + 19} font-size="11">
        {label}
      </T>
    </g>
  );
  return (
    <svg viewBox="0 0 320 190" role="img" aria-label={t('fig.rulesLabel')}>
      <T x="160" y="16" class="m" font-size="11">
        {t('fig.classic')}
      </T>
      {box(10, 26, t('fig.rules'))}
      {box(10, 62, t('fig.data'))}
      <rect x="120" y="38" width="80" height="42" rx="10" class="fs" />
      <T x="160" y="63" font-size="11">
        {t('fig.program')}
      </T>
      {box(222, 44, t('fig.answers'), 'fas', 94)}
      <path d="M90 41 L118 52 M90 77 L118 66 M202 59 L220 59" class="si" stroke-width="2" />
      <T x="160" y="112" class="m" font-size="11">
        {t('fig.ml')}
      </T>
      {box(10, 122, t('fig.data'))}
      {box(10, 158, t('fig.answers'))}
      <rect x="120" y="134" width="80" height="42" rx="10" class="fs" />
      <T x="160" y="159" font-size="11">
        {t('fig.algorithm')}
      </T>
      {box(222, 140, t('fig.rulesModel'), 'fas', 94)}
      <path d="M90 137 L118 148 M90 173 L118 162 M202 155 L220 155" class="si" stroke-width="2" />
    </svg>
  );
}

function Nested() {
  return (
    <svg viewBox="0 0 320 200" role="img" aria-label={t('fig.nestedLabel')}>
      <ellipse cx="160" cy="100" rx="150" ry="92" class="fvs" />
      <ellipse cx="175" cy="115" rx="105" ry="66" class="fs" />
      <ellipse cx="190" cy="130" rx="60" ry="38" class="fv" />
      <T x="88" y="44">
        {t('fig.aiFull')}
      </T>
      <T x="150" y="76">
        {t('fig.ml')}
      </T>
      <T x="190" y="128" class="w" font-size="11">
        {t('fig.deep1')}
      </T>
      <T x="190" y="143" class="w" font-size="11">
        {t('fig.deep2')}
      </T>
    </svg>
  );
}

function Timeline() {
  const ev = [
    [1950, 'Turing'],
    [1956, 'Dartmouth'],
    [1958, t('fig.perceptron')],
    [1997, 'Deep Blue'],
    [2012, 'AlexNet'],
    [2017, 'Transformer'],
  ];
  const x = (y) => 20 + ((y - 1950) / (2017 - 1950)) * 280;
  return (
    <svg viewBox="0 0 320 130" role="img" aria-label={t('fig.timelineLabel')}>
      <rect x={x(1974)} y="52" width={x(1980) - x(1974)} height="14" rx="4" class="fs" />
      <rect x={x(1987)} y="52" width={x(1993) - x(1987)} height="14" rx="4" class="fs" />
      <T x={(x(1974) + x(1993)) / 2} y="90" class="m" font-size="10">
        {t('fig.winters')}
      </T>
      <line x1="14" y1="59" x2="306" y2="59" class="sv" stroke-width="3" />
      {ev.map(([y, n], i) => (
        <g>
          <circle cx={x(y)} cy="59" r="6" class={i > 2 ? 'fa' : 'fv'} />
          <T x={x(y) + (i === 1 ? 4 : 0)} y={i % 2 ? 116 : 30} font-size="10">
            {n}
          </T>
          <T x={x(y) + (i === 1 ? 4 : 0)} y={i % 2 ? 104 : 42} class="m" font-size="9">
            {y}
          </T>
        </g>
      ))}
    </svg>
  );
}

function Perceptron() {
  return (
    <svg viewBox="0 0 320 150" role="img" aria-label={t('fig.perceptronLabel')}>
      {[40, 110].map((y, i) => (
        <g>
          <circle cx="30" cy={y} r="16" class="fvs" />
          <T x="30" y={y + 4}>
            x{i ? '₂' : '₁'}
          </T>
          <line x1="46" y1={y} x2="146" y2="75" class="sv" stroke-width={i ? 4 : 2} />
          <T x="96" y={i ? 108 : 50} class="m" font-size="11">
            w{i ? '₂' : '₁'}
          </T>
        </g>
      ))}
      <circle cx="170" cy="75" r="26" class="fv" />
      <T x="170" y="81" class="w" font-size="18">
        Σ
      </T>
      <T x="170" y="124" class="m" font-size="10">
        {t('fig.plusBias')}
      </T>
      <line x1="196" y1="75" x2="226" y2="75" class="sv" stroke-width="2" />
      <rect x="226" y="55" width="40" height="40" rx="8" class="fs" />
      <path d="M232 85 L246 85 L246 65 L260 65" class="sa" stroke-width="2.5" />
      <line x1="266" y1="75" x2="290" y2="75" class="sa" stroke-width="2.5" />
      <circle cx="300" cy="75" r="10" class="fa" />
      <T x="300" y="104" class="m" font-size="10">
        0 / 1
      </T>
    </svg>
  );
}

function NextToken() {
  const opts = [
    [t('fig.sunny'), 0.62],
    [t('fig.cloudy'), 0.25],
    [t('fig.cold'), 0.1],
  ];
  return (
    <svg viewBox="0 0 320 140" role="img" aria-label={t('fig.nextLabel')}>
      <rect x="8" y="14" width="140" height="34" rx="10" class="fs" />
      <T x="78" y="36">
        {t('fig.prompt')}
      </T>
      <path d="M78 50 L78 70" class="si" stroke-width="2" />
      <rect x="40" y="70" width="76" height="30" rx="10" class="fv" />
      <T x="78" y="90" class="w" font-size="11">
        {t('fig.model')}
      </T>
      {opts.map(([w, p], i) => (
        <g>
          <path d={`M118 85 L170 ${30 + i * 38}`} class="si" stroke-width="1.5" />
          <rect x="174" y={16 + i * 38} width={130 * p + 10} height="26" rx="6" class={i ? 'fvs' : 'fa'} />
          <text x="180" y={34 + i * 38} font-size="11" class={i ? '' : 'd'}>
            {w} {fmtPct(p)}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Dataset() {
  const head = ['m²', 'hab.', 'barrio', 'precio'];
  const rows = [
    ['70', '2', 'Centro', '210 k'],
    ['95', '3', 'Norte', '245 k'],
    ['50', '1', 'Sur', '130 k'],
  ];
  const cw = [60, 56, 84, 80];
  let acc = 20;
  const cols = cw.map((w) => {
    const x = acc;
    acc += w;
    return x;
  });
  return (
    <svg
      viewBox="0 0 320 170"
      role="img"
      aria-label="Tabla: cada fila es una casa (ejemplo); m², habitaciones y barrio son características; el precio es la etiqueta"
    >
      <rect x={cols[3]} y="20" width={cw[3]} height="124" rx="8" class="fas" />
      {head.map((h, i) => (
        <T x={cols[i] + cw[i] / 2} y="40">
          {h}
        </T>
      ))}
      <line x1="20" y1="50" x2="300" y2="50" class="si" stroke-width="1.5" />
      {rows.map((r, j) =>
        r.map((c, i) => (
          <T x={cols[i] + cw[i] / 2} y={74 + j * 26} class={i === 3 ? '' : 'm'}>
            {c}
          </T>
        )),
      )}
      <T x={(cols[0] + cols[3]) / 2} y="164" class="m" font-size="11">
        características
      </T>
      <path d={`M${cols[0] + 6} 150 L${cols[3] - 6} 150`} class="sv" stroke-width="2" />
      <T x={cols[3] + cw[3] / 2} y="164" font-size="11">
        etiqueta
      </T>
    </svg>
  );
}

function Split() {
  return (
    <svg viewBox="0 0 320 110" role="img" aria-label="Los datos se dividen: 70 % entrenamiento, 15 % validación y 15 % prueba">
      <rect x="10" y="30" width="210" height="40" rx="8" class="fv" />
      <rect x="224" y="30" width="41" height="40" rx="8" class="fvs" />
      <rect x="269" y="30" width="41" height="40" rx="8" class="fa" />
      <T x="115" y="55" class="w">
        Entrenamiento
      </T>
      <T x="244" y="92" class="m" font-size="10">
        validación
      </T>
      <T x="290" y="92" class="m" font-size="10">
        prueba
      </T>
      <T x="160" y="18" class="m" font-size="10">
        todos los datos, separados antes de empezar
      </T>
    </svg>
  );
}

function KnnFig() {
  const pts = [
    [60, 50, 1],
    [90, 40, 1],
    [80, 80, 1],
    [200, 110, 0],
    [230, 90, 0],
    [250, 120, 0],
    [120, 70, 0],
  ];
  return (
    <svg viewBox="0 0 320 150" role="img" aria-label="Un punto nuevo y sus tres vecinos más cercanos; la mayoría decide su clase">
      <circle cx="100" cy="62" r="40" class="fas" />
      {pts.map(([x, y, l]) =>
        l ? <circle cx={x} cy={y} r="7" class="fv" /> : <rect x={x - 6} y={y - 6} width="12" height="12" rx="2" fill="var(--ink-soft)" />,
      )}
      <T x="100" y="67" font-size="16">
        ★
      </T>
      <T x="230" y="40" class="m" font-size="11">
        k = 3 → 2 ● y 1 ■
      </T>
      <T x="230" y="56" font-size="11">
        predicción: ●
      </T>
    </svg>
  );
}

function LineFig() {
  return (
    <svg viewBox="0 0 320 160" role="img" aria-label="Recta y = m·x + b: b es el corte con el eje vertical y m la pendiente">
      <line x1="30" y1="140" x2="300" y2="140" class="si" stroke-width="1.5" />
      <line x1="30" y1="140" x2="30" y2="10" class="si" stroke-width="1.5" />
      <line x1="30" y1="110" x2="290" y2="30" class="sv" stroke-width="3" />
      <circle cx="30" cy="110" r="5" class="fa" />
      <T x="58" y="124" font-size="11">
        b (corte)
      </T>
      <path d="M160 70 L220 70 L220 51.5" class="sa" stroke-width="2" stroke-dasharray="4 3" />
      <T x="190" y="86" class="m" font-size="10">
        +1 en x
      </T>
      <T x="262" y="66" font-size="11">
        +m en y
      </T>
      {[
        [70, 92],
        [110, 92],
        [150, 70],
        [190, 70],
        [235, 40],
        [260, 46],
      ].map(([x, y]) => (
        <circle cx={x} cy={y} r="4" class="fvs" />
      ))}
    </svg>
  );
}

function SigmoidFig() {
  const pts = Array.from({ length: 61 }, (_, i) => {
    const z = (i - 30) / 5;
    return `${30 + i * 4.5},${130 - 110 / (1 + Math.exp(-z))}`;
  }).join(' ');
  return (
    <svg
      viewBox="0 0 320 160"
      role="img"
      aria-label="Curva sigmoide: transforma cualquier número en una probabilidad entre 0 y 1; el umbral 0,5 separa las clases"
    >
      <line x1="30" y1="130" x2="300" y2="130" class="si" stroke-width="1.5" />
      <line x1="30" y1="75" x2="300" y2="75" class="sa" stroke-width="1.5" stroke-dasharray="5 4" />
      <polyline points={pts} class="sv" stroke-width="3" />
      <T x="14" y="24" class="m" font-size="10">
        1
      </T>
      <T x="14" y="134" class="m" font-size="10">
        0
      </T>
      <T x="270" y="70" font-size="10">
        umbral 0,5
      </T>
      <T x="80" y="150" class="m" font-size="10">
        clase 0
      </T>
      <T x="250" y="150" class="m" font-size="10">
        clase 1
      </T>
    </svg>
  );
}

function Confusion() {
  const cell = (x, y, label, d, cls) => (
    <g>
      <rect x={x} y={y} width="96" height="46" rx="8" class={cls} />
      <T x={x + 48} y={y + 21}>
        {label}
      </T>
      <T x={x + 48} y={y + 37} class="m" font-size="9">
        {d}
      </T>
    </g>
  );
  return (
    <svg viewBox="0 0 320 150" role="img" aria-label="Matriz de confusión con verdaderos positivos, falsos positivos, falsos negativos y verdaderos negativos">
      <T x="208" y="14" class="m" font-size="10">
        realidad
      </T>
      <T x="160" y="32" font-size="10">
        sí
      </T>
      <T x="258" y="32" font-size="10">
        no
      </T>
      <T x="40" y="68" font-size="10">
        dije sí
      </T>
      <T x="40" y="118" font-size="10">
        dije no
      </T>
      {cell(112, 40, 'VP', 'acierto', 'fvs')}
      {cell(212, 40, 'FP', 'falsa alarma', 'fas')}
      {cell(112, 90, 'FN', 'se escapa', 'fas')}
      {cell(212, 90, 'VN', 'acierto', 'fvs')}
    </svg>
  );
}

function Activations() {
  const plot = (x0, title, f, lo, hi) => {
    const pts = Array.from({ length: 41 }, (_, i) => {
      const z = -4 + (8 * i) / 40;
      return `${x0 + 6 + i * 2.2},${100 - ((f(z) - lo) / (hi - lo)) * 70}`;
    }).join(' ');
    return (
      <g>
        <rect x={x0} y="20" width="100" height="90" rx="10" class="fs" />
        <line x1={x0 + 6} y1="65" x2={x0 + 94} y2="65" class="si" stroke-width="0.8" />
        <polyline points={pts} class="sv" stroke-width="2.5" />
        <T x={x0 + 50} y="128" font-size="11">
          {title}
        </T>
      </g>
    );
  };
  return (
    <svg viewBox="0 0 320 140" role="img" aria-label="Gráficas de las activaciones sigmoide, tanh y ReLU">
      {plot(4, 'sigmoide', (z) => 1 / (1 + Math.exp(-z)), -1, 1)}
      {plot(110, 'tanh', Math.tanh, -1, 1)}
      {plot(216, 'ReLU', (z) => Math.max(0, z) / 4, -1, 1)}
    </svg>
  );
}

function Layers() {
  const cols = [[60, 100], [35, 80, 125, 170].map((y) => y - 7), [50, 100, 150], [100]];
  const X = [30, 115, 200, 285];
  const cls = ['fvs', 'fv', 'fv', 'fa'];
  return (
    <svg viewBox="0 0 320 190" role="img" aria-label="Red con capa de entrada de 2 neuronas, dos capas ocultas y una salida">
      {cols
        .slice(0, -1)
        .map((col, c) => col.map((y1) => cols[c + 1].map((y2) => <line x1={X[c]} y1={y1} x2={X[c + 1]} y2={y2} class="si" stroke-width="1" opacity="0.6" />)))}
      {cols.map((col, c) => col.map((y) => <circle cx={X[c]} cy={y} r="11" class={cls[c]} />))}
      <T x={X[0]} y="184" class="m" font-size="10">
        entrada
      </T>
      <T x={(X[1] + X[2]) / 2} y="184" class="m" font-size="10">
        capas ocultas
      </T>
      <T x={X[3]} y="184" class="m" font-size="10">
        salida
      </T>
    </svg>
  );
}

function Backprop() {
  const X = [40, 140, 240];
  return (
    <svg viewBox="0 0 320 150" role="img" aria-label="Hacia delante se calcula la predicción; hacia atrás se propaga el error con la regla de la cadena">
      <path d="M40 40 L270 40" class="sv" stroke-width="3" />
      <path d="M262 33 L272 40 L262 47" class="sv" stroke-width="3" />
      <T x="150" y="28" font-size="11">
        hacia delante: predicción
      </T>
      {X.map((x, i) => (
        <circle cx={x} cy="75" r="16" class={i === 2 ? 'fa' : 'fv'} />
      ))}
      <T x="290" y="80" font-size="11">
        pérdida
      </T>
      <path d="M270 112 L40 112" class="sa" stroke-width="3" stroke-dasharray="7 5" />
      <path d="M48 105 L38 112 L48 119" class="sa" stroke-width="3" />
      <T x="150" y="138" font-size="11">
        hacia atrás: gradientes (regla de la cadena)
      </T>
    </svg>
  );
}

function Embeddings() {
  const words = [
    ['perro', 60, 50],
    ['gato', 92, 64],
    ['caballo', 70, 92],
    ['lunes', 220, 40],
    ['martes', 252, 58],
    ['viernes', 232, 82],
    ['París', 170, 130],
    ['Roma', 205, 142],
    ['Madrid', 150, 150],
  ];
  return (
    <svg viewBox="0 0 320 175" role="img" aria-label="Mapa de embeddings: animales, días de la semana y capitales forman grupos separados">
      <ellipse cx="78" cy="70" rx="58" ry="40" class="fvs" />
      <ellipse cx="236" cy="60" rx="58" ry="38" class="fvs" />
      <ellipse cx="178" cy="142" rx="62" ry="26" class="fas" />
      {words.map(([w, x, y]) => (
        <g>
          <circle cx={x} cy={y} r="4" class="fv" />
          <T x={x} y={y - 8} font-size="10">
            {w}
          </T>
        </g>
      ))}
    </svg>
  );
}

function AttentionFig() {
  const toks = ['El', 'gato', '…', 'estaba', 'cansado'];
  const xs = [30, 90, 150, 210, 280];
  const w = [0.05, 0.5, 0.05, 0.2, 0.2];
  return (
    <svg viewBox="0 0 320 120" role="img" aria-label="La palabra cansado presta más atención a gato que a las demás">
      {xs.slice(0, 4).map((x, i) => (
        <path d={`M280 80 Q ${(280 + x) / 2} ${80 - 30 - (280 - x) / 5} ${x} 80`} class="sv" stroke-width={1 + w[i] * 12} opacity={0.3 + w[i]} />
      ))}
      {toks.map((tok, i) => (
        <g>
          <rect x={xs[i] - 28} y="82" width="56" height="26" rx="8" class={i === 4 ? 'fa' : 'fvs'} />
          <T x={xs[i]} y="99" font-size="11" class={i === 4 ? 'd' : ''}>
            {tok}
          </T>
        </g>
      ))}
    </svg>
  );
}

function TransformerFig() {
  const box = (y, label, cls = 'fvs') => (
    <g>
      <rect x="80" y={y} width="160" height="26" rx="8" class={cls} />
      <T x="160" y={y + 17} font-size="11" class={cls === 'fv' ? 'w' : cls === 'fa' ? 'd' : ''}>
        {label}
      </T>
    </g>
  );
  return (
    <svg
      viewBox="0 0 320 220"
      role="img"
      aria-label="Transformer: tokens, embeddings más posición, bloques repetidos de atención y feed-forward, y probabilidades del siguiente token"
    >
      {box(186, 'tokens')}
      {box(150, 'embeddings + posición')}
      <rect x="64" y="46" width="192" height="94" rx="12" class="fs" />
      {box(96, 'autoatención', 'fv')}
      {box(58, 'red feed-forward', 'fv')}
      <T x="282" y="98" class="m" font-size="11">
        × N
      </T>
      {box(10, 'probabilidad del siguiente token', 'fa')}
      <path d="M160 186 L160 176 M160 150 L160 140 M160 46 L160 36" class="si" stroke-width="2" />
    </svg>
  );
}

function ContextFig() {
  const blocks = ['sistema', 'mensaje 1', 'respuesta 1', 'mensaje 2', 'documento', 'respuesta'];
  return (
    <svg viewBox="0 0 320 110" role="img" aria-label="Ventana de contexto: instrucciones, mensajes, documentos y respuesta deben caber dentro">
      <rect x="40" y="20" width="270" height="52" rx="10" class="sa" stroke-width="2.5" stroke-dasharray="6 4" />
      <T x="175" y="14" class="m" font-size="10">
        ventana de contexto (en tokens)
      </T>
      <rect x="4" y="32" width="30" height="28" rx="6" class="fs" opacity="0.5" />
      <T x="19" y="88" class="m" font-size="9">
        fuera
      </T>
      {blocks.map((b, i) => (
        <g>
          <rect x={46 + i * 44} y="32" width="40" height="28" rx="6" class={i === 5 ? 'fa' : 'fvs'} />
          <text x={66 + i * 44} y="50" text-anchor="middle" font-size="7.5" class={i === 5 ? 'd' : ''}>
            {b}
          </text>
        </g>
      ))}
    </svg>
  );
}

function RagFig() {
  const step = (x, label, cls = 'fvs') => (
    <g>
      <rect x={x} y="40" width="70" height="40" rx="8" class={cls} />
      <T x={x + 35} y="64" font-size="10" class={cls === 'fa' ? 'd' : cls === 'fv' ? 'w' : ''}>
        {label}
      </T>
    </g>
  );
  return (
    <svg viewBox="0 0 320 120" role="img" aria-label="RAG: pregunta, búsqueda en documentos, contexto ampliado y respuesta con citas">
      {step(4, 'pregunta')}
      {step(84, 'buscar docs', 'fs')}
      {step(164, 'prompt + docs')}
      {step(244, 'respuesta', 'fa')}
      <path d="M74 60 L84 60 M154 60 L164 60 M234 60 L244 60" class="si" stroke-width="2" />
      <rect x="92" y="90" width="54" height="22" rx="4" class="fs" />
      <T x="119" y="105" class="m" font-size="9">
        tus documentos
      </T>
      <T x="279" y="100" class="m" font-size="9">
        con citas
      </T>
    </svg>
  );
}

function FitFig() {
  const pts = [
    [20, 90],
    [60, 60],
    [100, 40],
    [140, 46],
    [180, 70],
    [220, 96],
  ];
  const panel = (x0, title, path) => (
    <g transform={`translate(${x0} 0)`}>
      <rect x="0" y="10" width="98" height="96" rx="10" class="fs" />
      <path d={path} class="sv" stroke-width="2.5" />
      {pts.map(([x, y]) => (
        <circle cx={8 + x * 0.36} cy={y} r="3.5" class="fa" />
      ))}
      <T x="49" y="124" font-size="10">
        {title}
      </T>
    </g>
  );
  return (
    <svg
      viewBox="0 0 320 132"
      role="img"
      aria-label="Tres ajustes: una recta que no sigue los datos (subajuste), una curva suave (bien) y una curva que zigzaguea por cada punto (sobreajuste)"
    >
      {panel(4, 'subajuste', 'M8 74 L90 66')}
      {panel(111, 'bien', 'M8 92 Q48 10 90 98')}
      {panel(218, 'sobreajuste', 'M15 90 C20 40 25 40 30 60 S 40 20 44 40 S 52 70 58 46 S 70 120 74 70 S 84 80 87 96')}
    </svg>
  );
}

function KFold() {
  return (
    <svg viewBox="0 0 320 130" role="img" aria-label="Validación cruzada con 5 particiones: en cada ronda una parte distinta valida y las demás entrenan">
      {[0, 1, 2, 3, 4].map((r) => (
        <g>
          <T x="22" y={24 + r * 22} class="m" font-size="9">
            ronda {r + 1}
          </T>
          {[0, 1, 2, 3, 4].map((c) => (
            <rect x={46 + c * 54} y={12 + r * 22} width="50" height="17" rx="4" class={c === r ? 'fa' : 'fvs'} />
          ))}
        </g>
      ))}
    </svg>
  );
}

function Rgb() {
  return (
    <svg viewBox="0 0 320 120" role="img" aria-label="Un píxel de color se forma con tres números: rojo, verde y azul">
      {[
        ['R', '#e5484d', 220],
        ['G', '#30a46c', 80],
        ['B', '#3e63dd', 140],
      ].map(([c, col, v], i) => (
        <g>
          <rect x={20 + i * 14} y={20 + i * 14} width="70" height="70" rx="8" fill={col} opacity="0.85" />
          <text x={140} y={40 + i * 22} font-size="12" class="">
            {c} = {v}
          </text>
        </g>
      ))}
      <rect x="230" y="30" width="60" height="60" rx="10" fill="rgb(220,80,140)" />
      <T x="260" y="106" class="m" font-size="10">
        un píxel
      </T>
    </svg>
  );
}

function ConvFig() {
  const g = 18;
  return (
    <svg
      viewBox="0 0 320 130"
      role="img"
      aria-label="Un filtro de 3 por 3 se desliza sobre la imagen; en cada posición multiplica y suma para dar un píxel del resultado"
    >
      {Array.from({ length: 25 }, (_, i) => (
        <rect x={10 + (i % 5) * g} y={20 + Math.floor(i / 5) * g} width={g - 2} height={g - 2} rx="2" class="fs" />
      ))}
      <rect x={10 + g} y={20 + g} width={g * 3 - 2} height={g * 3 - 2} rx="4" class="sa" stroke-width="3" />
      <T x="140" y="66" font-size="12">
        × filtro, Σ
      </T>
      <path d="M110 70 L180 70" class="si" stroke-width="2" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect x={200 + (i % 3) * g} y={38 + Math.floor(i / 3) * g} width={g - 2} height={g - 2} rx="2" class={i === 4 ? 'fa' : 'fvs'} />
      ))}
      <T x="227" y="112" class="m" font-size="10">
        mapa de características
      </T>
    </svg>
  );
}

function CnnFig() {
  const stack = (x, n, w, h, cls) =>
    Array.from({ length: n }, (_, i) => <rect x={x + i * 5} y={60 - h / 2 - i * 5} width={w} height={h} rx="4" class={cls} opacity="0.9" />);
  return (
    <svg
      viewBox="0 0 320 130"
      role="img"
      aria-label="Red convolucional: imagen, capas de convolución y pooling cada vez más pequeñas y profundas, y una salida con la clase"
    >
      {stack(8, 1, 56, 56, 'fs')}
      {stack(82, 4, 44, 44, 'fvs')}
      {stack(158, 6, 28, 28, 'fv')}
      <rect x="236" y="40" width="14" height="44" rx="4" class="fvs" />
      <rect x="270" y="48" width="40" height="26" rx="8" class="fa" />
      <T x="290" y="65" class="d" font-size="10">
        gato
      </T>
      <T x="36" y="118" class="m" font-size="9">
        imagen
      </T>
      <T x="112" y="118" class="m" font-size="9">
        conv + pool
      </T>
      <T x="186" y="118" class="m" font-size="9">
        conv + pool
      </T>
      <T x="250" y="118" class="m" font-size="9">
        densa
      </T>
    </svg>
  );
}

function VisionTasks() {
  const frame = (x, title, extra) => (
    <g transform={`translate(${x} 0)`}>
      <rect x="0" y="10" width="96" height="80" rx="10" class="fs" />
      <circle cx="34" cy="54" r="16" class="fvs" />
      <rect x="56" y="40" width="28" height="34" rx="4" class="fvs" />
      {extra}
      <T x="48" y="108" font-size="10">
        {title}
      </T>
    </g>
  );
  return (
    <svg
      viewBox="0 0 320 116"
      role="img"
      aria-label="Clasificación: una etiqueta para la imagen. Detección: cajas alrededor de los objetos. Segmentación: los píxeles de cada objeto coloreados"
    >
      {frame(
        4,
        'clasificación',
        <T x="48" y="28" font-size="10">
          «gato»
        </T>,
      )}
      {frame(
        112,
        'detección',
        <g>
          <rect x="15" y="35" width="38" height="38" rx="3" class="sa" stroke-width="2" />
          <rect x="52" y="36" width="36" height="42" rx="3" class="sv" stroke-width="2" />
        </g>,
      )}
      {frame(
        220,
        'segmentación',
        <g>
          <circle cx="34" cy="54" r="16" class="fa" />
          <rect x="56" y="40" width="28" height="34" rx="4" class="fv" />
        </g>,
      )}
    </svg>
  );
}

function DiffusionFig() {
  const cells = [0, 1, 2, 3, 4];
  const r = (i, j) => ((i * 7 + j * 13) % 10) / 10;
  return (
    <svg
      viewBox="0 0 320 130"
      role="img"
      aria-label="Proceso directo: la imagen se llena de ruido paso a paso. Proceso inverso: desde el ruido, la red lo quita paso a paso hasta obtener una imagen"
    >
      {cells.map((k) => {
        const x = 8 + k * 62;
        return (
          <g>
            <rect x={x} y="34" width="54" height="54" rx="8" class="fs" />
            <path d={`M${x + 8} ${74} L${x + 27} ${48} L${x + 46} ${74} Z`} class="fv" opacity={1 - k * 0.22} />
            {Array.from({ length: 12 }, (_, j) => (
              <circle cx={x + 6 + ((j * 17 + k * 5) % 44)} cy={40 + ((j * 23 + k * 11) % 44)} r={1.5 + r(j, k) * 2} class="fa" opacity={k * 0.24} />
            ))}
          </g>
        );
      })}
      <path d="M20 20 H300" class="sa" stroke-width="2" marker-end="url(#df-a)" />
      <path d="M300 108 H20" class="sv" stroke-width="2" marker-end="url(#df-b)" />
      <defs>
        <marker id="df-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 L10 5 L0 10 Z" fill="var(--accent-ink)" />
        </marker>
        <marker id="df-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 L10 5 L0 10 Z" fill="var(--hero)" />
        </marker>
      </defs>
      <T x="160" y="14" font-size="10">
        añadir ruido (directo)
      </T>
      <T x="160" y="124" font-size="10">
        quitar ruido guiado por el texto (inverso)
      </T>
    </svg>
  );
}

function ApiCallFig() {
  return (
    <svg
      viewBox="0 0 320 170"
      role="img"
      aria-label="Tu programa envía una petición con clave, modelo, mensajes y parámetros; la API devuelve el texto, el motivo de parada y los tokens usados"
    >
      <rect x="6" y="10" width="140" height="150" rx="12" class="fs" />
      <T x="76" y="28" font-size="11">
        petición
      </T>
      {['🔑 clave (cabecera)', 'model', 'messages', 'max_tokens', 'temperature'].map((lbl, i) => (
        <g>
          <rect x="16" y={38 + i * 23} width="120" height="18" rx="5" class="fvs" />
          <text x="24" y={51 + i * 23} font-size="10">
            {lbl}
          </text>
        </g>
      ))}
      <path d="M150 60 H170" class="sv" stroke-width="2" />
      <rect x="170" y="10" width="144" height="150" rx="12" class="fs" />
      <T x="242" y="28" font-size="11">
        respuesta
      </T>
      {['texto generado', 'motivo de parada', 'tokens de entrada', 'tokens de salida'].map((lbl, i) => (
        <g>
          <rect x="180" y={38 + i * 23} width="124" height="18" rx="5" class={i === 0 ? 'fa' : 'fvs'} opacity={i === 0 ? 0.8 : 1} />
          <text x="188" y={51 + i * 23} font-size="10">
            {lbl}
          </text>
        </g>
      ))}
      <T x="242" y="148" class="m" font-size="9">
        el uso de tokens decide el costo
      </T>
    </svg>
  );
}

const FIGS = {
  'ai-tasks': AiTasks,
  'narrow-general': NarrowGeneral,
  'rules-vs-ml': RulesVsMl,
  nested: Nested,
  timeline: Timeline,
  perceptron: Perceptron,
  'next-token': NextToken,
  dataset: Dataset,
  split: Split,
  knn: KnnFig,
  line: LineFig,
  sigmoid: SigmoidFig,
  confusion: Confusion,
  activations: Activations,
  layers: Layers,
  backprop: Backprop,
  embeddings: Embeddings,
  attention: AttentionFig,
  transformer: TransformerFig,
  context: ContextFig,
  rag: RagFig,
  fit: FitFig,
  kfold: KFold,
  rgb: Rgb,
  conv: ConvFig,
  cnn: CnnFig,
  'vision-tasks': VisionTasks,
  diffusion: DiffusionFig,
  'api-call': ApiCallFig,
};

export const FIGURE_NAMES = Object.keys(FIGS);

export function Figure({ name }) {
  const F = FIGS[name];
  return F ? (
    <div class="figure">
      <F />
    </div>
  ) : null;
}
