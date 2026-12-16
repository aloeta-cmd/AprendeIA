// Fragmento de código o de salida de un comando, con un coloreado mínimo.
const TOKENS = /(#.*$|\/\/.*$)|("(?:[^"\\]|\\.)*")|(\b(?:FROM|WORKDIR|COPY|RUN|CMD|EXPOSE|USER|resource|provider|variable|output|true|false|null)\b)/gm;

function paint(line) {
  const out = [];
  let last = 0;
  for (const m of line.matchAll(TOKENS)) {
    if (m.index > last) out.push(line.slice(last, m.index));
    out.push(<span class={m[1] ? 'c' : m[2] ? 's' : 'k'}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  out.push(line.slice(last));
  return out;
}

/** `code`: { title, text } */
export function Code({ code, children }) {
  return (
    <figure class="aw-code">
      {code.title && <figcaption>{code.title}</figcaption>}
      <pre>
        <code>
          {code.text.split('\n').map((line) => (
            <span class="ln">{paint(line)}</span>
          ))}
        </code>
      </pre>
      {children}
    </figure>
  );
}
