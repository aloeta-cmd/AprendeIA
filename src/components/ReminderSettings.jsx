// Ajustes del recordatorio diario: notificación (si el navegador lo permite) y evento de calendario.
import { useState } from 'preact/hooks';
import { BRAND, t } from '../i18n/index.js';
import { setState } from '../lib/store.js';
import { googleCalendarUrl, icsReminder } from '../lib/reminders.js';
import { notificationPermission, requestNotifications } from '../lib/notify.js';
import { Icon } from './Icon.jsx';

const appUrl = () => location.href.split('#')[0];

function downloadIcs(time) {
  const ics = icsReminder({ time, title: t('reminder.calEventTitle'), description: t('reminder.calEventBody'), url: appUrl(), now: Date.now() });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  a.download = `${BRAND.name.toLowerCase()}-recordatorio.ics`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function ReminderSettings({ state }) {
  const r = state.settings.reminder;
  const [perm, setPerm] = useState(notificationPermission());
  const update = (patch) => setState((s) => ({ ...s, settings: { ...s.settings, reminder: { ...s.settings.reminder, ...patch } } }));

  const toggle = async (on) => {
    if (on) setPerm(await requestNotifications());
    update({ enabled: on });
  };

  const gcal = googleCalendarUrl({ time: r.time, title: t('reminder.calEventTitle'), details: `${t('reminder.calEventBody')}\n${appUrl()}`, now: Date.now() });

  return (
    <section class="card reminder" aria-labelledby="h-reminder">
      <h2 id="h-reminder">
        <Icon name="bell" width="22" height="22" /> {t('reminder.title')}
      </h2>
      <p class="muted">{t('reminder.lead')}</p>
      <label class="switch">
        <span>{t('reminder.enable')}</span>
        <input type="checkbox" checked={r.enabled} disabled={perm === 'unsupported'} onChange={(e) => toggle(e.currentTarget.checked)} />
      </label>
      <label class="time-row">
        <span>{t('reminder.time')}</span>
        <input type="time" value={r.time} onChange={(e) => e.currentTarget.value && update({ time: e.currentTarget.value, notifiedDay: null })} />
      </label>
      <p class="muted reminder-status" role="status">
        {perm === 'unsupported'
          ? t('reminder.unsupported')
          : perm === 'denied'
            ? t('reminder.denied')
            : r.enabled && perm === 'granted'
              ? `${t('reminder.on', { time: r.time })} ${t('reminder.openOnly')}`
              : t('reminder.openOnly')}
      </p>
      <h3 class="setting-title">
        <Icon name="calendar" width="18" height="18" /> {t('reminder.calendarTitle')}
      </h3>
      <div class="row cal-buttons">
        <button type="button" class="btn ghost" onClick={() => downloadIcs(r.time)}>
          {t('reminder.ics')}
        </button>
        <a class="btn ghost" href={gcal} target="_blank" rel="noopener noreferrer">
          {t('reminder.google')}
        </a>
      </div>
    </section>
  );
}
