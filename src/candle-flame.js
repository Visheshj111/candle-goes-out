export function drawFlame(context, x, y, flicker, size = 1) {
  context.save();
  context.translate(x, y);
  context.rotate(flicker * 0.11);
  context.scale(size * (1 - flicker * 0.09), size * (1 + flicker * 0.08));

  const flame = context.createRadialGradient(1, -9, 1, 1, -15, 26);
  flame.addColorStop(0, '#fffce7');
  flame.addColorStop(0.33, '#fff0bd');
  flame.addColorStop(0.65, '#ffbf67');
  flame.addColorStop(1, '#f07435');
  context.fillStyle = flame;
  context.shadowColor = '#ff9146';
  context.shadowBlur = 23 * size;
  context.beginPath();
  context.moveTo(0, 0);
  context.bezierCurveTo(-15, 0, -10, -20, 4, -37);
  context.bezierCurveTo(1, -24, 19, -9, 0, 0);
  context.fill();
  context.restore();
}
