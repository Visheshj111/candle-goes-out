import { minutesPerHour } from './timer.js';

export const candles = [
  { id: 'pillar', name: 'Classic Pillar', range: [20, 35], width: 128, wick: [54.3, 1.5] },
  { id: 'tealight', name: 'Tiny Tealight', range: [5, 12], width: 172, wick: [51.3, 3.9] },
  { id: 'tall', name: 'Tall Beeswax', range: [40, 65], width: 148, wick: [50.5, 1.7] },
  { id: 'diya', name: 'Diwali Diya', range: [12, 25], width: 202, wick: [51, 14] },
  { id: 'christmas', name: 'Christmas Glow', range: [25, 45], width: 174, wick: [50.6, 1.6] },
  { id: 'cat', name: 'Sleepy Cat', range: [15, 30], width: 147, wick: [48.5, 1.9] },
  { id: 'amber', name: 'Amber Jar', range: [60, 120], width: 188, wick: [49.6, 8], container: true },
  { id: 'hearth', name: 'Hearth Bowl', range: [180, 300], width: 220, wick: [49.8, 6.1], container: true },
  { id: 'moonstone', name: 'Moonstone Pillar', range: [360, 540], width: 160, wick: [50.7, 0.8] },
  { id: 'cathedral', name: 'Cathedral Pillar', range: [600, 900], width: 155, wick: [51.3, 0.7] },
];

export const candleImage = (id) => `/candles/${id}.webp`;

export function mysteryMinutes(candle, random = Math.random) {
  const [minimum, maximum] = candle.range;
  return minimum + Math.floor(random() * (maximum - minimum + 1));
}

export function formatMysteryRange([minimum, maximum]) {
  if (minimum >= minutesPerHour && minimum % minutesPerHour === 0 && maximum % minutesPerHour === 0) {
    return `${minimum / minutesPerHour}–${maximum / minutesPerHour} hr`;
  }
  return `${minimum}–${maximum} min`;
}
