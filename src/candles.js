export const candles = [
  { id: 'pillar', name: 'Classic Pillar', range: [20, 35], width: 128, wick: [54.3, 1.5] },
  { id: 'tealight', name: 'Tiny Tealight', range: [5, 12], width: 172, wick: [51.3, 3.9] },
  { id: 'tall', name: 'Tall Beeswax', range: [40, 65], width: 148, wick: [50.5, 1.7] },
  { id: 'diya', name: 'Diwali Diya', range: [12, 25], width: 202, wick: [51, 14] },
  { id: 'christmas', name: 'Christmas Glow', range: [25, 45], width: 174, wick: [50.6, 1.6] },
  { id: 'cat', name: 'Sleepy Cat', range: [15, 30], width: 147, wick: [48.5, 1.9] },
];

export const candleImage = (id) => `/candles/${id}.webp`;

export function mysteryMinutes(candle, random = Math.random) {
  const [minimum, maximum] = candle.range;
  return minimum + Math.floor(random() * (maximum - minimum + 1));
}
