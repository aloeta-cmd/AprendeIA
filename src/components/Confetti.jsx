// Lluvia de copos y chispas para celebrar, con el color del curso y los de la aurora (se desactiva con
// prefers-reduced-motion vía CSS).
const COLORS = ['var(--acc)', 'var(--fish)', '#ffffff', 'var(--done)', '#ff8fb1', '#8b7bff'];

export function Confetti({ count = 60 }) {
  const bits = Array.from({ length: count }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.6,
    dur: 1.4 + Math.random() * 1.2,
    color: COLORS[i % COLORS.length],
    rot: Math.random() * 360,
  }));
  return (
    <div class="confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <i
          class={i % 3 ? '' : 'flake'}
          style={{ left: `${b.left}%`, background: b.color, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, transform: `rotate(${b.rot}deg)` }}
        />
      ))}
    </div>
  );
}
