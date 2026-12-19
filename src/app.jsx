import { getCourse, getLessonMeta, loadUnit, unitOfLesson } from './content/index.js';
import { currentStreak, dayKey, regenHearts } from './lib/scoring.js';
import { dueIds } from './lib/srs.js';
import { useNow, useStore } from './lib/store.js';
import { useRoute } from './router.js';
import { useEffect } from 'preact/hooks';
import { BRAND, lang, t } from './i18n/index.js';
import { getState, setState } from './lib/store.js';
import { Icon } from './components/Icon.jsx';
import { Fish, Lantern } from './components/Props.jsx';
import { applyAccent } from './lib/paint.js';
import { UpdateBanner } from './components/UpdateBanner.jsx';
import { Async, lazy } from './components/Async.jsx';
import { PathMap } from './screens/PathMap.jsx';
import { Play, Puzzles } from './chess/lazy.jsx';
import { keepCourses } from './lib/offline.js';
import { whenQuiet } from './lib/quiet.js';

// Todo lo que no se ve al abrir la app se descarga aparte, con sus estilos.
const loadPlayer = () => import('./screens/LessonPlayer.jsx');
const About = lazy(
  () => import('./screens/About.jsx'),
  (m) => m.About,
);
const Profile = lazy(
  () => import('./screens/Profile.jsx'),
  (m) => m.Profile,
);
// La bienvenida solo la ve quien entra por primera vez; repaso y cursos, al tocarlos. Ninguno va en la carga inicial.
const Onboarding = lazy(
  () => import('./screens/Onboarding.jsx'),
  (m) => m.Onboarding,
);
if (!getState().onboarded) Onboarding.warm();
const Review = lazy(
  () => import('./screens/Review.jsx'),
  (m) => m.Review,
  'loading.review',
);
const Courses = lazy(
  () => import('./screens/Courses.jsx'),
  (m) => m.Courses,
);
const Stats = lazy(
  () => import('./screens/Stats.jsx'),
  (m) => m.Stats,
);
const Streak = lazy(
  () => import('./screens/Streak.jsx'),
  (m) => m.Streak,
);
// Con margen: si se pide nada más cargar, compite con la primera imagen y el texto (el LCP empeora 0,6 s en un móvil lento).
const WARM_MS = 2500;
/** Con la app ya en pantalla se adelantan las pestañas y el reproductor, para que abrirlos siga siendo inmediato. */
const warmUp = () => Promise.allSettled([loadPlayer(), Profile.warm(), Stats.warm(), Streak.warm(), Review.warm(), Courses.warm()]);

function TopBar({ state, now, home }) {
  const course = getCourse(state.currentCourse) ?? getCourse('ia');
  const streak = currentStreak(state.streak, dayKey(now));
  const { hearts, nextInMs } = regenHearts(state.hearts, now);
  const mins = nextInMs ? Math.ceil(nextInMs / 60000) : 0;
  return (
    <header class="topbar">
      {home ? (
        <a class="chip course-chip" href="#/cursos" style={{ '--hue': course.hue }}>
          <span class="course-ic" aria-hidden="true">
            <Icon name={course.icon} />
          </span>
          <span class="course-t" lang={course.lang !== lang ? course.lang : undefined}>
            {course.title}
          </span>
          <Icon name="down" class="chev" stroke-width="3.4" />
          <span class="sr-only"> · {t('courses.change')}</span>
        </a>
      ) : (
        <a class="brand" href="#/" aria-label={t('app.homeLabel')}>
          {BRAND.wordmark[0]}
          <b>{BRAND.wordmark[1]}</b>
        </a>
      )}
      <a class={`chip counter streak ${streak ? '' : 'off'}`} href="#/racha" title={t('app.streakOpen')}>
        <Lantern lit={streak > 0} />
        <span class="count">
          <b>{streak}</b>
          <small aria-hidden="true">{t('app.streakUnit', { n: streak })}</small>
        </span>
        <span class="sr-only"> {t('app.streakSr', { n: streak })}</span>
      </a>
      <span class={`chip counter energy ${hearts ? '' : 'off'}`} title={nextInMs ? t('app.energyNext', { mins }) : t('app.energyFull')}>
        <Fish full={hearts > 0} />
        <span class="count">
          <b>{hearts}</b>
          <small aria-hidden="true">{nextInMs ? t('app.energyNext', { mins }) : t('app.energyUnit')}</small>
        </span>
        <span class="sr-only">
          {' '}
          {t('app.energySr')}
          {nextInMs ? t('app.energyNextSr', { mins }) : ''}
        </span>
      </span>
    </header>
  );
}

