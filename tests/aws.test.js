// Curso de AWS: precios y evaluador de IAM con casos calculados a mano, y cada ejercicio contra su propia lógica.
import { describe, expect, it } from 'vitest';
import { lessonsOf } from './helpers/content.js';
import { checkAnswer } from '../src/lib/checker.js';
import { simSolved } from '../src/lib/sims.js';
import { buildPolicy, conditionMet, evaluate, matches, tryRequests } from '../src/aws/iam.js';
import { bill, COST, costChecks, PRICES, SIZES } from '../src/aws/prices.js';
import { countPlan, destroyed } from '../src/aws/terraform.js';
import { PLACES } from '../src/aws/vpc.js';
import { FIGURES, PARTS } from '../src/kits/aws.js';
import { AWS_TYPES } from '../src/content/types.js';

describe('costos calculados a mano', () => {
  it.each([
    ['fargate', { vcpu: 0.25, gb: 0.5, hours: 1 }, 0.0123425], // 0,01012 + 0,0022225
    ['fargate', { vcpu: 1, gb: 2, hours: 730 }, 36.0401], // 0,04937 × 730
    ['eks', { hours: 730 }, 73],
    ['eks', { hours: 730, extended: true }, 438],
    ['nat', { hours: 730, gb: 200 }, 41.85], // 32,85 + 9
    ['alb', { hours: 730 }, 16.425],
    ['ipv4', { n: 1, hours: 730 }, 3.65],
    ['nodes', { n: 2, hours: 730 }, 60.736],
    ['micro', { n: 1, hours: 730 }, 7.592],
    ['lambda', { requests: 1e6, ms: 200, mb: 512 }, 1.86667], // 0,20 + 100.000 × 0,0000166667
    ['s3', { gb: 50 }, 1.15],
    ['ecr', { gb: 12 }, 1.2],
    ['tokens', { calls: 10000, input: 1000, output: 200 }, 8], // 3 + 5
  ])('%s %j → %f $', (name, args, want) => expect(COST[name](args)).toBeCloseTo(want, 4));

  it('EKS olvidado un mes con 2 nodos: 73 + 60,736 + 3,20 de disco', () => {
    const b = bill({ hours: 730, eks: 1, nodes: 2 });
    expect(b.total).toBeCloseTo(136.936, 3);
    expect(b.lines.map(([k]) => k)).toEqual(['eks', 'nodes']);
  });
  it('un NAT suma su IPv4 y un balanceador, dos', () => {
    expect(bill({ hours: 730, nat: 1 }).total).toBeCloseTo(32.85 + 3.65, 6);
    expect(bill({ hours: 730, alb: 1 }).total).toBeCloseTo(16.425 + 7.3, 6);
  });
  it('sin nada encendido no hay factura', () => expect(bill({ hours: 730 })).toEqual({ lines: [], total: 0 }));
  it('los tamaños de Fargate son combinaciones válidas', () => {
    const limits = { 0.25: [0.5, 2], 0.5: [1, 4], 1: [2, 8], 2: [4, 16] };
    for (const [cpu, gb] of SIZES) expect(gb >= limits[cpu][0] && gb <= limits[cpu][1], `${cpu}/${gb}`).toBe(true);
  });
});

describe('evaluador de IAM', () => {
  const allow = (Action, Resource, Condition) => ({ Effect: 'Allow', Action, Resource, ...(Condition && { Condition }) });
  const get = { action: 's3:GetObject', resource: 'arn:aws:s3:::a/b.txt' };
  it('comodines: * cruza barras, ? es uno solo, y lo demás es literal', () => {
    expect(matches('arn:aws:s3:::a/*', 'arn:aws:s3:::a/x/y')).toBe(true);
    expect(matches('arn:aws:s3:::a/*', 'arn:aws:s3:::a')).toBe(false);
    expect(matches('a?c', 'abc')).toBe(true);
    expect(matches('a?c', 'ac')).toBe(false);
    expect(matches('a.c', 'abc')).toBe(false);
  });
  it('sin ningún Allow, denegado', () => expect(evaluate({ Statement: [] }, get)).toBe('implicit'));
  it('las acciones no distinguen mayúsculas; los recursos sí', () => {
    expect(evaluate({ Statement: [allow('S3:getobject', '*')] }, get)).toBe('allow');
    expect(evaluate({ Statement: [allow('s3:GetObject', 'arn:aws:s3:::A/*')] }, get)).toBe('implicit');
  });
  it('un Deny gana, esté antes o después', () => {
    const deny = { Effect: 'Deny', Action: 's3:*', Resource: 'arn:aws:s3:::a/*' };
    expect(evaluate({ Statement: [allow('*', '*'), deny] }, get)).toBe('deny');
    expect(evaluate({ Statement: [deny, allow('*', '*')] }, get)).toBe('deny');
  });
  it('la condición tiene que cumplirse, y una clave ausente no la cumple', () => {
    const mfa = { Bool: { 'aws:MultiFactorAuthPresent': 'true' } };
    expect(conditionMet(mfa, { 'aws:MultiFactorAuthPresent': 'true' })).toBe(true);
    expect(conditionMet(mfa, { 'aws:MultiFactorAuthPresent': 'false' })).toBe(false);
    expect(conditionMet(mfa, {})).toBe(false);
    expect(() => conditionMet({ Inventado: { a: 'b' } })).toThrow();
  });
});

