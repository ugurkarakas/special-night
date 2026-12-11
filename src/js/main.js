import '../scss/main.scss';
import { createRing } from './ring.js';
import { createRenderer } from './renderer.js';

const canvas = document.getElementById('stage');
const hud = {
  time: document.getElementById('hud-time'),
  rotation: document.getElementById('hud-rotation'),
  glints: document.getElementById('hud-glints'),
  letters: document.getElementById('hud-letters'),
};

const ring = createRing();
const renderer = createRenderer(canvas);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let start = performance.now() - (reduced ? 6000 : 0);
const restart = () => { start = performance.now(); };

canvas.addEventListener('click', restart);
window.addEventListener('keydown', (e) => { if (e.key === 'r' || e.key === ' ') restart(); });
window.addEventListener('resize', () => renderer.resize());

function frame(now) {
  const t = (now - start) / 1000;
  ring.update(t);
  const { glints, letters } = renderer.draw(ring, t);

  const deg = ((ring.angle * 180) / Math.PI) % 360;
  hud.time.textContent = `t ${t.toFixed(2).padStart(5, '0')}s`;
  hud.rotation.textContent = `${deg.toFixed(2).padStart(6, '0')}°`;
  hud.glints.textContent = glints;
  hud.letters.textContent = letters.toLocaleString('en-US');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