function TabBar({ path, due }) {
  const tabs = [
    ['/', 'map', t('tabs.path')],
    ['/repaso', 'loop', t('tabs.review')],
    ['/progreso', 'chart', t('tabs.progress')],
    ['/perfil', 'user', t('tabs.profile')],
  ];
  return (
    <div class="tabbar">
      <nav aria-label={t('tabs.nav')}>
        {tabs.map(([href, icon, label]) => (
          <a href={`#${href}`} aria-current={path === href ? 'page' : undefined}>
            <Icon name={icon} />
            {label}
            {href === '/repaso' && due > 0 && (
              <span class="badge">
                {due}
                <span class="sr-only"> {t('tabs.pending')}</span>
              </span>
            )}
          </a>
        ))}
      </nav>
    </div>
  );
}

/** Lección: carga su unidad (fragmento aparte) y después la muestra. */
function LessonRoute({ id }) {
  return (
    <Async key={id} load={() => Promise.all([loadPlayer(), loadUnit(unitOfLesson(id))])} label={t('loading.lesson')}>
      {([m]) => <m.LessonPlayer key={id} lessonId={id} />}
    </Async>
  );
}

export function App() {
  const state = useStore();
  const now = useNow(30000);
  const path = useRoute();
  // El acento del curso pinta el mundo (botones, letreros, meta). Se fija al dibujar, antes del primer pintado y
  // sin un segundo recálculo de estilos (applyAccent no hace nada si el curso no cambió).
  applyAccent(getCourse(state.currentCourse) ?? getCourse('ia'));

  // Recordatorio diario: se reprograma al cambiar la configuración o al practicar.
  const r = state.settings.reminder;
  useEffect(() => {
    // Los recordatorios no hacen falta para pintar: su código llega aparte.
    import('./lib/notify.js').then((m) =>
      m.syncReminders(state, (d) => setState((s) => ({ ...s, settings: { ...s.settings, reminder: { ...s.settings.reminder, notifiedDay: dayKey(d) } } }))),
    );
  }, [r.enabled, r.time, r.notifiedDay, state.streak.lastDay, state.streak.count]);

  useEffect(() => {
    if (!navigator.connection?.saveData) whenQuiet(() => setTimeout(warmUp, WARM_MS));
  }, []);
  // Los cursos abiertos se guardan enteros en el dispositivo: después funcionan sin conexión.
  useEffect(() => {
    if (!state.onboarded) return undefined;
    const keep = () => keepCourses(getState());
    keep();
    // Si se abrió sin red, se completa al volver.
    addEventListener('online', keep);
    return () => removeEventListener('online', keep);
  }, [state.onboarded, state.currentCourse]);

  if (!state.onboarded) {
    return (
      <>
        <main id="contenido" tabIndex={-1}>
          <Onboarding />
        </main>
        <UpdateBanner />
      </>
    );
  }

  const lessonMatch = path.match(/^\/leccion\/([\w-]+)$/);
  if (lessonMatch && getLessonMeta(lessonMatch[1])) {
    return (
      <>
        <LessonRoute id={lessonMatch[1]} />
        <UpdateBanner quiet />
      </>
    );
  }
  if (path === '/repaso/empezar') {
    return (
      <>
        <Review start />
        <UpdateBanner quiet />
      </>
    );
  }

  const series = path.match(/^\/puzzles\/([a-z0-9]+)$/);
  if (series) {
    return (
      <>
        <Puzzles set={series[1]} state={state} />
        <UpdateBanner quiet />
      </>
    );
  }
  if (path === '/jugar') {
    return (
      <>
        <Play />
        <UpdateBanner quiet />
      </>
    );
  }
  if (path === '/racha') {
    return (
      <>
        <Streak state={state} now={now} />
        <UpdateBanner quiet />
      </>
    );
  }

  const due = dueIds(state.cards, now).length;
  let screen;
  if (path === '/repaso') screen = <Review />;
  else if (path === '/progreso') screen = <Stats state={state} now={now} />;
  else if (path === '/perfil') screen = <Profile state={state} now={now} />;
  else if (path === '/puzzles') screen = <Puzzles state={state} />;
  else if (path === '/acerca') screen = <About />;
  else if (path === '/cursos') screen = <Courses state={state} />;
  else screen = <PathMap state={state} now={now} />;

  return (
    <div class="app">
      <a
        class="skip"
        href="#contenido"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('contenido')?.focus();
        }}
      >
        {t('app.skip')}
      </a>
      <TopBar state={state} now={now} home={screen.type === PathMap} />
      <main id="contenido" tabIndex={-1}>
        {screen}
      </main>
      <TabBar path={path} due={due} />
      <UpdateBanner />
    </div>
  );
}
