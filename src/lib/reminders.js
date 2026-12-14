// Recordatorios de racha sin servidor (lógica pura, probada en tests/reminders.test.js).
// - Estado de la racha hoy (a salvo / en peligro / sin racha).
// - Cuándo toca el siguiente aviso y si hay que mostrarlo.
// - Evento de calendario diario (.ics) y enlace a Google Calendar.
import { dayKey, daysBetween } from './scoring.js';

const pad = (n) => String(n).padStart(2, '0');

/** «20:30» → { h: 20, m: 30 } (con valores fuera de rango recortados). */
export function parseTime(hhmm) {
  const [h, m] = String(hhmm ?? '')
    .split(':')
    .map(Number);
  return { h: Math.min(23, Math.max(0, h || 0)), m: Math.min(59, Math.max(0, m || 0)) };
}

/**
 * Estado de la racha hoy:
 * - 'safe': ya practicaste hoy.
 * - 'atRisk': tienes racha y practicaste ayer, pero hoy todavía no.
 * - 'none': no hay racha que perder (nunca practicaste o se cortó antes de ayer).
 */
export function streakStatus(streak, now) {
  if (!streak?.lastDay || !streak.count) return 'none';
  const gap = daysBetween(streak.lastDay, dayKey(now));
  if (gap <= 0) return 'safe';
  return gap === 1 ? 'atRisk' : 'none';
}

/** Horas que quedan hasta medianoche (redondeadas hacia arriba). */
export function hoursLeftToday(now) {
  const d = new Date(now);
  const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
  return Math.ceil((midnight - now) / 3600000);
}

/** Momento (ms) del próximo aviso a la hora indicada: hoy si aún no pasó, si no mañana. */
export function nextReminderAt(hhmm, now) {
  const { h, m } = parseTime(hhmm);
  const d = new Date(now);
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
  return today > now ? today : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, h, m).getTime();
}

/**
 * ¿Hay que avisar ahora? Solo si el recordatorio está activo, ya pasó la hora de hoy,
 * todavía no practicaste hoy y no se avisó ya hoy.
 * `r` = { enabled, time, notifiedDay }, `lastDay` = último día con práctica.
 */
export function shouldNotify(r, lastDay, now) {
  if (!r?.enabled) return false;
  const today = dayKey(now);
  if (lastDay === today || r.notifiedDay === today) return false;
  const { h, m } = parseTime(r.time);
  const d = new Date(now);
  return now >= new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
}

// --- Calendario --------------------------------------------------------------

const icsEscape = (s) =>
  String(s)
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/([,;])/g, '\\$1');

/** Pliega líneas a 75 octetos como pide RFC 5545 (aproximado por caracteres, suficiente para texto corto). */
const fold = (line) => {
  const out = [];
  for (let i = 0; i < line.length; i += 73) out.push((i ? ' ' : '') + line.slice(i, i + 73));
  return out.join('\r\n');
};

/** Fecha-hora local «flotante» (sin zona): el calendario la interpreta en la zona horaria de cada persona. */
const floating = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
};
const utcStamp = (ts) =>
  new Date(ts)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

/** Evento diario de 10 minutos con aviso a la hora de inicio. */
export function icsReminder({ time, title, description, url, now, uid }) {
  const start = nextReminderAt(time, now);
  const end = start + 10 * 60000;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AprendeIA//Recordatorio//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid ?? `streak-${start}@aprendeia`}`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART:${floating(start)}`,
    `DTEND:${floating(end)}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${icsEscape(title)}`,
    `DESCRIPTION:${icsEscape(description)}`,
    ...(url ? [`URL:${url}`] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsEscape(title)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Enlace para crear el mismo evento diario en Google Calendar. */
export function googleCalendarUrl({ time, title, details, now }) {
  const start = nextReminderAt(time, now);
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    details,
    dates: `${floating(start)}/${floating(start + 10 * 60000)}`,
    recur: 'RRULE:FREQ=DAILY',
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
