// Prueba de nivel de la bienvenida: se descarga solo si se elige hacerla.
import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n/index.js';
import { checkAnswer, hashString } from '../lib/checker.js';
import { nextTier, placementUnit, tierQuestions } from '../lib/placement.js';
import { Exercise, isComplete } from '../exercises/Exercise.jsx';
import { Icon } from '../components/Icon.jsx';
import '../lesson.css';

/** Prueba adaptativa: tramos de 3 preguntas; se detiene al primer tramo no superado. */
export function PlacementTest({ units: full, tiers: TIERS, unitIds, onDone, onSkip }) {
  const byId = Object.fromEntries(full.map((u) => [u.id, u]));
  const [scores, setScores] = useState([]);
  const [tier, setTier] = useState(0);
  const [qi, setQi] = useState(0);
  const [hits, setHits] = useState(0);
  const [response, setResponse] = useState(null);
  const [result, setResult] = useState(null); // true/false tras comprobar
  const headRef = useRef(null);
  const btnRef = useRef(null);

  const questions = tierQuestions(byId[TIERS[tier][0]], byId[TIERS[tier][1]]);
  const q = questions[qi];
  const total = TIERS.length * questions.length;
  const doneCount = scores.length * questions.length + qi + (result === null ? 0 : 1);

  useEffect(() => headRef.current?.focus(), [tier, qi]);
  useEffect(() => {
    if (result !== null) btnRef.current?.focus();
  }, [result]);

  const check = () => setResult(checkAnswer(q, response));
  const next = () => {
    const h = hits + (result ? 1 : 0);
    setResponse(null);
    setResult(null);
    if (qi + 1 < questions.length) {
      setHits(h);
      setQi(qi + 1);
      return;
    }
    const sc = [...scores, h];
    const nt = nextTier(sc, TIERS.length);
    if (nt === null) return onDone(placementUnit(sc, unitIds));
    setScores(sc);
    setTier(nt);
    setQi(0);
    setHits(0);
  };

  return (
    <div class="lesson placement">
      <h1 class="sr-only">{t('onb.testTitle')}</h1>
      <div class="lesson-top">
        <button type="button" class="icon-btn" onClick={onSkip} aria-label={t('onb.skipTest')}>
          <Icon name="close" />
        </button>
        <div
          class="progress"
          role="progressbar"
          aria-label={t('lesson.progress')}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={Math.round((doneCount / total) * 100)}
        >
          <span style={{ width: `${(doneCount / total) * 100}%` }} />
        </div>
      </div>
      <section class="lesson-body" aria-labelledby="pl-q">
        <p class="kind">{t('onb.testKind', { n: tier + 1, total: TIERS.length })}</p>
        <h2 id="pl-q" class="prompt" tabIndex={-1} ref={headRef}>
          {q.type === 'tf' ? t('lesson.tfPrompt') : q.prompt}
        </h2>
        <Exercise ex={q} value={response} onChange={setResponse} locked={result !== null} seed={hashString(q.id)} result={result ?? undefined} />
        <p class="muted onb-note">{t('onb.testNote')}</p>
      </section>
      <div class="lesson-foot">
        {result === null ? (
          <button type="button" class="btn block" disabled={!isComplete(q, response)} onClick={check}>
            {t('lesson.check')}
          </button>
        ) : (
          <button type="button" ref={btnRef} class={`btn block ${result ? 'ok' : 'bad'}`} onClick={next}>
            <Icon name={result ? 'check' : 'x'} /> {result ? t('onb.right') : t('onb.wrong')} · {t('lesson.continue')}
          </button>
        )}
      </div>
    </div>
  );
}
