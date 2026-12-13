// Ilustraciones/diagramas de las explicaciones. SVG en línea que respeta tema claro/oscuro.
const T = (props) => <text text-anchor="middle" font-size="12" {...props} />;

function AiTasks() {
  const items = [
    ['Ver', 'reconocer imágenes'],
    ['Entender', 'lenguaje y voz'],
    ['Predecir', 'a partir de datos'],
    ['Decidir', 'y planificar'],
  ];
  return (
    <svg viewBox="0 0 320 150" role="img" aria-label="Cuatro capacidades de la IA: ver, entender, predecir y decidir">
      <circle cx="160" cy="75" r="26" class="fv" />
      <T x="160" y="80" class="w" font-size="14">IA</T>
      {items.map(([a, b], i) => {
        const x = i % 2 ? 250 : 70;
        const y = i < 2 ? 38 : 112;
        return (
          <g>
            <line x1="160" y1="75" x2={x} y2={y} class="sv" stroke-width="2" stroke-dasharray="4 4" />
            <rect x={x - 62} y={y - 22} width="124" height="44" rx="12" class="fvs" />
            <T x={x} y={y - 3}>{a}</T>
            <T x={x} y={y + 13} class="m" font-size="10">{b}</T>
          </g>
        );
      })}
    </svg>
  );
}

function NarrowGeneral() {
  return (
    <svg viewBox="0 0 320 140" role="img" aria-label="La IA estrecha domina una tarea; la IA general abarcaría todas">
      <rect x="10" y="20" width="140" height="100" rx="14" class="fs" />
      <T x="80" y="40">IA estrecha</T>
      <rect x="60" y="56" width="40" height="40" rx="8" class="fa" />
      <T x="80" y="81" class="d">♞</T>
      <T x="80" y="112" class="m" font-size="10">una tarea, muy bien</T>
      <rect x="170" y="20" width="140" height="100" rx="14" class="fs" />
      <T x="240" y="40">IA general</T>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect x={188 + (i % 3) * 36} y={52 + Math.floor(i / 3) * 26} width="30" height="20" rx="6" class="fvs" />
      ))}
      <T x="240" y="112" class="m" font-size="10">cualquier tarea (hipotética)</T>
    </svg>
  );
}

function RulesVsMl() {
  const box = (x, y, label, cls = 'fvs', w = 78) => (
    <g>
      <rect x={x} y={y} width={w} height="30" rx="8" class={cls} />
      <T x={x + w / 2} y={y + 19} font-size="11">{label}</T>
    </g>
  );
  return (
    <svg viewBox="0 0 320 190" role="img" aria-label="Programación clásica: reglas y datos dan respuestas. Aprendizaje automático: datos y respuestas dan reglas.">
      <T x="160" y="16" class="m" font-size="11">Programación clásica</T>
      {box(10, 26, 'Reglas')}
      {box(10, 62, 'Datos')}
      <rect x="120" y="38" width="80" height="42" rx="10" class="fs" />
      <T x="160" y="63" font-size="11">Programa</T>
      {box(222, 44, 'Respuestas', 'fas', 94)}
      <path d="M90 41 L118 52 M90 77 L118 66 M202 59 L220 59" class="si" stroke-width="2" />
      <T x="160" y="112" class="m" font-size="11">Aprendizaje automático</T>
      {box(10, 122, 'Datos')}
      {box(10, 158, 'Respuestas')}
      <rect x="120" y="134" width="80" height="42" rx="10" class="fs" />
      <T x="160" y="159" font-size="11">Algoritmo</T>
      {box(222, 140, 'Reglas (modelo)', 'fas', 94)}
      <path d="M90 137 L118 148 M90 173 L118 162 M202 155 L220 155" class="si" stroke-width="2" />
    </svg>
  );
}

function Nested() {
  return (
    <svg viewBox="0 0 320 200" role="img" aria-label="Círculos anidados: la IA contiene al aprendizaje automático, que contiene al aprendizaje profundo">
      <ellipse cx="160" cy="100" rx="150" ry="92" class="fvs" />
      <ellipse cx="175" cy="115" rx="105" ry="66" class="fs" />
      <ellipse cx="190" cy="130" rx="60" ry="38" class="fv" />
      <T x="88" y="44">Inteligencia artificial</T>
      <T x="150" y="76">Aprendizaje automático</T>
      <T x="190" y="128" class="w" font-size="11">Aprendizaje</T>
      <T x="190" y="143" class="w" font-size="11">profundo</T>
    </svg>
  );
}

