// Ember Isle: the day and the night. One day is 90 seconds: a long bright day
// to gather, a short dusk to finish building, a long dark night when the wolves
// come, and a pale dawn that starts the next day. Rain comes and goes.
import { CONFIG } from './config.js';

export function makeWeather(seed) {
  return {
    rain: 0,
    rainTarget: 0,
    nextRainAt: 25 + (seed % 20),
    flicker: 0,
  };
}

// Fraction of the current day that has passed, 0 at dawn.
export function dayFraction(elapsed) {
  return (elapsed % CONFIG.DAY_LENGTH) / CONFIG.DAY_LENGTH;
}

export function dayNumber(elapsed) {
  return Math.floor(elapsed / CONFIG.DAY_LENGTH) + 1;
}

// 0 = full day, 1 = full night. Dusk and dawn blend between them.
export function darkness(elapsed) {
  const f = dayFraction(elapsed);
  if (f < 0.55) return 0;
  if (f < 0.65) return (f - 0.55) / 0.1;
  if (f < 0.95) return 1;
  return 1 - (f - 0.95) / 0.05;
}

export function isNight(elapsed) {
  return darkness(elapsed) > 0.6;
}

export function phaseName(elapsed) {
  const f = dayFraction(elapsed);
  if (f < 0.55) return 'DAY';
  if (f < 0.65) return 'DUSK';
  if (f < 0.95) return 'NIGHT';
  return 'DAWN';
}

export function updateWeather(weather, elapsed, dt) {
  if (elapsed > weather.nextRainAt) {
    weather.rainTarget = weather.rainTarget > 0.5 ? 0 : 1;
    weather.nextRainAt = elapsed + 18 + Math.random() * 22;
  }
  weather.rain += (weather.rainTarget - weather.rain) * Math.min(1, dt * 0.5);
  weather.flicker += dt;
}

export function clockLabel(elapsed) {
  const f = dayFraction(elapsed);
  // 06:00 at dawn, 24:00 at the next dawn.
  const hour = 6 + f * 18;
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// What the clock is counting down to: nightfall by day, dawn by night.
// Night starts at 0.65 of the day, dawn at 0.95.
export function countdownLabel(elapsed) {
  const f = dayFraction(elapsed);
  const fmt = (secs) => {
    const s = Math.max(0, Math.ceil(secs));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  if (f < 0.65) return `NIGHT IN ${fmt((0.65 - f) * CONFIG.DAY_LENGTH)}`;
  if (f < 0.95) return `DAWN IN ${fmt((0.95 - f) * CONFIG.DAY_LENGTH)}`;
  return 'DAWN';
}
