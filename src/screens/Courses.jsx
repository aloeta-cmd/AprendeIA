// Catálogo de cursos: elegir qué aprender. XP, racha y energía son globales; el progreso y los logros, por curso.
import { courseProgress, courses, unitsOf } from '../content/index.js';
import { fmtPct, lang, t } from '../i18n/index.js';
import { setState } from '../lib/store.js';
import { navigate } from '../router.js';
import { Icon } from '../components/Icon.jsx';

export function selectCourse(id) {
  setState((s) => ({ ...s, currentCourse: id }));
  navigate('/');
}

export function Courses({ state }) {
  return (
    <div class="stack">
      <h1 class="screen-title">{t('courses.title')}</h1>
      <p class="muted">{t('courses.lead')}</p>
      <ul class="course-list" role="list">
        {courses.map((c) => {
          const p = courseProgress(c.id, state.completed);
          const active = c.id === state.currentCourse;
          const n = unitsOf(c.id).length;
          return (
            <li>
              <button
                type="button"
                class={`course-card ${active ? 'active' : ''}`}
                style={{ '--hue': c.hue }}
                aria-current={active ? 'true' : undefined}
                onClick={() => selectCourse(c.id)}
                lang={c.lang !== lang ? c.lang : undefined}
              >
                <span class="course-ic big" aria-hidden="true">
                  <Icon name={c.icon} />
                </span>
                <span class="course-body">
                  <b>{c.title}</b>
                  <span class="muted">{c.tagline}</span>
                  <span class="course-meta">
                    {t('courses.units', { n })} · {p.done ? t('courses.progress', { pct: fmtPct(p.ratio) }) : t('courses.new')}
                  </span>
                  <span class="goalbar" aria-hidden="true">
                    <span style={{ width: `${p.ratio * 100}%` }} />
                  </span>
                </span>
                {active && <span class="course-badge">{t('courses.active')}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
