// Reproductor de sesiones: lecciones (con energía) y repasos (sin coste de energía).
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { getLesson, getStep, isGraded, lessonOfStep, units } from '../content/index.js';
import { fmtPct, lang, t } from '../i18n/index.js';
import { checkAnswer, correctAnswerText, hashString } from '../lib/checker.js';
import { applyAnswer, finishSession } from '../lib/session.js';
import { loseHeart, playerLevel, regenHearts, XP_PER_CORRECT, XP_PER_REVIEW } from '../lib/scoring.js';
import { play } from '../lib/sound.js';
import { getState, setState } from '../lib/store.js';
import { Chess } from '../chess/lazy.jsx';
import { Trading } from '../trading/lazy.jsx';
import { Exercise, isComplete, KIND_LABEL } from '../exercises/Exercise.jsx';
import { Figure, getPart } from '../kits/index.jsx';
import { Icon } from '../components/Icon.jsx';
import { Badge } from '../components/Badge.jsx';
import { Mascot, warmClips } from '../components/Mascot.jsx';
import { Rich, plain } from '../components/Rich.jsx';
import { Confetti } from '../components/Confetti.jsx';
import { Fish, Lantern } from '../components/Props.jsx';
import { ACHIEVEMENTS, achTitle } from '../lib/achievements.js';
import { navigate } from '../router.js';
import '../lesson.css';

const PRAISE = () => t('lesson.praise').split('|');
const OOPS = () => t('lesson.oops').split('|');
/** Idioma del contenido de un paso (puede diferir del de la interfaz si falta la traducción). */
const stepLang = (id) => units.find((u) => u.id === lessonOfStep(id)?.unitId)?.lang ?? lang;

/**
 * Lección (`lessonId`) o serie suelta sin coste de energía (`reviewIds`: repaso o puzzles).
 * Las series pueden poner su título, a dónde se vuelve y un aviso por cada primer intento (`onGraded`).
 */
