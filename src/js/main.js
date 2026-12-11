import '../scss/main.scss';
import { createRing, DRAW } from './ring.js';
import { createRenderer } from './renderer.js';

const canvas = document.getElementById('stage');
const hud = {
  time: document.getElementById('hud-time'),
  rotation: document.getElementById('hud-rotation'),
  glints: document.getElementById('hud-glints'),
  letters: document.getElementById('hud-letters'),
};

const QUESTION = 'Benimle evlenir misin?';
const question = document.getElementById('question');
const ASK_AT = DRAW[1] + 0.8;          // once the ring is fully drawn
const TYPE_SPEED = 12;                 // letters per second

// live date and time, always in Paris time (Europe/Paris), whatever the device's zone
const clock = document.getElementById('hud-clock');
const clockFmt = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
});
const tick = () => {
  const now = new Date();
  const p = Object.fromEntries(clockFmt.formatToParts(now).map((x) => [x.type, x.value]));
  clock.textContent = `${p.day}.${p.month}.${p.year} · ${p.hour}:${p.minute}:${p.second}`;
  clock.dateTime = now.toISOString();
};
tick();
setInterval(tick, 1000);

const ring = createRing();
const renderer = createRenderer(canvas);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let start = performance.now() - (reduced ? 6000 : 0);
const restart = () => { start = performance.now(); };

canvas.addEventListener('click', restart);
window.addEventListener('keydown', (e) => { if (e.key === 'r' || e.key === ' ') restart(); });
const placeQuestion = () => { question.style.top = `${renderer.underRingY}px`; };
window.addEventListener('resize', () => { renderer.resize(); placeQuestion(); });
placeQuestion();

function frame(now) {
  const t = (now - start) / 1000;
  ring.update(t);
  const { glints, letters } = renderer.draw(ring, t);

  const deg = ((ring.angle * 180) / Math.PI) % 360;
  hud.time.textContent = `t ${t.toFixed(2).padStart(5, '0')}s`;
  hud.rotation.textContent = `${deg.toFixed(2).padStart(6, '0')}°`;
  hud.glints.textContent = glints;
  hud.letters.textContent = letters.toLocaleString('en-US');

  // the question types itself in under the ring
  const typed = Math.max(0, Math.floor((t - ASK_AT) * TYPE_SPEED));
  const text = QUESTION.slice(0, typed);
  if (question.dataset.text !== text) { question.dataset.text = text; question.textContent = text; }
  question.classList.toggle('is-typing', typed > 0 && typed < QUESTION.length + 12);
  question.classList.toggle('is-done', typed >= QUESTION.length);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
