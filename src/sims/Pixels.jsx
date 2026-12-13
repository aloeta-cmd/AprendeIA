// Mini simulación: una imagen es una cuadrícula de números. Pinta píxeles para dibujar la figura pedida.
export function PixelsSim({ ex, value, onChange, locked }) {
  const h = ex.target.length;
  const w = ex.target[0].length;
  const grid = value?.grid ?? Array.from({ length: h }, () => Array(w).fill(0));
  const toggle = (y, x) => {
    const g = grid.map((r) => [...r]);
    g[y][x] = g[y][x] ? 0 : 1;
    onChange({ grid: g });
  };
  return (
    <div class="sim">
      <div class="pix-wrap">
        <div class="pix" style={{ gridTemplateColumns: `repeat(${w}, 1fr)` }} role="group" aria-label="Lienzo de píxeles">
          {grid.map((row, y) =>
            row.map((v, x) => (
              <button
                type="button"
                class={`px ${v ? 'on' : ''}`}
                aria-pressed={!!v}
                aria-label={`Fila ${y + 1}, columna ${x + 1}: ${v}`}
                disabled={locked}
                onClick={() => toggle(y, x)}
              />
            )),
          )}
        </div>
        <div class="pix nums" style={{ gridTemplateColumns: `repeat(${w}, 1fr)` }} aria-hidden="true">
          {grid.map((row) => row.map((v) => <span>{v}</span>))}
        </div>
      </div>
      <p class="hint">Izquierda: lo que ves. Derecha: lo que «ve» la computadora (0 = negro, 1 = blanco).</p>
    </div>
  );
}