function Timeline() {
  const ev = [
    [1950, 'Turing'],
    [1956, 'Dartmouth'],
    [1958, 'Perceptrón'],
    [1997, 'Deep Blue'],
    [2012, 'AlexNet'],
    [2017, 'Transformer'],
  ];
  const x = (y) => 20 + ((y - 1950) / (2017 - 1950)) * 280;
  return (
    <svg viewBox="0 0 320 130" role="img" aria-label="Línea de tiempo: 1950 Turing, 1956 Dartmouth, 1958 perceptrón, 1997 Deep Blue, 2012 AlexNet, 2017 Transformer">
      <rect x={x(1974)} y="52" width={x(1980) - x(1974)} height="14" rx="4" class="fs" />
      <rect x={x(1987)} y="52" width={x(1993) - x(1987)} height="14" rx="4" class="fs" />
      <T x={(x(1974) + x(1993)) / 2} y="90" class="m" font-size="10">inviernos de la IA</T>
      <line x1="14" y1="59" x2="306" y2="59" class="sv" stroke-width="3" />
      {ev.map(([y, n], i) => (
        <g>
          <circle cx={x(y)} cy="59" r="6" class={i > 2 ? 'fa' : 'fv'} />
          <T x={x(y) + (i === 1 ? 4 : 0)} y={i % 2 ? 116 : 30} font-size="10">{n}</T>
          <T x={x(y) + (i === 1 ? 4 : 0)} y={i % 2 ? 104 : 42} class="m" font-size="9">{y}</T>
        </g>
      ))}
    </svg>
  );
}

function Perceptron() {
  return (
    <svg viewBox="0 0 320 150" role="img" aria-label="Perceptrón: entradas multiplicadas por pesos, sumadas con el sesgo, y una función escalón produce la salida">
      {[40, 110].map((y, i) => (
        <g>
          <circle cx="30" cy={y} r="16" class="fvs" />
          <T x="30" y={y + 4}>x{i ? '₂' : '₁'}</T>
          <line x1="46" y1={y} x2="146" y2="75" class="sv" stroke-width={i ? 4 : 2} />
          <T x="96" y={i ? 108 : 50} class="m" font-size="11">w{i ? '₂' : '₁'}</T>
        </g>
      ))}
      <circle cx="170" cy="75" r="26" class="fv" />
      <T x="170" y="81" class="w" font-size="18">Σ</T>
      <T x="170" y="124" class="m" font-size="10">+ sesgo b</T>
      <line x1="196" y1="75" x2="226" y2="75" class="sv" stroke-width="2" />
      <rect x="226" y="55" width="40" height="40" rx="8" class="fs" />
      <path d="M232 85 L246 85 L246 65 L260 65" class="sa" stroke-width="2.5" />
      <line x1="266" y1="75" x2="290" y2="75" class="sa" stroke-width="2.5" />
      <circle cx="300" cy="75" r="10" class="fa" />
      <T x="300" y="104" class="m" font-size="10">0 / 1</T>
    </svg>
  );
}

function NextToken() {
  const opts = [
    ['soleado', 0.62],
    ['nublado', 0.25],
    ['frío', 0.1],
  ];
  return (
    <svg viewBox="0 0 320 140" role="img" aria-label="El modelo lee 'Hoy hace un día' y asigna probabilidades al siguiente token: soleado 62 %, nublado 25 %, frío 10 %">
      <rect x="8" y="14" width="140" height="34" rx="10" class="fs" />
      <T x="78" y="36">Hoy hace un día…</T>
      <path d="M78 50 L78 70" class="si" stroke-width="2" />
      <rect x="40" y="70" width="76" height="30" rx="10" class="fv" />
      <T x="78" y="90" class="w" font-size="11">Modelo</T>
      {opts.map(([w, p], i) => (
        <g>
          <path d={`M118 85 L170 ${30 + i * 38}`} class="si" stroke-width="1.5" />
          <rect x="174" y={16 + i * 38} width={130 * p + 10} height="26" rx="6" class={i ? 'fvs' : 'fa'} />
          <text x="180" y={34 + i * 38} font-size="11" class={i ? '' : 'd'}>
            {w} {Math.round(p * 100)} %
          </text>
        </g>
      ))}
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
};

export function Figure({ name }) {
  const F = FIGS[name];
  return F ? (
    <div class="figure">
      <F />
    </div>
  ) : null;
}