describe('plan de Terraform', () => {
  const rs = [{ op: '+' }, { op: '~' }, { op: '-' }, { op: '-/+' }];
  it('un reemplazo cuenta como uno creado y uno destruido', () => expect(countPlan(rs)).toEqual([2, 1, 2]));
  it('dejan de existir los destruidos y los reemplazados', () => expect(destroyed(rs)).toEqual([2, 3]));
});

const lessons = lessonsOf('es').filter((l) => l.id.startsWith('awsu'));
const steps = lessons.flatMap((l) => l.steps);
const of = (type) => steps.filter((s) => s.type === type).map((s) => [s.id, s]);
const subsets = (n) => Array.from({ length: 2 ** n }, (_, m) => Array.from({ length: n }, (_, i) => i).filter((i) => m & (1 << i)));

describe('ejercicios del curso', () => {
  it('8 unidades con todos los tipos propios', () => {
    expect(new Set(lessons.map((l) => l.id.slice(0, 5))).size).toBe(8);
    for (const t of AWS_TYPES) {
      expect(of(t).length, t).toBeGreaterThanOrEqual(3);
      expect(PARTS[t]).toBeTypeOf('function');
    }
  });

  it.each(of('policy'))('%s: la respuesta es la única que cumple todas las peticiones', (_, s) => {
    const good = [];
    for (const actions of subsets(s.actions.length))
      for (let resource = 0; resource < s.resources.length; resource++)
        for (const condition of s.conditions ? s.conditions.keys() : [undefined]) {
          const choice = { actions, resource, ...(condition !== undefined && { condition }) };
          if (tryRequests(s, choice).every((r) => r.pass)) good.push(choice);
        }
    expect(good).toEqual([s.answer]);
    expect(checkAnswer(s, { ...s.answer })).toBe(true);
    expect(checkAnswer(s, { ...s.answer, actions: s.actions.map((_, i) => i) })).toBe(false);
    expect(JSON.stringify(buildPolicy(s, s.answer))).toContain('2012-10-17');
  });

  it.each(of('vpc'))('%s: cada pieza va en su zona', (_, s) => {
    for (const item of s.items) {
      expect(PLACES[item.res], item.res).toContain(item.zone);
      expect(s.zones, 'la zona está en el diagrama').toContain(item.zone);
    }
    const at = s.items.map((item) => item.zone);
    expect(checkAnswer(s, { at })).toBe(true);
    expect(checkAnswer(s, { at: at.map(() => s.zones[0]) })).toBe(false);
  });

  it.each(of('tfplan'))('%s: la respuesta sale del plan', (_, s) => {
    const want = s.ask === 'count' ? countPlan(s.resources) : destroyed(s.resources);
    expect(s.answer).toEqual(want);
    expect(checkAnswer(s, s.ask === 'count' ? { counts: want } : { picks: [...want].reverse() })).toBe(true);
    expect(checkAnswer(s, s.ask === 'count' ? { counts: [0, 0, 0] } : { picks: [want[0]] })).toBe(false);
  });

  it.each(of('cost'))('%s: el resultado sale de la tabla de precios', (_, s) => {
    expect(Math.abs(COST[s.formula](s.args) - s.answer)).toBeLessThanOrEqual(0.00501);
    expect(checkAnswer(s, { values: [s.answer] })).toBe(true);
    expect(checkAnswer(s, { values: [s.answer * 1.2] })).toBe(false);
  });

  it.each(steps.filter((s) => s.sim === 'awscost').map((s) => [s.id, s]))('%s: se puede resolver y no empieza resuelto', (_, s) => {
    expect(simSolved(s, s.initial)).toBe(false);
    expect(Object.keys(s.initial).sort()).toEqual(Object.keys(s.range).sort());
    const grid = Object.entries(s.range).reduce(
      (acc, [k, [lo, hi, inc = 1]]) => acc.flatMap((o) => Array.from({ length: Math.round((hi - lo) / inc) + 1 }, (_, i) => ({ ...o, [k]: lo + i * inc }))),
      [{}],
    );
    const ok = grid.filter((state) => simSolved(s, state));
    expect(ok.length).toBeGreaterThan(0);
    expect(ok.length, 'el objetivo tiene que obligar a decidir').toBeLessThan(grid.length / 4);
    expect(costChecks(s, ok[0]).every((c) => c.pass)).toBe(true);
  });

  it('todas las figuras existen y ninguna sobra', () => {
    const used = new Set(steps.map((s) => s.figure).filter(Boolean));
    expect([...used].sort()).toEqual(Object.keys(FIGURES).sort());
  });

  it('los precios que citan los textos coinciden con la tabla', () => {
    const text = steps.map((s) => JSON.stringify(s)).join(' ');
    const es = (n) => `${String(n).replace('.', ',')} $`;
    for (const k of ['fargateVcpu', 'fargateGb', 'nat', 'ipv4', 'alb', 't3medium', 's3']) expect(text, k).toContain(es(PRICES[k]));
  });
});
