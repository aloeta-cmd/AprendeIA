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
import { t } from '../i18n/index.js';
import { CHESS_TYPES, GRADED_TYPES, TRADING_TYPES } from '../content/types.js';
import { Chess } from '../chess/lazy.jsx';
import { Trading } from '../trading/lazy.jsx';
import { TopPSim } from '../sims/TopP.jsx';
import { Spot } from './Spot.jsx';
import { OverfitSim } from '../sims/Overfit.jsx';
import { CurvesSim } from '../sims/Curves.jsx';
import { PixelsSim } from '../sims/Pixels.jsx';
import { ConvolutionSim } from '../sims/Convolution.jsx';
import { DiffusionSim } from '../sims/Diffusion.jsx';
import { FairnessSim } from '../sims/Fairness.jsx';
import { ApiCostSim } from '../sims/ApiCost.jsx';
import { CompoundSim } from '../sims/Compound.jsx';
import { BaseRateSim } from '../sims/BaseRate.jsx';

/** Etiqueta de cada tipo de ejercicio en el idioma activo. */
export const KIND_LABEL = () => Object.fromEntries(GRADED_TYPES.map((k) => [k, t(`kind.${k}`)]));

const SIMS = {
  neuron: NeuronSim,
  boundary: BoundarySim,
  temperature: TemperatureSim,
  regression: RegressionSim,
  knn: KnnSim,
  network: NetworkSim,
  gradient: GradientSim,
  tokenizer: TokenizerSim,
  attention: AttentionSim,
  topp: TopPSim,
  overfit: OverfitSim,
  curves: CurvesSim,
  pixels: PixelsSim,
  convolution: ConvolutionSim,
  diffusion: DiffusionSim,
  fairness: FairnessSim,
  apicost: ApiCostSim,
  compound: CompoundSim,
  baserate: BaseRateSim,
  losses: Trading,
  leverage: Trading,
  smooth: Trading,
};
/** Simulaciones registradas (deben coincidir con el esquema de contenido). */
export const SIM_NAMES = Object.keys(SIMS);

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
    case 'plan':
      return typeof v === 'number';
    case 'dests':
      return !!v?.squares.length;
    case 'status':
    case 'candle':
    case 'level':
      return !!v;
    case 'material':
      return !!v && (v.side === '=' || v.by > 0);
    case 'calc':
      return !!v?.values.length;
    default:
      return false;
  }
}

export function Exercise(props) {
  const { ex } = props;
  if (CHESS_TYPES.includes(ex.type)) return <Chess {...props} />;
  if (TRADING_TYPES.includes(ex.type)) return <Trading {...props} />;
  if (ex.chart && ex.type !== 'sim')
    return (
      <>
        <Trading part="Figure" chart={ex.chart} />
        <Exercise {...props} ex={{ ...ex, chart: undefined }} />
      </>
    );
  // Preguntas normales con un tablero que mirar.
  if (ex.board)
    return (
      <>
        <Chess part="Diagram" {...ex.board} />
        <Exercise {...props} ex={{ ...ex, board: undefined }} />
      </>
    );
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
      return Sim ? <Sim {...props} /> : <p>{t('ex.noSim')}</p>;
    }
    default:
      return null;
  }
}
