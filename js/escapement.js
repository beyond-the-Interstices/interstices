// The motion of a Swiss club-tooth lever escapement, shared by the 3D piece above the name and the drawing in the introduction.
// Geometry (Playtner's construction): 15 teeth, pallets spanning 2.5 spaces, lock 1.5 deg, run 0.25 deg, drop 1.5 deg,
// draw 12 deg, fork 10.25 deg bank to bank, lift angle 50 deg. Balance: 220 deg amplitude, 21,600 vph (3 Hz) in a real watch.
// The escape wheel's angle against the fork's angle comes from a contact simulation of the outlines (tools/escapement_data.py).
import { escapement as E } from './escapement-data.js?v=202612102155';
export { E as escapement };

// one full oscillation: real speed is 1/3 s; the site shows it calmer, at 3 s (one ninth), with every phase in proportion
export const PERIOD = { calm: 3, real: 1 / 3, slow: 4 / 3 };
export const AMPLITUDE = 220;   // a gentle but healthy swing (a running watch shows about 200 to 300 deg)
const D2R = Math.PI / 180;

// fork angle (deg) for a balance angle (deg): resting on a banking pin, or carried by the ruby pin in the slot
export function forkAt(th) {
  const half = E.lift / 2;
  if (th > half) return -E.BANK;
  if (th < -half) return E.BANK;
  const a = Math.atan2(-E.rp * Math.sin(th * D2R), E.c - E.rp * Math.cos(th * D2R)) / D2R;
  return Math.max(-E.BANK, Math.min(E.BANK, a));
}
const look = (tab, s) => { const f = s * (tab.length - 1), i = Math.min(tab.length - 2, Math.floor(f)); return tab[i] + (tab[i + 1] - tab[i]) * (f - i); };

// balance theta, fork phi, escape wheel psi (all degrees, counter-clockwise) at time t (s)
export function state(t, speed = 'calm', still = false) {
  const T = PERIOD[speed] || PERIOD.calm;
  const p = still ? 0 : 2 * Math.PI * t / T, cyc = Math.floor(p / (2 * Math.PI)), pm = p - cyc * 2 * Math.PI;
  const th = AMPLITUDE * Math.cos(pm), phi = forkAt(th), s = (phi + E.BANK) / (2 * E.BANK);
  const psi = E.psi0 + 24 * cyc + (pm < Math.PI ? look(E.T1, s) : 12 + look(E.T2, 1 - s));
  return { th, phi, psi };
}

// hairspring: Archimedean, inner end on the collet turns with the balance, outer end held in the stud
export const SPRING = { turns: 13, r0: 6.2, r1: 41, outer: 9 };
export function springAngle(t, th) { return SPRING.outer * D2R - (1 - t) * SPRING.turns * 2 * Math.PI + th * D2R * (1 - t); }
