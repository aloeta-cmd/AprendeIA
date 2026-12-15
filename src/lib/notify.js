// Recordatorios en el navegador (sin servidor):
// 1) Con la app abierta o instalada en segundo plano: un temporizador hasta la hora elegida.
// 2) Periodic Background Sync (Chrome/Edge en Android con la app instalada): el service worker
//    se despierta de vez en cuando y avisa si hace falta. El navegador decide la frecuencia.
// El service worker no puede leer localStorage, así que le dejamos un resumen en Cache Storage.
import { shouldNotify, nextReminderAt } from './reminders.js';
import { BRAND, t } from '../i18n/index.js';

export const META_CACHE = 'aprendeia-meta';
const META_URL = 'reminder.json';
const SYNC_TAG = 'aprendeia-streak';

export const notificationsSupported = () => typeof window !== 'undefined' && 'Notification' in window;
export const notificationPermission = () => (notificationsSupported() ? Notification.permission : 'unsupported');

export async function requestNotifications() {
  if (!notificationsSupported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  return Notification.requestPermission();
}

const texts = (streak) => ({
  title: t('reminder.notifTitle', { brand: BRAND.name }),
  body: streak > 0 ? t('reminder.notifStreak', { n: streak }) : t('reminder.notifBody'),
});

async function show(streak) {
  const { title, body } = texts(streak);
  const opts = { body, icon: 'iconos/lector-192.png', badge: 'iconos/lector-192.png', tag: 'streak', renotify: false, data: { url: './' } };
  const reg = await navigator.serviceWorker?.getRegistration?.();
  if (reg?.showNotification) return reg.showNotification(title, opts);
  return new Notification(title, opts);
}

/** Copia para el service worker (lo que necesita para decidir sin abrir la app). */
async function writeMirror(state) {
  if (typeof caches === 'undefined') return;
  const r = state.settings.reminder;
  const body = JSON.stringify({ ...r, lastDay: state.streak.lastDay, ...texts(state.streak.count) });
  const c = await caches.open(META_CACHE);
  await c.put(META_URL, new Response(body, { headers: { 'Content-Type': 'application/json' } }));
}

async function registerPeriodicSync(enabled) {
  const reg = await navigator.serviceWorker?.getRegistration?.();
  if (!reg || !('periodicSync' in reg)) return 'unsupported';
  try {
    if (!enabled) {
      await reg.periodicSync.unregister(SYNC_TAG);
      return 'off';
    }
    const perm = await navigator.permissions?.query({ name: 'periodic-background-sync' });
    if (perm && perm.state !== 'granted') return 'denied'; // solo se concede con la app instalada
    await reg.periodicSync.register(SYNC_TAG, { minInterval: 6 * 3600 * 1000 });
    return 'on';
  } catch {
    return 'unsupported';
  }
}

let timer = null;

/**
 * Sincroniza los recordatorios con el estado: reprograma el temporizador, actualiza la copia del SW
 * y la sincronización periódica. `markNotified(day)` guarda que hoy ya se avisó.
 */
export async function syncReminders(state, markNotified, now = Date.now()) {
  clearTimeout(timer);
  const r = state.settings.reminder;
  writeMirror(state).catch(() => {});
  const periodic = await registerPeriodicSync(r.enabled && notificationPermission() === 'granted');
  if (!r.enabled || notificationPermission() !== 'granted') return { periodic };
  const fire = () => {
    const at = Date.now();
    if (shouldNotify(r, state.streak.lastDay, at)) {
      show(state.streak.count).catch(() => {});
      markNotified(new Date(at));
    }
  };
  if (shouldNotify(r, state.streak.lastDay, now)) fire();
  else timer = setTimeout(fire, Math.min(nextReminderAt(r.time, now) - now + 1000, 2 ** 31 - 1));
  return { periodic };
}
