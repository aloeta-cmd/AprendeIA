import { lang } from '../i18n/index.js';
export function Slider({ label, srLabel, min, max, step, value, onInput, disabled, format }) {
  const id = `sl-${label}-${min}-${max}`.replace(/[^\w-]/g, '');
  const shown = format ? format(value) : value.toLocaleString(lang, { maximumFractionDigits: 2 });
  return (
    <div class="slider">
      <label for={id}>
        {srLabel ? (
          <>
            <span aria-hidden="true">{label}</span>
            <span class="sr-only">{srLabel}</span>
          </>
        ) : (
          label
        )}
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={shown}
        onInput={(e) => onInput(Number(e.currentTarget.value))}
      />
      <output for={id}>{shown}</output>
    </div>
  );
}