export function LessonPlayer({ lessonId, reviewIds, title = t('review.title'), doneTitle = t('result.review'), exitTo = '/', onGraded }) {
  const review = !lessonId;
  const lesson = lessonId ? getLesson(lessonId) : null;
  const initialQueue = useMemo(() => (review ? reviewIds : lesson ? lesson.steps.map((s) => s.id) : []), [lessonId, reviewIds]);

  const [queue, setQueue] = useState(initialQueue);
  const [idx, setIdx] = useState(0);
  const [response, setResponse] = useState(undefined);
  const [phase, setPhase] = useState('answer'); // answer | feedback | noenergy | done
  const [last, setLast] = useState(null); // { correct, praise }
  const [tally, setTally] = useState({ firstTryCorrect: 0, graded: 0, mistakes: 0, simsSolved: 0 });
  const [attempted, setAttempted] = useState({});
  const [outcome, setOutcome] = useState(null);
  const headRef = useRef(null);
  const feedRef = useRef(null);
  const scrollRef = useRef(0); // desplazamiento de la página al comprobar
  const primaryRef = useRef(null);

  const step = getStep(queue[idx]);
  const total = initialQueue.length;
  const doneCount = Math.min(idx, total) + (phase === 'feedback' && last?.correct ? 1 : 0);
  const progressPct = phase === 'done' ? 100 : Math.round((Math.min(doneCount, total) / Math.max(total, 1)) * 100);

  // Cada paso empieza arriba, aunque el anterior se quedara desplazado.
  useEffect(() => window.scrollTo(0, 0), [idx]);
  // Las reacciones de la hoja de corrección, listas antes de la primera respuesta.
  useEffect(() => warmClips(['se_anima', 'se_preocupa']), []);
  useEffect(() => {
    if (phase === 'answer') headRef.current?.focus();
    if (phase === 'feedback') {
      // Las opciones pasan a tener su propia zona con desplazamiento: se conserva la posición y se ve la elegida.
      const area = document.querySelector('.with-sheet .lesson-body');
      if (area) area.scrollTop = scrollRef.current;
      area?.querySelector('.cb-wrap, .tc-wrap, .option.correct, .option.wrong')?.scrollIntoView({ block: 'nearest' });
      feedRef.current?.focus({ preventScroll: true });
    }
  }, [idx, phase]);

  // Atajos de teclado: números para elegir opción, Enter para comprobar/continuar.
  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = document.activeElement?.tagName;
      const ae = document.activeElement;
      const inLesson = !ae || ae === document.body || ae.id === 'contenido' || !!ae.closest('.lesson');
      if (/^[1-9]$/.test(e.key) && phase === 'answer' && tag !== 'INPUT' && inLesson) {
        const b = document.querySelector(`.lesson-body [data-key="${e.key}"]`);
        if (b && !b.disabled) {
          b.click();
          e.preventDefault();
        }
      } else if (e.key === 'Enter' && tag !== 'BUTTON' && tag !== 'A' && primaryRef.current && !primaryRef.current.disabled) {
        primaryRef.current.click();
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  if (!step && phase !== 'done') {
    return (
      <div class="lesson">
        <div class="lesson-body result">
          <Mascot pose="piensa" size={200} />
          <h1>{t('lesson.empty')}</h1>
          <a class="btn" href="#/">
            {t('loading.back')}
          </a>
        </div>
      </div>
    );
  }

  const exit = () => {
    if (idx === 0 || phase === 'done' || confirm(t('lesson.confirmExit'))) navigate(exitTo);
  };

  // `given`: las jugadas de ajedrez se corrigen solas al terminar, sin pasar por «Comprobar».
  const check = (given = response) => {
    scrollRef.current = window.scrollY;
    setResponse(given);
    const correct = checkAnswer(step, given);
    const hinted = !!given?.hinted;
    const now = Date.now();
    const first = !attempted[step.id];
    setAttempted((a) => ({ ...a, [step.id]: true }));
    if (first) {
      setTally((ta) => ({
        ...ta,
        graded: ta.graded + 1,
        firstTryCorrect: ta.firstTryCorrect + (correct ? 1 : 0),
        mistakes: ta.mistakes + (correct ? 0 : 1),
        simsSolved: ta.simsSolved + (correct && step.type === 'sim' ? 1 : 0),
      }));
      setState((s) => applyAnswer(s, step.id, correct, now, { review, hinted }));
      onGraded?.(step, { correct, hinted });
    } else {
      if (correct && step.type === 'sim') setTally((ta) => ({ ...ta, simsSolved: ta.simsSolved + 1 }));
      if (!correct && !review && step.type !== 'sim') setState((s) => ({ ...s, hearts: loseHeart(s.hearts, now) }));
    }
    // Los fallos (salvo en simulaciones, que se reintentan en el sitio) vuelven al final de la cola.
    if (!correct && step.type !== 'sim') setQueue((q) => [...q, step.id]);
    play(correct ? 'correct' : 'wrong', getState().settings.sound);
    const list = correct ? PRAISE() : OOPS();
    setLast({ correct, xp: correct && first ? (review ? XP_PER_REVIEW : XP_PER_CORRECT) : 0, msg: list[Math.floor(Math.random() * list.length)] });
    setPhase('feedback');
  };

  const next = () => {
    if (last && !last.correct && step.type === 'sim') {
      setPhase('answer');
      return;
    }
    const s = getState();
    if (!review && last && !last.correct && regenHearts(s.hearts, Date.now()).hearts <= 0) {
      setPhase('noenergy');
      return;
    }
    const ni = idx + 1;
    if (ni >= queue.length) return finish();
    setIdx(ni);
    setResponse(undefined);
    setLast(null);
    setPhase('answer');
  };

  const finish = () => {
    const now = Date.now();
    let res;
    setState((s) => {
      res = finishSession(s, { ...tally, lessonId, review }, now);
      res.streakUp = res.state.streak.count !== s.streak.count || res.state.streak.lastDay !== s.streak.lastDay;
      return res.state;
    });
    const snd = getState().settings.sound;
    play('complete', snd);
    if (res.newAchievements.some((id) => id.startsWith('unit-'))) setTimeout(() => play('unit', snd), 500);
    else if (res.newAchievements.length) setTimeout(() => play('achievement', snd), 600);
    setOutcome(res);
    setPhase('done');
  };

  if (phase === 'done' && outcome) return <Result outcome={outcome} tally={tally} lesson={lesson} review={review} doneTitle={doneTitle} exitTo={exitTo} />;

  if (phase === 'noenergy') {
    return (
      <div class="lesson">
        <div class="lesson-body result">
          <Mascot pose="duerme" play="loop" size={220} />
          <FocusH1>{t('lesson.noEnergyTitle')}</FocusH1>
          <p class="muted">{t('lesson.noEnergyBody')}</p>
          <div class="stack">
            <a class="btn block" href="#/repaso">
              {t('lesson.goReview')}
            </a>
            <a class="btn ghost block" href="#/">
              {t('loading.back')}
            </a>
          </div>
        </div>
      </div>
    );
  }

  const graded = isGraded(step);
  const Code = getPart('code');
  const seed = hashString(step.id + ':' + idx);
  const isRetry = graded && attempted[step.id] && phase === 'answer' && step.type !== 'sim';

  return (
    <div class={`lesson ${phase === 'feedback' ? 'with-sheet' : ''}`}>
      <h1 class="sr-only">{review ? title : t('lesson.h1', { title: lesson.title })}</h1>
      <div class="lesson-top">
        <button type="button" class="icon-btn" onClick={exit} aria-label={t('lesson.exit')}>
          <Icon name="close" />
        </button>
        <div class="progress" role="progressbar" aria-label={t('lesson.progress')} aria-valuemin="0" aria-valuemax="100" aria-valuenow={progressPct}>
          <span style={{ width: `${progressPct}%` }} />
        </div>
        {!review && <EnergyMini />}
      </div>

      <section class="lesson-body" aria-labelledby="step-title" lang={stepLang(step.id) !== lang ? stepLang(step.id) : undefined}>
        {step.type === 'info' ? (
          <div class="info">
            <p class="kind">{review ? title : lesson.title}</p>
            <h2 id="step-title" tabIndex={-1} ref={headRef}>
              {step.title}
            </h2>
            {step.figure && <Figure name={step.figure} />}
            {step.code && Code && <Code code={step.code} />}
            {step.board && <Chess part="Diagram" {...step.board} />}
            {step.chart && <Trading part="Figure" chart={step.chart} />}
            <Rich text={step.body} />
          </div>
        ) : (
          <div class={last && !last.correct && phase === 'feedback' ? 'shake' : ''}>
            <p class="kind">
              {isRetry ? t('lesson.retry') + ' · ' : ''}
              {step.kindLabel ?? KIND_LABEL()[step.type]}
            </p>
            <h2 id="step-title" class="prompt" tabIndex={-1} ref={headRef}>
              {step.type === 'tf' ? t('lesson.tfPrompt') : step.type === 'fill' ? t('lesson.fillPrompt') : step.prompt}
            </h2>
            <Exercise
              key={idx}
              onSubmit={check}
              ex={step}
              value={response}
              onChange={setResponse}
              locked={phase !== 'answer'}
              seed={seed}
              result={last?.correct}
            />
          </div>
        )}
      </section>

      {phase === 'feedback' && last ? (
        <div class={`feedback ${last.correct ? 'ok' : 'bad'}`}>
          {/* Se asoma por encima de la hoja: celebra, se preocupa contigo o piensa una pista. */}
          <Mascot
            pose={last.correct ? (idx % 3 === 2 ? 'celebra' : 'se_anima') : step.type === 'sim' ? 'piensa' : 'se_preocupa'}
            play="once"
            size={132}
            className="peek"
          />
          <div class="fb-head">
            <h3 tabIndex={-1} ref={feedRef} aria-describedby="fb-body">
              <span class="fb-ic">
                <Icon name={last.correct ? 'check' : 'x'} stroke-width="3.4" />
              </span>
              {last.msg}
            </h3>
          </div>
          <div id="fb-body">
            {!last.correct && step.type === 'sim' ? (
              <p>{step.hint}</p>
            ) : (
              <>
                {!last.correct && correctAnswerText(step, response) && (
                  <p>
                    {t('lesson.correctAnswer')} <span class="answer">{correctAnswerText(step, response)}</span>
                  </p>
                )}
                <p>{plain(step.explain)}</p>
                {!last.correct && <p class="muted">{t('lesson.comesBack')}</p>}
                {response?.tried && <Chess part="AskEngine" fen={response.before} uci={response.tried} orient={step.orient ?? step.fen.split(' ')[1]} />}
                {last.xp > 0 && (
                  <span class="xp-chip">
                    <Icon name="bolt" solid /> {t('lesson.xp', { n: last.xp })}
                  </span>
                )}
              </>
            )}
          </div>
          <button type="button" ref={primaryRef} class={`btn block ${last.correct ? 'ok' : 'bad'}`} onClick={next}>
            {!last.correct && step.type === 'sim' ? t('lesson.keepTrying') : t('lesson.continue')}
          </button>
        </div>
      ) : step.type === 'line' ? null : (
        <div class="lesson-foot">
          {step.type === 'info' ? (
            <button type="button" ref={primaryRef} class="btn block" onClick={next}>
              {t('lesson.continue')}
            </button>
          ) : (
            <button type="button" ref={primaryRef} class="btn block" disabled={!isComplete(step, response)} onClick={() => check()}>
              {t('lesson.check')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Título que recibe el foco al aparecer (pantallas de resultado). */
function FocusH1({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <h1 tabIndex={-1} ref={ref}>
      {children}
    </h1>
  );
}

function EnergyMini() {
  const s = getState();
  const { hearts } = regenHearts(s.hearts, Date.now());
  return (
    <span class="chip energy">
      <Fish full={hearts > 0} /> <span aria-hidden="true">{hearts}</span>
      <span class="sr-only">{t('lesson.energySr', { n: hearts })}</span>
    </span>
  );
}

function Result({ outcome, tally, lesson, review, doneTitle, exitTo }) {
  const s = getState();
  const acc = tally.graded ? Math.round((tally.firstTryCorrect / tally.graded) * 100) : 100;
  const perfect = !review && tally.mistakes === 0;
  // Celebraciones especiales: unidad completada y subida de nivel.
  const unitAch = ACHIEVEMENTS.find((a) => a.id.startsWith('unit-') && outcome.newAchievements.includes(a.id));
  const levelNow = playerLevel(s.xp).level;
  const levelUp = outcome.gained > 0 && playerLevel(s.xp - outcome.gained).level < levelNow;
  return (
    <div class="lesson">
      <Confetti count={unitAch ? 120 : 60} />
      <div class="lesson-body result">
        {unitAch ? (
          <div class="unit-done">
            <Badge ach={unitAch} got size={132} />
            <Mascot pose="celebra" play="once" times={2} size={150} />
          </div>
        ) : (
          <Mascot pose="celebra" play="once" times={2} size={236} />
        )}
        <FocusH1>{unitAch ? t('result.unitDone', unitAch.vars) : review ? doneTitle : perfect ? t('result.perfect') : t('result.done')}</FocusH1>
        {unitAch && <p class="muted unit-done-sub">{perfect ? t('result.perfect') : t('result.done')}</p>}
        <div class="stats">
          <div class="stat">
            <b>+{outcome.gained}</b>
            <span>XP</span>
          </div>
          <div class="stat">
            <b>{fmtPct(acc / 100)}</b>
            <span>{t('result.accuracy')}</span>
          </div>
          <div class="stat">
            <b>{s.streak.count}</b>
            <span>{t('app.streakSr', { n: s.streak.count })}</span>
          </div>
        </div>
        {outcome.streakUp && s.streak.count > 1 && (
          <div class="toast streak-up">
            <Lantern /> {t('result.streakUp', { n: s.streak.count })}
          </div>
        )}
        {outcome.goalJustMet && (
          <div class="toast">
            <Icon name="target" /> {t('result.goalMet')}
          </div>
        )}
        {review && (
          <div class="toast">
            <Fish /> {t('result.reviewEnergy')}
          </div>
        )}
        {levelUp && (
          <div class="toast level-up">
            <Icon name="star" /> {t('result.levelUp', { n: levelNow })}
          </div>
        )}
        {outcome.newAchievements.map((id) => {
          const a = ACHIEVEMENTS.find((x) => x.id === id);
          return (
            <div class="toast ach-toast">
              <Badge ach={a} got size={40} /> {t('result.achievement', { title: achTitle(a) })}
            </div>
          );
        })}
        {lesson?.summary && (
          <div class="card summary" lang={stepLang(lesson.steps[0].id) !== lang ? stepLang(lesson.steps[0].id) : undefined}>
            <h2>{t('result.learned')}</h2>
            <ul>
              {lesson.summary.map((line) => (
                <li>{line}</li>
              ))}
            </ul>
          </div>
        )}
        <div style="margin-top:20px">
          <button type="button" class="btn block" onClick={() => navigate(outcome.streakUp ? '/racha' : exitTo)}>
            {t('lesson.continue')}
          </button>
        </div>
      </div>
    </div>
  );
}
