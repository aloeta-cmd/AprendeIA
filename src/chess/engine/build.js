// Motor que se sirve desde public/motor/. Versión y huellas fijadas: una prueba comprueba que los archivos no cambian.
export const ENGINE = {
  name: 'Stockfish 19',
  version: '19.0.2',
  source: 'https://github.com/nmrugg/stockfish.js/tree/v19.0.2',
  upstream: 'https://github.com/official-stockfish/Stockfish',
  js: { path: 'motor/19.0.2/stockfish-19-lite-single.js', integrity: 'sha256-Lsuod1DcTb1HCFwZdWEJgPDO26h+urLkepH0O6XDQEw=' },
  wasm: { path: 'motor/19.0.2/stockfish-19-lite-single.wasm', integrity: 'sha256-7k8RW9stMsrflsraEEoFtewlfXrW9XWCGQtJvHHwlt4=' },
  megabytes: 1.9,
};
