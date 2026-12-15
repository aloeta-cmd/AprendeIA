import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { animatedWebp, imageChunks } from '../scripts/webp-anim.mjs';
import { loadBrand, manifestFor } from '../scripts/vite-brand-plugin.js';
import { ANIMS, homePose, POSES, poseSrcset, poseUrl, SIZES, STREAK_POSE, streakMoment } from '../src/lib/poses.js';

const at = (d) => new Date(2026, 11, d, 18).getTime();
const streak = { count: 4, best: 6, lastDay: '2026-12-14' };

describe('momento de la racha', () => {
  it('activa hoy, en pausa al día siguiente y perdida después', () => {
    expect(streakMoment(streak, at(14))).toBe('active');
    expect(streakMoment(streak, at(15))).toBe('paused');
    expect(streakMoment(streak, at(16))).toBe('lost');
  });
  it('sin racha anterior es nueva, no perdida', () => {
    expect(streakMoment({ count: 0, best: 0, lastDay: null }, at(14))).toBe('new');
    expect(streakMoment(undefined, at(14))).toBe('new');
  });
  it('cada momento tiene su pose', () => {
    expect(STREAK_POSE).toMatchObject({ active: 'abraza_llama', paused: 'duerme', lost: 'triste' });
    for (const p of Object.values(STREAK_POSE)) expect(POSES).toContain(p);
  });
});

describe('pose del inicio', () => {
  it('saluda salvo con la meta cumplida o la racha perdida', () => {
    expect(homePose({ goalMet: false, moment: 'active' })).toBe('saluda');
    expect(homePose({ goalMet: false, moment: 'paused' })).toBe('saluda');
    expect(homePose({ goalMet: true, moment: 'lost' })).toBe('celebra');
    expect(homePose({ goalMet: false, moment: 'lost' })).toBe('triste');
  });
});

describe('archivos de imagen', () => {
  it('existen todas las poses en todos los tamaños, y las animaciones', () => {
    for (const p of POSES) for (const s of SIZES) expect(existsSync(`public/${poseUrl(p, s)}`), poseUrl(p, s)).toBe(true);
    for (const a of ANIMS) expect(readFileSync(`public/mascota/${a}.webp`).includes('ANMF')).toBe(true);
  });
  it('la precarga de index.html coincide con la pose del inicio y es la única', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain(`imagesrcset="${poseSrcset('saluda')}"`);
    expect(html.match(/rel="preload"/g)).toHaveLength(1);
  });
  it('el manifiesto solo apunta a iconos que existen', () => {
    for (const { src } of manifestFor(loadBrand()).icons) expect(statSync(`public/${src}`).size).toBeGreaterThan(0);
  });
});

describe('montaje del WebP animado', () => {
  const still = readFileSync('public/mascota/saluda-256.webp');
  it('repite los datos de imagen sin recodificar y cuadra el tamaño del RIFF', () => {
    const out = animatedWebp([still, still], 256, 256, 80);
    expect(out.readUInt32LE(4)).toBe(out.length - 8);
    expect(out.toString('latin1').split('ANMF')).toHaveLength(3);
    expect(out.includes(imageChunks(still))).toBe(true);
  });
  it('rechaza lo que no es WebP', () => expect(() => imageChunks(Buffer.from('hola, no soy una imagen'))).toThrow());
});
