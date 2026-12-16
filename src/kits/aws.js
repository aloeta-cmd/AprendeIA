// Curso de AWS: diagramas, ejercicios interactivos, código y calculadora de costos.
import { CostSim, Cost, Policy, TfPlan, Vpc } from '../aws/Exercises.jsx';
import { Code } from '../aws/Code.jsx';
import '../aws/aws.css';

export { FIGURES } from '../aws/figures.jsx';
export const SIMS = { awscost: CostSim };
export const PARTS = { policy: Policy, vpc: Vpc, tfplan: TfPlan, cost: Cost, code: Code };
