// Despacha cada tipo de paso a su componente.
import { MultipleChoice, TrueFalse } from './Choice.jsx';
import { Order } from './Order.jsx';
import { Fill } from './Fill.jsx';
import { Match } from './Match.jsx';
import { Classify } from './Classify.jsx';
import { NeuronSim } from '../sims/Neuron.jsx';
import { BoundarySim } from '../sims/Boundary.jsx';
import { TemperatureSim } from '../sims/Temperature.jsx';
import { RegressionSim } from '../sims/Regression.jsx';
import { KnnSim } from '../sims/Knn.jsx';
import { NetworkSim } from '../sims/Network.jsx';
import { GradientSim } from '../sims/Gradient.jsx';
import { TokenizerSim } from '../sims/Tokenizer.jsx';
import { AttentionSim } from '../sims/Attention.jsx';
import { TopPSim } from '../sims/TopP.jsx';
import { Spot } from './Spot.jsx';
import { OverfitSim } from '../sims/Overfit.jsx';
import { CurvesSim } from '../sims/Curves.jsx';
import { PixelsSim } from '../sims/Pixels.jsx';
import { ConvolutionSim } from '../sims/Convolution.jsx';
import { DiffusionSim } from '../sims/Diffusion.jsx';
import { FairnessSim } from '../sims/Fairness.jsx';
import { ApiCostSim } from '../sims/ApiCost.jsx';

export const KIND_LABEL = {
  mc: 'Elige la respuesta',
  tf: 'Verdadero o falso',
  order: 'Ordena',
  match: 'Empareja',
  fill: 'Completa',
  classify: 'Clasifica',
  sim: 'Laboratorio',
  spot: 'Detecta la alucinación',
};

const SIMS = { neuron: NeuronSim, boundary: BoundarySim, temperature: TemperatureSim, regression: RegressionSim, knn: KnnSim, network: NetworkSim, gradient: GradientSim, tokenizer: TokenizerSim, attention: AttentionSim, topp: TopPSim, overfit: OverfitSim, curves: CurvesSim, pixels: PixelsSim, convolution: ConvolutionSim, diffusion: DiffusionSim, fairness: FairnessSim, apicost: ApiCostSim };

/** ¿La respuesta está completa como para poder comprobarla? */
export function isComplete(ex, v) {
  switch (ex.type) {
    case 'mc':
      return typeof v === 'number';
    case 'tf':
      return typeof v === 'boolean';
    case 'order':
      return Array.isArray(v) && v.length === ex.items.length;
    case 'match':
      return Array.isArray(v) && v.every((x) => x !== null);
    case 'fill':
      return !!v;
    case 'classify':
      return Array.isArray(v) && v.length === ex.items.length && v.every((x) => x !== null);
    case 'sim':
      return true;
    case 'spot':
      return Array.isArray(v) && v.length > 0;
    default:
      return false;
  }
}

export function Exercise(props) {
  const { ex } = props;
  switch (ex.type) {
    case 'mc':
      return <MultipleChoice {...props} />;
    case 'tf':
      return <TrueFalse {...props} />;
    case 'order':
      return <Order {...props} />;
    case 'fill':
      return <Fill {...props} />;
    case 'match':
      return <Match {...props} />;
    case 'classify':
      return <Classify {...props} />;
    case 'spot':
      return <Spot {...props} />;
    case 'sim': {
      const Sim = SIMS[ex.sim];
      return Sim ? <Sim {...props} /> : <p>Simulación no disponible.</p>;
    }
    default:
      return null;
  }
}
