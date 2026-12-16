// Precios de AWS usados en el curso y sus cuentas. Fuente y fecha: docs/fuentes-aws.md.
// Dólares, región us-east-2 (Ohio), bajo demanda y sin impuestos. Al actualizarlos, cambia también PRICE_DATE.
export const PRICE_DATE = '2026-12-15';
export const REGION = 'us-east-2';
/** Horas de un mes, como las cuenta la calculadora de AWS (365 × 24 ÷ 12). */
export const MONTH = 730;

export const PRICES = {
  fargateVcpu: 0.04048, // por vCPU y hora (Linux/x86)
  fargateGb: 0.004445, // por GB de memoria y hora (Linux/x86)
  eks: 0.1, // por clúster y hora, versión con soporte estándar
  eksExtended: 0.6, // por clúster y hora, versión con soporte extendido
  nat: 0.045, // por NAT gateway y hora
  natGb: 0.045, // por GB procesado
  alb: 0.0225, // por balanceador y hora, sin LCU
  ipv4: 0.005, // por dirección IPv4 pública y hora
  t3medium: 0.0416, // por instancia y hora (Linux)
  t3micro: 0.0104,
  gp3: 0.08, // por GB y mes
  s3: 0.023, // por GB y mes (Standard, primeros 50 TB)
  ecr: 0.1, // por GB y mes
  lambdaRequest: 0.2 / 1e6, // por petición
  lambdaGbSecond: 0.0000166667, // por GB-segundo (x86)
  novaIn: 0.3 / 1e6, // Nova 2 Lite, perfil global: por token de entrada
  novaOut: 2.5 / 1e6, // … y de salida
};
const P = PRICES;

/** Disco que se supone a cada nodo de EKS. */
export const NODE_DISK_GB = 20;

/** Cuentas de los ejercicios «Calcula el costo». Cada una recibe los `args` del ejercicio. */
export const COST = {
  fargate: ({ vcpu, gb, tasks = 1, hours }) => tasks * hours * (vcpu * P.fargateVcpu + gb * P.fargateGb),
  eks: ({ clusters = 1, hours, extended }) => clusters * hours * (extended ? P.eksExtended : P.eks),
  nat: ({ gateways = 1, hours, gb = 0 }) => gateways * hours * P.nat + gb * P.natGb,
  ipv4: ({ n, hours }) => n * hours * P.ipv4,
  alb: ({ hours }) => hours * P.alb,
  nodes: ({ n, hours }) => n * hours * P.t3medium,
  micro: ({ n, hours }) => n * hours * P.t3micro,
  lambda: ({ requests, ms, mb }) => requests * P.lambdaRequest + requests * (ms / 1000) * (mb / 1024) * P.lambdaGbSecond,
  s3: ({ gb }) => gb * P.s3,
  ecr: ({ gb }) => gb * P.ecr,
  tokens: ({ calls, input, output }) => calls * (input * P.novaIn + output * P.novaOut),
};

/** Tamaños de tarea de Fargate de la calculadora: [vCPU, GB]. */
export const SIZES = [
  [0.25, 0.5],
  [0.5, 1],
  [1, 2],
  [2, 4],
];

/**
 * Factura del mes, línea a línea, de lo que esté encendido `hours` horas.
 * @param s { hours, tasks, size, eks, nodes, nat, alb } (lo que falte cuenta como 0)
 */
export function bill(s) {
  const { hours, tasks = 0, size = 0, eks = 0, nodes = 0, nat = 0, alb = 0 } = s;
  const [vcpu, gb] = SIZES[size];
  const ips = nat + alb * 2; // cada NAT lleva una IPv4 pública; un ALB público, al menos una por zona (mínimo dos)
  const lines = [
    ['fargate', COST.fargate({ vcpu, gb, tasks, hours })],
    ['eks', COST.eks({ clusters: eks, hours })],
    ['nodes', COST.nodes({ n: nodes, hours }) + (nodes * NODE_DISK_GB * P.gp3 * hours) / MONTH],
    ['nat', COST.nat({ gateways: nat, hours })],
    ['alb', alb * COST.alb({ hours })],
    ['ipv4', COST.ipv4({ n: ips, hours })],
  ].filter(([, usd]) => usd > 0);
  return { lines, total: lines.reduce((a, [, usd]) => a + usd, 0) };
}

/** Condiciones del enunciado: gasto máximo y mínimos de lo que tiene que seguir en marcha. */
export function costChecks(ex, state) {
  const s = { ...ex.fixed, ...state };
  return [
    { key: 'max', value: ex.goal.max, pass: bill(s).total <= ex.goal.max + 1e-9 },
    ...Object.entries(ex.goal.min ?? {}).map(([key, value]) => ({ key, value, pass: s[key] >= value })),
  ];
}
export const costSolved = (ex, state) => costChecks(ex, state).every((c) => c.pass);
