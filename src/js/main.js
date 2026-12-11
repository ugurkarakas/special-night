import '../scss/main.scss';
import { createRing, DRAW } from './ring.js';
import { createRenderer } from './renderer.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const hud = {
  time: $('hud-time'), rotation: $('hud-rotation'), glints: $('hud-glints'),
  letters: $('hud-letters'), clock: $('hud-clock'), countdown: $('hud-countdown'),
};

const QUESTION = 'Benimle evlenir misin?';
const ANSWER = 'Ebru & Uğur ♡';         // typed in place of the question after "evet"
const ASK_AT = DRAW[1] + 0.8;           // once the ring is fully drawn
const TYPE_SPEED = 12;                  // letters per second
const question = $('question');
const answers = $('answers');

const ring = createRing();
const renderer = createRenderer(canvas);

// ---------- fireworks ----------

let showUntil = 0;
let nextBurst = 0;
let burstEvery = 400;
function celebrate(ms, every) {
  showUntil = Math.max(showUntil, performance.now() + ms);
  burstEvery = every;
  nextBurst = 0;
}

// ---------- Paris clock and the countdown to 2027 ----------

const clockFmt = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
});
// Midnight in Paris is 23:00 UTC on 31 December (Paris is UTC+1 in winter).
// Open the page with #gece-yarisi to rehearse it: midnight comes 15 seconds after loading.
const NEW_YEAR = location.hash === '#gece-yarisi' ? Date.now() + 15000 : Date.UTC(2026, 11, 31, 23, 0, 0);
let lastTick = Date.now();
const pad = (n) => String(n).padStart(2, '0');

function tick() {
  const now = Date.now();
  const p = Object.fromEntries(clockFmt.formatToParts(new Date(now)).map((x) => [x.type, x.value]));
  hud.clock.textContent = `${p.day}.${p.month}.${p.year} · ${p.hour}:${p.minute}:${p.second}`;
  hud.clock.dateTime = new Date(now).toISOString();

  const left = Math.ceil((NEW_YEAR - now) / 1000);
  if (left > 0) {
    const d = Math.floor(left / 86400), h = Math.floor((left % 86400) / 3600);
    const m = Math.floor((left % 3600) / 60), s = left % 60;
    hud.countdown.textContent = `yeni yıla ${d ? `${d}g ` : ''}${pad(h)}:${pad(m)}:${pad(s)}`;
    hud.countdown.classList.toggle('is-close', left <= 60);
  } else {
    hud.countdown.textContent = 'mutlu yıllar · 2027 ✦';
    hud.countdown.classList.remove('is-close');
  }
  if (lastTick < NEW_YEAR && now >= NEW_YEAR) celebrate(18000, 260);   // it just turned midnight
  lastTick = now;
}
tick();
setInterval(tick, 250);

// ---------- music and the start tap ----------

// The music is cut so that its lift lands exactly when the stone completes.
// Browsers only play sound after a tap, so the scene waits for one; the audio clock then
// drives the animation, so they stay in sync even if the track starts a little late.
const music = new Audio(`${import.meta.env.BASE_URL}music/love-story.mp3`);
music.preload = 'auto';
const startHint = $('start');

let started = false;
let start = 0;
let followMusic = false;

function begin() {
  if (started) return;
  started = true;
  startHint.classList.add('is-hidden');
  start = performance.now();
  music.currentTime = 0;
  music.play().then(() => { followMusic = true; }).catch(() => { followMusic = false; });
}
music.addEventListener('ended', () => {
  start = performance.now() - music.duration * 1000;   // carry on silently from where it ended
  followMusic = false;
});

function sceneTime(ms) {
  if (!started) return 0;
  if (followMusic && !music.paused) return music.currentTime;
  return (ms - start) / 1000;
}

startHint.addEventListener('click', begin);
window.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') begin(); });

// ---------- "evet" ----------

let t = 0;
let saidYesAt = Infinity;               // in scene time
answers.addEventListener('click', (e) => {
  if (!e.target.closest('button') || saidYesAt < Infinity) return;
  saidYesAt = t;
  answers.classList.remove('is-shown');
  renderer.blush();
  celebrate(7000, 330);
  setTimeout(() => celebrate(25000, 1300), 7000);        // then a calmer show for a while
  navigator.vibrate?.([60, 40, 120]);
});

// ---------- layout ----------

const place = () => {
  const y = renderer.underRingY;
  question.style.top = `${y}px`;
  answers.style.top = `${y + question.offsetHeight / 2 + 22}px`;
};
const onResize = () => { renderer.resize(); place(); };
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', onResize);
window.visualViewport?.addEventListener('resize', onResize);

// ---------- the loop ----------

// types `text` in from scene time `from`; returns seconds since it finished, or -1
function typeInto(text, from) {
  const typed = Math.max(0, Math.floor((t - from) * TYPE_SPEED));
  const shown = text.slice(0, typed);
  if (question.dataset.text !== shown) { question.dataset.text = shown; question.textContent = shown; }
  question.classList.toggle('is-typing', typed > 0 && typed < text.length + 12);
  question.classList.toggle('is-done', typed >= text.length);
  return typed >= text.length ? t - from - text.length / TYPE_SPEED : -1;
}

function frame(ms) {
  t = sceneTime(ms);
  ring.update(t);
  place();
  const { glints, letters } = renderer.draw(ring, t);

  if (ms < showUntil && ms >= nextBurst) {
    renderer.burst();
    nextBurst = ms + burstEvery * (0.6 + Math.random() * 0.8);
  }

  const deg = ((((ring.angle * 180) / Math.PI) % 360) + 360) % 360;
  hud.time.textContent = `t ${t.toFixed(2).padStart(5, '0')}s`;
  hud.rotation.textContent = `${deg.toFixed(2).padStart(6, '0')}°`;
  hud.glints.textContent = glints;
  hud.letters.textContent = letters.toLocaleString('en-US');

  if (saidYesAt === Infinity) {
    answers.classList.toggle('is-shown', typeInto(QUESTION, ASK_AT) > 0.6);
  } else {
    typeInto(ANSWER, saidYesAt + 0.8);
  }
  requestAnimationFrame(frame);
}
place();
requestAnimationFrame(frame);
