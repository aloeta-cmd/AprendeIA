import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadBrand, manifestFor } from '../scripts/vite-brand-plugin.js';
import { CLIPS, clipUrl, createChain, planFor } from '../src/lib/clips.js';
import { homePose, POSES, poseSrcset, poseUrl, SIZES, STREAK_POSE, streakMoment } from '../src/lib/poses.js';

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
  it('existen todas las poses en todos los tamaños', () => {
    for (const p of POSES) for (const s of SIZES) expect(existsSync(`public/${poseUrl(p, s)}`), poseUrl(p, s)).toBe(true);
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

describe('animaciones', () => {
  it('cada pose tiene su clip, en los dos formatos', () => {
    for (const p of POSES) expect(CLIPS).toHaveProperty(p);
    for (const c of Object.keys(CLIPS)) {
      expect(readFileSync(`public/${clipUrl(c, 'webp')}`).includes('ANMF'), c).toBe(true);
      // Cabecera EBML y pista VP9 con alfa (elemento AlphaMode = 1).
      const webm = readFileSync(`public/${clipUrl(c, 'webm')}`);
      expect(webm.readUInt32BE(0), c).toBe(0x1a45dfa3);
      expect(webm.includes('V_VP9') && webm.includes(Buffer.from([0x53, 0xc0, 0x81, 0x01])), c).toBe(true);
    }
  });
  it('la duración declarada es la del WebP (con eso se encadenan en Safari)', () => {
    for (const [c, ms] of Object.entries(CLIPS)) {
      const b = readFileSync(`public/${clipUrl(c, 'webp')}`);
      let total = 0;
      for (let i = 12; i < b.length - 8;) {
        const size = b.readUInt32LE(i + 4);
        if (b.toString('latin1', i, i + 4) === 'ANMF') total += b.readUIntLE(i + 8 + 12, 3);
        i += 8 + size + (size % 2);
      }
      expect(Math.abs(total - ms), `${c}: ${total} ms`).toBeLessThan(100);
    }
  });
  it('los clips de una vez van en orden y después queda el bucle', () => {
    const chain = createChain(planFor({ pose: 'saluda', play: 'once', times: 2, enter: true }));
    const seq = Array.from({ length: 5 }, () => chain.next());
    expect(seq.map((x) => x.clip)).toEqual(['aparece', 'saluda', 'saluda', 'idle', 'idle']);
    expect(seq.map((x) => x.loop)).toEqual([false, false, false, true, true]);
  });
  it('en bucle repite la pose y en reposo solo respira', () => {
    expect(planFor({ pose: 'duerme', play: 'loop' })).toEqual({ once: [], loop: 'duerme' });
    expect(planFor({ pose: 'saluda', play: 'idle' })).toEqual({ once: [], loop: 'idle' });
  });
  it('cambiar de plan sustituye lo pendiente', () => {
    const chain = createChain(planFor({ pose: 'saluda', play: 'idle' }));
    chain.next();
    chain.replace(planFor({ pose: 'piensa', play: 'once' }));
    expect([chain.peek(), chain.next().clip, chain.next().clip]).toEqual(['piensa', 'piensa', 'idle']);
  });
});

describe('iconos de la app', () => {
  const size = (f) => {
    const b = readFileSync(`public/${f}`);
    return [b.readUInt32BE(16), b.readUInt32BE(20), b[25]]; // ancho, alto y tipo de color (2 = sin alfa)
  };
  it('el manifiesto apunta a archivos que existen y miden lo que dice', () => {
    const { icons } = manifestFor(loadBrand('brand.config.json'));
    for (const i of icons) expect(size(i.src).slice(0, 2).join('x'), i.src).toBe(i.sizes);
    expect(icons.filter((i) => i.purpose === 'maskable')).toHaveLength(1);
  });
  it('los de index.html también, y el de iPhone es opaco', () => {
    const html = readFileSync('index.html', 'utf8');
    const favicons = [...html.matchAll(/<link rel="icon" href="([^"]+)" type="image\/png" sizes="([^"]+)"/g)];
    expect(favicons).toHaveLength(2);
    for (const [, href, sizes] of favicons) expect(size(href).slice(0, 2).join('x')).toBe(sizes);
    expect(size(html.match(/apple-touch-icon" href="([^"]+)"/)[1])).toEqual([180, 180, 2]);
  });
});
