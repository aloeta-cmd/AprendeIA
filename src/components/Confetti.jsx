// Lluvia de chispas para celebrar (se desactiva con prefers-reduced-motion vía CSS).
const COLORS = ['#7c5cff', '#a993ff', '#ffb547', '#ff8fb1', '#5fd8c4'];

export function Confetti({ count = 60 }) {
  const bits = Array.from({ length: count }, (_, i) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.6,
    dur: 1.8 + Math.random() * 1.6,
    color: COLORS[i % COLORS.length],
    rot: Math.random() * 360,
  }));
  return (
    <div class="confetti" aria-hidden="true">
      {bits.map((b) => (
        <i
          style={{ left: `${b.left}%`, background: b.color, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, transform: `rotate(${b.rot}deg)` }}
        />
      ))}
    </div>
  );
}
