// Acerca de: versión, licencia del proyecto, código fuente y avisos de terceros. Textos aquí: se descarga al abrirla.
import { ENGINE } from '../chess/engine/build.js';
import { BRAND, lang } from '../i18n/index.js';
import './about.css';

const V = __APP_VERSION__;
const REPO = 'https://github.com/aloeta-cmd/AprendeIA';
const GPL = 'https://www.gnu.org/licenses/gpl-3.0.html';

const TEXT = {
  es: {
    h: 'Acerca de y licencias',
    free: `${BRAND.name} es software libre, con licencia GNU GPL versión 3 o posterior. Puedes usarlo, estudiarlo, modificarlo y compartirlo con esa misma licencia. Se ofrece sin ninguna garantía.`,
    source: 'Código fuente de esta versión',
    repo: 'Repositorio del proyecto',
    gpl: 'Texto de la licencia GPL',
    engine: 'Motor de ajedrez: Stockfish',
    engineBody: `El análisis y las partidas usan ${ENGINE.name}, en su adaptación a WebAssembly Stockfish.js ${ENGINE.version} (variante «lite» de un hilo), sin modificar. Stockfish es obra de T. Romstad, M. Costalba, J. Kiiski, G. Linscott y colaboradores; la adaptación es de Nathan Rugg y Chess.com. Se distribuye con licencia GNU GPL versión 3 y sin ninguna garantía.`,
    engineSource: `Código fuente de Stockfish.js ${ENGINE.version}`,
    upstream: 'Código fuente de Stockfish',
    copying: 'Licencia que acompaña al motor',
    others: 'También usamos',
    list: [
      'chess.js, de Jeff Hlywa: reglas del ajedrez (BSD-2-Clause)',
      'Puzzles de la base abierta de Lichess (CC0)',
      'Preact (MIT)',
      'Tipografías Grandstander y Lilita One (SIL OFL 1.1)',
    ],
    all: 'Todos los avisos y licencias',
  },
  en: {
    h: 'About and licences',
    free: `${BRAND.name} is free software under the GNU GPL, version 3 or later. You may use, study, modify and share it under the same licence. It comes with no warranty.`,
    source: 'Source code of this version',
    repo: 'Project repository',
    gpl: 'Text of the GPL licence',
    engine: 'Chess engine: Stockfish',
    engineBody: `Analysis and games use ${ENGINE.name}, through its WebAssembly port Stockfish.js ${ENGINE.version} (single-threaded “lite” build), unmodified. Stockfish is by T. Romstad, M. Costalba, J. Kiiski, G. Linscott and contributors; the port is by Nathan Rugg and Chess.com. It is distributed under the GNU GPL version 3, with no warranty.`,
    engineSource: `Stockfish.js ${ENGINE.version} source code`,
    upstream: 'Stockfish source code',
    copying: 'Licence shipped with the engine',
    others: 'We also use',
    list: [
      'chess.js by Jeff Hlywa: chess rules (BSD-2-Clause)',
      'Puzzles from the open Lichess database (CC0)',
      'Preact (MIT)',
      'Grandstander and Lilita One typefaces (SIL OFL 1.1)',
    ],
    all: 'All notices and licences',
  },
};

const Out = ({ href, children }) => (
  <li>
    <a href={href} target="_blank" rel="noopener">
      {children}
    </a>
  </li>
);

export function About() {
  const x = TEXT[lang] ?? TEXT.es;
  const base = import.meta.env.BASE_URL;
  return (
    <div class="stack about">
      <h1 class="screen-title">{x.h}</h1>
      <section class="card">
        <h2>
          {BRAND.name} <span class="muted">{V.version}</span>
        </h2>
        <p>{x.free}</p>
        <ul>
          <Out href={V.commit === 'dev' ? REPO : `${REPO}/tree/${V.commit}`}>{x.source}</Out>
          <Out href={REPO}>{x.repo}</Out>
          <Out href={GPL}>{x.gpl}</Out>
        </ul>
      </section>
      <section class="card">
        <h2>{x.engine}</h2>
        <p>{x.engineBody}</p>
        <ul>
          <Out href={ENGINE.source}>{x.engineSource}</Out>
          <Out href={ENGINE.upstream}>{x.upstream}</Out>
          <Out href={`${base}motor/${ENGINE.version}/COPYING.txt`}>{x.copying}</Out>
        </ul>
      </section>
      <section class="card">
        <h2>{x.others}</h2>
        <ul>
          {x.list.map((l) => (
            <li>{l}</li>
          ))}
          <Out href={`${base}licencias.txt`}>{x.all}</Out>
        </ul>
      </section>
    </div>
  );
}
