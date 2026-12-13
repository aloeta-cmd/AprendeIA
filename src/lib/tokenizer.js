// Tokenizador didáctico de subpalabras (coincidencia voraz más larga sobre un vocabulario pequeño).
// No es el de ningún modelo real, pero se comporta igual en lo esencial: palabras comunes = 1 token,
// palabras raras = varios trozos, y lo desconocido cae a caracteres sueltos.

const WORDS = `el la los las un una de del y o que en a al por para con sin se no es son
está están era fue ser hay como más muy pero si su sus mi tu yo me te lo le nos
casa perro gato agua sol día noche hoy mañana tiempo hola gracias bien mal grande
pequeño nuevo vida mundo año años persona gente modelo modelos datos texto palabra
palabras red redes inteligencia artificial aprender aprendizaje máquina idioma
pregunta respuesta ejemplo hacer tiene puede quiero cielo azul rojo verde tren
ciudad país libro escuela trabajo comer beber leer escribir cómo qué cuándo dónde
estás estoy días aprende todo toda cada otro otra también siempre nunca`.split(/\s+/);

// Trozos frecuentes (prefijos, raíces y sufijos del español).
const PIECES = `des re in im ex pre sub trans super anti contra inter auto bio geo tele micro
mente ción ciones sión dad dades miento mientos able ible ando iendo ado ada ados adas ido ida
idos idas ar er ir aba aban ía ían ará arán ero era eros eras ista istas ismo oso osa osos osas
ito ita itos itas ísimo ísima izar ización ificar
tok en iza dor dora ores red neu ron al es os as an ión
inter net com put ado ra pro gra ma ción gato perro casa tren nación
la lo li le ma mo mi me na no ni ne ta to ti te ca co ci ce sa so si se ra ro ri re
pa po pi pe da do di de va vo vi ve fa fo fi fe ga go gi ge ba bo bi be cu tu su mu lu nu ru
is ic ac ul um on or ol ec ed ent ant ient`.split(/\s+/);

const WORD_SET = new Set(WORDS);
const PIECE_LIST = [...new Set([...PIECES, ...WORDS])].sort((a, b) => b.length - a.length);

/**
 * Divide un texto en tokens. Cada token: { text, space } (space = lleva un espacio delante).
 * @param {string} text
 */
export function tokenize(text) {
  const out = [];
  const re = /(\s*)([\p{L}\p{N}]+|[^\s\p{L}\p{N}])/gu;
  let m;
  while ((m = re.exec(text))) {
    const space = m[1].length > 0;
    const word = m[2];
    const lower = word.toLowerCase();
    if (!/[\p{L}\p{N}]/u.test(word) || WORD_SET.has(lower) || /^\p{N}{1,3}$/u.test(word)) {
      out.push({ text: word, space });
      continue;
    }
    // Números largos: trozos de hasta 3 cifras (como muchos tokenizadores reales).
    if (/^\p{N}+$/u.test(word)) {
      for (let i = 0; i < word.length; i += 3) out.push({ text: word.slice(i, i + 3), space: space && i === 0 });
      continue;
    }
    let i = 0;
    let first = true;
    while (i < word.length) {
      const rest = lower.slice(i);
      const piece = PIECE_LIST.find((p) => rest.startsWith(p));
      const len = piece ? piece.length : 1;
      out.push({ text: word.slice(i, i + len), space: space && first });
      i += len;
      first = false;
    }
  }
  return out;
}

/** Identificador estable (ilustrativo) de un token. */
export function tokenId(tok) {
  const s = (tok.space ? ' ' : '') + tok.text.toLowerCase();
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h % 50000;
}

export const wordCount = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0);
