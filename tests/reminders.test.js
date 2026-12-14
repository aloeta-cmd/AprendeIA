import { describe, expect, it } from 'vitest';
import { googleCalendarUrl, hoursLeftToday, icsReminder, nextReminderAt, parseTime, shouldNotify, streakStatus } from '../src/lib/reminders.js';

const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime(); // diciembre de 2026, hora local

describe('estado de la racha', () => {
  it('a salvo si practicaste hoy', () => {
    expect(streakStatus({ count: 3, lastDay: '2026-12-14' }, at(14, 9))).toBe('safe');
  });
  it('en peligro si la última práctica fue ayer', () => {
    expect(streakStatus({ count: 3, lastDay: '2026-12-13' }, at(14, 21))).toBe('atRisk');
  });
  it('sin racha si nunca practicaste o se cortó antes de ayer', () => {
    expect(streakStatus({ count: 0, lastDay: null }, at(14, 9))).toBe('none');
    expect(streakStatus({ count: 5, lastDay: '2026-12-11' }, at(14, 9))).toBe('none');
  });
  it('horas hasta medianoche', () => {
    expect(hoursLeftToday(at(14, 21, 30))).toBe(3);
    expect(hoursLeftToday(at(14, 0, 0))).toBe(24);
  });
});

describe('hora del aviso', () => {
  it('interpreta y recorta la hora', () => {
    expect(parseTime('07:05')).toEqual({ h: 7, m: 5 });
    expect(parseTime('99:99')).toEqual({ h: 23, m: 59 });
    expect(parseTime('')).toEqual({ h: 0, m: 0 });
  });
  it('hoy si aún no pasó la hora; si no, mañana', () => {
    expect(nextReminderAt('20:00', at(14, 9))).toBe(at(14, 20));
    expect(nextReminderAt('20:00', at(14, 21))).toBe(at(15, 20));
  });
  it('avisa solo una vez, pasada la hora y si no practicaste', () => {
    const r = { enabled: true, time: '20:00' };
    expect(shouldNotify(r, '2026-12-13', at(14, 19))).toBe(false); // aún no es la hora
    expect(shouldNotify(r, '2026-12-13', at(14, 20, 1))).toBe(true);
    expect(shouldNotify(r, '2026-12-14', at(14, 21))).toBe(false); // ya practicaste
    expect(shouldNotify({ ...r, notifiedDay: '2026-12-14' }, '2026-12-13', at(14, 21))).toBe(false); // ya avisado
    expect(shouldNotify({ ...r, enabled: false }, '2026-12-13', at(14, 21))).toBe(false);
  });
});

describe('calendario', () => {
  const opts = {
    time: '20:30',
    title: 'Practica en AprendeIA',
    description: 'Tu racha te espera; 5 minutos bastan.',
    url: 'https://example.org/app/',
    now: at(14, 9),
    uid: 'x@y',
  };
  const ics = icsReminder(opts);
  it('es un VCALENDAR con un evento diario y alarma', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART:20261214T203000\r\n');
    expect(ics).toContain('DTEND:20261214T204000\r\n');
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toMatch(/DTSTAMP:\d{8}T\d{6}Z/);
  });
  it('escapa comas y punto y coma, y pliega las líneas largas', () => {
    expect(ics).toContain(String.raw`DESCRIPTION:Tu racha te espera\; 5 minutos bastan.`);
    const long = icsReminder({ ...opts, description: 'a'.repeat(200) });
    for (const line of long.split('\r\n')) expect(line.length).toBeLessThanOrEqual(75);
  });
  it('enlace de Google Calendar con repetición diaria', () => {
    const u = new URL(googleCalendarUrl({ ...opts, details: 'd' }));
    expect(u.hostname).toBe('calendar.google.com');
    expect(u.searchParams.get('action')).toBe('TEMPLATE');
    expect(u.searchParams.get('dates')).toBe('20261214T203000/20261214T204000');
    expect(u.searchParams.get('recur')).toBe('RRULE:FREQ=DAILY');
  });
});
