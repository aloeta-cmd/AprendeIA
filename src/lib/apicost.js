// Costo de usar un modelo por API: tokens de entrada y salida por llamada.

/** Tokens de entrada de una llamada: instrucciones + pregunta + fragmentos de contexto (RAG). */
export function inputTokens(sc, chunks) {
  return sc.systemTokens + sc.questionTokens + chunks * sc.chunkTokens;
}

/** Costo de una llamada (precios por millón de tokens). */
export function callCost(model, inTok, outTok) {
  return (model.priceIn * inTok + model.priceOut * outTok) / 1e6;
}

/** Costo mensual (30 días) de un escenario y una configuración. */
export function monthlyCost(sc, st) {
  const model = sc.models.find((m) => m.id === st.model);
  return callCost(model, inputTokens(sc, st.chunks), st.outTokens) * sc.callsPerDay * 30;
}

/** Comprueba cada requisito del escenario por separado. */
export function apiChecks(sc, st) {
  const model = sc.models.find((m) => m.id === st.model);
  return {
    quality: !!model && model.quality >= sc.minQuality,
    context: st.chunks >= sc.minChunks,
    answer: st.outTokens >= sc.minOut,
    budget: !!model && monthlyCost(sc, st) <= sc.budget,
  };
}
