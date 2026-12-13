// Texto enriquecido mínimo y seguro: párrafos (\n\n), saltos (\n), **negrita** y *cursiva*.
function inline(text) {
  const out = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(m[1] !== undefined ? <strong>{m[1]}</strong> : <em>{m[2]}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Rich({ text }) {
  return (
    <>
      {String(text)
        .split(/\n\n+/)
        .map((para) => (
          <p>
            {para.split('\n').map((line, i) => (
              <>
                {i > 0 && <br />}
                {inline(line)}
              </>
            ))}
          </p>
        ))}
    </>
  );
}

export const plain = (text) => String(text).replace(/\*\*?(.+?)\*\*?/g, '$1');
