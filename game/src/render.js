// Paints the race: a sunset coast under the loop, the asphalt ribbon with its kerbs and
// chequered start line, six cars told apart by colour and silhouette, sparks, tyre smoke
// and speed streaks. The camera holds the whole loop in frame so the track reads in one
// screenshot; the HUD lives in screen space, off the road.

import { CAR, PALETTE, TRACK_HALF_WIDTH } from './config.js';
import { TRACK } from './track.js';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let view = { scale: 1, ox: 0, oy: 0, w: 1280, h: 720 };

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const scale = Math.min(w / 1700, h / 1080);
    view = { scale, ox: (w - 1600 * scale) / 2, oy: (h - 1000 * scale) / 2 + 8, w, h };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function toScreen(x, y) {
    return { x: view.ox + x * view.scale, y: view.oy + y * view.scale };
  }

  function drawBackground() {
    const { w, h } = view;
    // Sunset sky at the top, grass infield, a sand strip and the sea along the bottom.
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.5);
    sky.addColorStop(0, '#ff9a3d');
    sky.addColorStop(0.5, '#e86a5a');
    sky.addColorStop(1, '#7a4a7e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, h * 0.16, w, h * 0.84);
    // Mown stripes on the infield.
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(0, h * 0.16 + i * h * 0.14, w, h * 0.05);
    }
    // The coast: sand, then sea with a few slow waves.
    const seaTop = view.oy + 920 * view.scale;
    ctx.fillStyle = PALETTE.sand;
    ctx.fillRect(0, seaTop - 26, w, 26);
    const sea = ctx.createLinearGradient(0, seaTop, 0, h);
    sea.addColorStop(0, '#2a7a8c');
    sea.addColorStop(1, '#14425e');
    ctx.fillStyle = sea;
    ctx.fillRect(0, seaTop, w, h - seaTop);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const y = seaTop + 14 + i * 16;
      for (let x = 0; x <= w; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.02 + i * 2) * 3);
      ctx.stroke();
    }
    // Low sun over the sea.
    const sun = toScreen(1380, 880);
    const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 90);
    glow.addColorStop(0, 'rgba(255, 214, 90, 0.95)');
    glow.addColorStop(0.4, 'rgba(255, 150, 60, 0.55)');
    glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 90, 0, TAU);
    ctx.fill();
  }

  function traceCentre() {
    ctx.beginPath();
    const pts = TRACK.points;
    const p0 = toScreen(pts[0].x, pts[0].y);
    ctx.moveTo(p0.x, p0.y);
    for (let i = 1; i < pts.length; i++) {
      const p = toScreen(pts[i].x, pts[i].y);
      ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
  }

  function drawTrack() {
    const s = view.scale;
    // Asphalt ribbon.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    traceCentre();
    ctx.strokeStyle = PALETTE.road;
    ctx.lineWidth = TRACK_HALF_WIDTH * 2 * s;
    ctx.stroke();
    // White edge lines.
    traceCentre();
    ctx.strokeStyle = PALETTE.roadEdge;
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.setLineDash([]);
    ctx.stroke();
    traceCentre();
    ctx.strokeStyle = PALETTE.road;
    ctx.lineWidth = (TRACK_HALF_WIDTH * 2 - 8) * s;
    ctx.stroke();
    // Centre dashes.
    traceCentre();
    ctx.strokeStyle = 'rgba(244, 241, 230, 0.5)';
    ctx.lineWidth = Math.max(2, 2.5 * s);
    ctx.setLineDash([14 * s, 22 * s]);
    ctx.stroke();
    ctx.setLineDash([]);
    // Red-and-white kerbs on the sharp corners.
    const pts = TRACK.points;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].curvature < 0.028) continue;
      const p = pts[i];
      const nx = Math.cos(p.heading + Math.PI / 2);
      const ny = Math.sin(p.heading + Math.PI / 2);
      const side = p.curvature > 0 ? 1 : -1;
      const cx = p.x + nx * side * (TRACK_HALF_WIDTH + 4);
      const cy = p.y + ny * side * (TRACK_HALF_WIDTH + 4);
      const q = toScreen(cx, cy);
      ctx.fillStyle = Math.floor(i / 4) % 2 === 0 ? PALETTE.kerbA : PALETTE.kerbB;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 5 * s, 0, TAU);
      ctx.fill();
    }
    drawStartLine();
  }

  function drawStartLine() {
    const s = view.scale;
    const p = TRACK.points[0];
    const nx = Math.cos(p.heading + Math.PI / 2);
    const ny = Math.sin(p.heading + Math.PI / 2);
    const tx = Math.cos(p.heading);
    const ty = Math.sin(p.heading);
    const rows = 2;
    const cols = 8;
    const cell = (TRACK_HALF_WIDTH * 2) / cols;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const along = (r - 0.5) * 7;
        const across = -TRACK_HALF_WIDTH + c * cell;
        const cx = p.x + tx * along + nx * across;
        const cy = p.y + ty * along + ny * across;
        const q = toScreen(cx, cy);
        ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#f4f1e6';
        ctx.fillRect(q.x - (cell / 2) * s, q.y - 3.5 * s, cell * s + 0.5, 7 * s);
      }
    }
  }

  function drawCar(car) {
    const s = view.scale;
    const p = toScreen(car.x, car.y);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(car.angle + car.slip);
    const l = CAR.length * s;
    const w = CAR.width * s;
    const d = car.driver;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(2, 3, l * 0.55, w * 0.62, 0, 0, TAU);
    ctx.fill();
    // Wheels.
    ctx.fillStyle = '#141414';
    const wy = w * 0.52;
    const wx = l * 0.32;
    ctx.fillRect(-wx - 3, -wy - 2, 7, 4);
    ctx.fillRect(wx - 4, -wy - 2, 7, 4);
    ctx.fillRect(-wx - 3, wy - 2, 7, 4);
    ctx.fillRect(wx - 4, wy - 2, 7, 4);
    // Body by silhouette: gt runs long with a rear wing, coupe is rounded, open is narrow.
    ctx.fillStyle = d.color;
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (d.shape === 'coupe') {
      ctx.ellipse(0, 0, l * 0.52, w * 0.5, 0, 0, TAU);
    } else if (d.shape === 'open') {
      roundRect(-l * 0.46, -w * 0.38, l * 0.92, w * 0.76, w * 0.3);
    } else {
      roundRect(-l * 0.5, -w * 0.5, l, w, w * 0.28);
    }
    ctx.fill();
    ctx.stroke();
    // Cabin and nose stripe.
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.ellipse(-l * 0.06, 0, l * 0.2, w * 0.32, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.fillRect(l * 0.28, -w * 0.12, l * 0.2, w * 0.24);
    // Rear wing on the gt cars.
    if (d.shape === 'gt') {
      ctx.fillStyle = d.dark;
      ctx.fillRect(-l * 0.52, -w * 0.62, 4, w * 1.24);
    }
    // Headlights.
    ctx.fillStyle = '#fff8c9';
    ctx.fillRect(l * 0.46, -w * 0.32, 2.5, 3);
    ctx.fillRect(l * 0.46, w * 0.32 - 3, 2.5, 3);
    ctx.restore();
    // Name tag above the car.
    ctx.font = `600 ${Math.max(10, 11 * s)}px ${'system-ui, sans-serif'}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(d.name.toUpperCase(), p.x, p.y - w * 0.9);
  }

  function roundRect(x, y, w, h, r) {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSparks(car) {
    for (const sp of car.sparks) {
      const p = toScreen(sp.x, sp.y);
      ctx.fillStyle = `rgba(255, 207, 77, ${Math.max(0, sp.life / sp.max)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2, 0, TAU);
      ctx.fill();
    }
  }

  function drawSmoke(car) {
    if (!car.drifting) return;
    const s = view.scale;
    const p = toScreen(car.x - Math.cos(car.angle) * 14, car.y - Math.sin(car.angle) * 14);
    ctx.fillStyle = 'rgba(220, 220, 220, 0.28)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9 * s, 0, TAU);
    ctx.fill();
  }

  function drawSpeedStreaks(player) {
    const speed = Math.abs(player.speed);
    if (speed < 280) return;
    const { w, h } = view;
    const a = (speed - 280) / 120;
    ctx.strokeStyle = `rgba(255,255,255,${0.25 * a})`;
    ctx.lineWidth = 2;
    const dir = player.angle;
    for (let i = 0; i < 10; i++) {
      const t = (i * 97) % 100 / 100;
      const x = ((i * 173) % w) - Math.cos(dir) * 120 * t;
      const y = ((i * 131) % h) - Math.sin(dir) * 120 * t;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(dir) * 46, y + Math.sin(dir) * 46);
      ctx.stroke();
    }
  }

  return {
    resize,
    draw(state) {
      const { w, h } = view;
      ctx.clearRect(0, 0, w, h);
      drawBackground();
      drawTrack();
      for (const car of state.cars) drawSmoke(car);
      for (const car of state.cars) drawCar(car);
      for (const car of state.cars) drawSparks(car);
      drawSpeedStreaks(state.cars[0]);
    },
  };
}
