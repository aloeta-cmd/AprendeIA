// Curso de IA: figuras y simulaciones.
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
import { OverfitSim } from '../sims/Overfit.jsx';
import { CurvesSim } from '../sims/Curves.jsx';
import { PixelsSim } from '../sims/Pixels.jsx';
import { ConvolutionSim } from '../sims/Convolution.jsx';
import { DiffusionSim } from '../sims/Diffusion.jsx';
import { FairnessSim } from '../sims/Fairness.jsx';
import { ApiCostSim } from '../sims/ApiCost.jsx';
import './ia.css';

export { FIGURES } from './ia-figures.jsx';
export const SIMS = {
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
};
