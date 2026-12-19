// Perfil: nivel, racha, meta diaria, dominio por unidad, logros, ajustes (sonido, idioma) y versión.
import { getCourse, gradedIdsOfUnit, unitsOf } from '../content/index.js';
import { achievementsFor, achDesc, achTitle } from '../lib/achievements.js';
import { calendarDays, wasActive } from '../lib/progress.js';
import { currentStreak, DAILY_GOALS, dayKey, playerLevel } from '../lib/scoring.js';
import { masteryLevel, masteryOf } from '../lib/srs.js';
import { resetProgress, setState } from '../lib/store.js';
import { BRAND, lang, t } from '../i18n/index.js';
import { LOCALES, setLocale } from '../i18n/locale.js';
import { useState } from 'preact/hooks';
import { getThemePref, setThemePref, THEMES } from '../lib/theme.js';
import { Icon } from '../components/Icon.jsx';
import { ReminderSettings } from '../components/ReminderSettings.jsx';
import { Badge } from '../components/Badge.jsx';
import { Mascot } from '../components/Mascot.jsx';
import { play } from '../lib/sound.js';
import './profile.css';

const V = __APP_VERSION__;

export function Profile({ state, now }) {
  const lvl = playerLevel(state.xp);
  const streak = currentStreak(state.streak, dayKey(now));
  const dow = t('profile.dow').split('|');
  const week = calendarDays(now, 7).map((ts) => ({ label: dow[new Date(ts).getDay()], on: wasActive(state, dayKey(ts)) }));
  const [theme, setTheme] = useState(getThemePref);
  const changeTheme = (th) => {
    setThemePref(th);
    setTheme(th);
  };
  const changeLang = (l) => {
    if (l === lang) return;
    setLocale(l);
    location.reload();
  };

  return (
    <div class="stack">
      <h1 class="sr-only">{t('titles.profile')}</h1>
      <div class="hero">
        <Mascot pose="se_anima" play="once" size={128} />
        <div class="card">
          <strong>{t('profile.level', { n: lvl.level })}</strong>
          <div class="muted" style="font-size:0.9rem">
            {t('profile.xpLine', { xp: state.xp, left: lvl.need - lvl.into, next: lvl.level + 1 })}
          </div>
          <div class="goalbar" aria-hidden="true">
            <span style={{ width: `${(lvl.into / lvl.need) * 100}%` }} />
          </div>
        </div>
      </div>

      <section class="card" aria-labelledby="h-streak">
        <h2 id="h-streak" class="row">
          <Icon name="flame" solid width="24" height="24" style="color:var(--flame)" /> {t('profile.streak', { n: streak })}
        </h2>
        <p class="muted" style="margin-top:0">
          {t('profile.best', { n: state.streak.best })}
        </p>
        <div class="week" role="group" aria-label={t('profile.week')}>
          {week.map((d) => (
            <div>
              <i class={d.on ? 'on' : ''} />
              {d.label}
              <span class="sr-only">{d.on ? t('profile.active') : t('profile.inactive')}</span>
            </div>
          ))}
        </div>
      </section>

      <section class="card" aria-labelledby="h-goal">
        <h2 id="h-goal">{t('path.goal')}</h2>
        <div class="goal-pick" role="radiogroup" aria-labelledby="h-goal">
          {DAILY_GOALS.map((g) => (
            <button
              type="button"
              role="radio"
              aria-checked={state.dailyGoal === g.xp}
              class="option"
              onClick={() => setState((s) => ({ ...s, dailyGoal: g.xp }))}
            >
              <span>
                <b>{t(`goals.${g.xp}`)}</b>
                <br />
                <span class="muted">{t('profile.perDay', { xp: g.xp })}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section class="card" aria-labelledby="h-mastery">
        <h2 id="h-mastery">{t('profile.mastery')}</h2>
        <p class="muted course-of">{getCourse(state.currentCourse)?.title}</p>
        {unitsOf(state.currentCourse)
          .filter((u) => u.ready)
          .map((u) => {
            const m = masteryOf(state.cards, gradedIdsOfUnit(u.id));
            return (
              <div style="margin:8px 0">
                <div class="row" style="justify-content:space-between">
                  <span lang={u.lang !== lang ? u.lang : undefined}>{u.title}</span>
                  <b>{t(`mastery.${masteryLevel(m).key}`)}</b>
                </div>
                <div
                  class="goalbar"
                  role="progressbar"
                  aria-label={t('profile.masteryOf', { title: u.title })}
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-valuenow={Math.round(m * 100)}
                >
                  <span style={{ width: `${Math.round(m * 100)}%` }} />
                </div>
              </div>
            );
          })}
        <p class="muted" style="font-size:0.88rem">
          {t('profile.masteryHint')}
        </p>
      </section>

      <section aria-labelledby="h-ach">
        <h2 id="h-ach">{t('profile.achievements')}</h2>
        <p class="muted course-of">{t('profile.achScope', { course: getCourse(state.currentCourse)?.title })}</p>
        <div class="grid-ach">
          {achievementsFor(state.currentCourse).map((a) => {
            const got = !!state.achievements[a.id];
            return (
              <div class={`ach ${got ? '' : 'locked'}`}>
                <Badge ach={a} got={got} />
                <h3>{achTitle(a)}</h3>
                <p>{achDesc(a)}</p>
                <span class="sr-only">{got ? t('profile.got') : t('profile.pending')}</span>
              </div>
            );
          })}
        </div>
      </section>

      <ReminderSettings state={state} />

      <section class="card" aria-labelledby="h-settings">
        <h2 id="h-settings">{t('profile.settings')}</h2>
        <label class="switch">
          <span>
            <Icon name={state.settings.sound ? 'sound' : 'mute'} width="20" height="20" style="vertical-align:-4px" /> {t('profile.sound')}
          </span>
          <input
            type="checkbox"
            checked={!!state.settings.sound}
            onChange={(e) => {
              const on = e.currentTarget.checked;
              setState((s) => ({ ...s, settings: { ...s.settings, sound: on } }));
              play('correct', on);
            }}
          />
        </label>
        <h3 id="h-lang" class="setting-title">
          {t('profile.language')}
        </h3>
        <div class="seg" role="radiogroup" aria-labelledby="h-lang">
          {Object.entries(LOCALES).map(([code, name]) => (
            <button type="button" role="radio" lang={code} aria-checked={lang === code} onClick={() => changeLang(code)}>
              {name}
            </button>
          ))}
        </div>
        {lang !== 'es' && <p class="muted">{t('profile.languageNote')}</p>}
        <h3 id="h-theme" class="setting-title">
          {t('profile.theme')}
        </h3>
        <div class="seg" role="radiogroup" aria-labelledby="h-theme">
          {THEMES.map((th) => (
            <button type="button" role="radio" aria-checked={theme === th} onClick={() => changeTheme(th)}>
              {t('profile.themes.' + th)}
            </button>
          ))}
        </div>
        <p class="muted">{t('profile.themeNote')}</p>
        <p class="muted">{t('profile.local')}</p>
        <a class="about-link" href="#/acerca">
          {t('titles.about')} <Icon name="play" solid width="14" height="14" />
        </a>
        <button type="button" class="btn ghost block" onClick={() => confirm(t('profile.resetConfirm')) && resetProgress()}>
          {t('profile.reset')}
        </button>
      </section>

      <p class="version">
        {BRAND.name} {V.version} · {V.commit} · {V.date}
      </p>
    </div>
  );
}
