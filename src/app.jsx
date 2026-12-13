import { getLesson } from './content/index.js';
import { currentStreak, dayKey, regenHearts } from './lib/scoring.js';
import { dueIds } from './lib/srs.js';
import { useNow, useStore } from './lib/store.js';
import { useRoute } from './router.js';
import { Icon } from './components/Icon.jsx';
import { UpdateBanner } from './components/UpdateBanner.jsx';
import { PathMap } from './screens/PathMap.jsx';
import { LessonPlayer } from './screens/LessonPlayer.jsx';
import { Review } from './screens/Review.jsx';
import { Profile } from './screens/Profile.jsx';
import { Stats } from './screens/Stats.jsx';

function TopBar({ state, now }) {
  const streak = currentStreak(state.streak, dayKey(now));
  const { hearts, nextInMs } = regenHearts(state.hearts, now);
  const mins = nextInMs ? Math.ceil(nextInMs / 60000) : 0;
  return (
    <header class="topbar">
      <a class="brand" href="#/" aria-label="AprendeIA, inicio">
        Aprende<b>IA</b>
      </a>
      <span class={`chip streak ${streak ? '' : 'off'}`} title="Racha de días">
        <Icon name="flame" /> {streak}
        <span class="sr-only"> días de racha</span>
      </span>
      <span class={`chip energy ${hearts ? '' : 'off'}`} title={nextInMs ? `+1 en ${mins} min` : 'Energía completa'}>
        <Icon name="bolt" /> {hearts}
        <span class="sr-only"> de energía{nextInMs ? `, +1 en ${mins} minutos` : ''}</span>
      </span>
    </header>
  );
}

function TabBar({ path, due }) {
  const tabs = [
    ['/', 'map', 'Ruta'],
    ['/repaso', 'loop', 'Repaso'],
    ['/progreso', 'chart', 'Progreso'],
    ['/perfil', 'user', 'Perfil'],
  ];
  return (
    <div class="tabbar">
      <nav aria-label="Principal">
        {tabs.map(([href, icon, label]) => (
          <a href={`#${href}`} aria-current={path === href ? 'page' : undefined}>
            <Icon name={icon} />
            {label}
            {href === '/repaso' && due > 0 && (
              <span class="badge">
                {due}
                <span class="sr-only"> pendientes</span>
              </span>
            )}
          </a>
        ))}
      </nav>
    </div>
  );
}

export function App() {
  const state = useStore();
  const now = useNow(30000);
  const path = useRoute();

  const lessonMatch = path.match(/^\/leccion\/([\w-]+)$/);
  if (lessonMatch && getLesson(lessonMatch[1])) {
    return (
      <>
        <LessonPlayer key={lessonMatch[1]} lessonId={lessonMatch[1]} />
        <UpdateBanner top />
      </>
    );
  }
  if (path === '/repaso/empezar') {
    return (
      <>
        <Review start />
        <UpdateBanner top />
      </>
    );
  }

  const due = dueIds(state.cards, now).length;
  let screen;
  if (path === '/repaso') screen = <Review />;
  else if (path === '/progreso') screen = <Stats state={state} now={now} />;
  else if (path === '/perfil') screen = <Profile state={state} now={now} />;
  else screen = <PathMap state={state} now={now} />;

  return (
    <div class="app">
      <a class="skip" href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus(); }}>
        Saltar al contenido
      </a>
      <TopBar state={state} now={now} />
      <main id="contenido" tabIndex={-1}>{screen}</main>
      <TabBar path={path} due={due} />
      <UpdateBanner />
    </div>
  );
}
