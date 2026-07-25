import "./style.css";

const TARGET_CARROTS = 5;
const canvas = document.querySelector(".webgl");
const cover = document.querySelector("#ice-cover");
const startButton = document.querySelector("#start-button");
const hud = document.querySelector("#hud");
const score = document.querySelector(".score");
const scoreValue = document.querySelector("#score-value");
const ghost = document.querySelector("#ghost-demo");
const result = document.querySelector("#result");
const restartButton = document.querySelector("#restart-button");
const baseline = new URLSearchParams(location.search).get("baseline") === "1";

let game;
let loading = false;
let carrots = 0;
let interacted = false;
let audioContext;
let ghostTimers = [];

function tone(frequency, duration, delay = 0, endFrequency = frequency) {
  try {
    audioContext ||= new AudioContext();
    const now = audioContext.currentTime + delay;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  } catch {
    // Audio is an enhancement; the visual interaction must never be blocked.
  }
}

function playCollect() {
  [420, 630, 840].forEach((frequency, index) => tone(frequency, 0.07, index * 0.055));
}

function clearGhost() {
  ghost.hidden = true;
  ghostTimers.forEach(clearTimeout);
  ghostTimers = [];
}

function runGhostDemo() {
  if (!game || interacted || baseline) return;
  ghost.hidden = false;
  const sequence = [
    [300, 0.26, 0.65],
    [850, 0.60, 0.42],
    [1500, 0.72, 0.55],
    [1900, 0.72, 0.55, true],
    [2550, 0.38, 0.58]
  ];
  sequence.forEach(([delay, x, y, jump]) => {
    ghostTimers.push(setTimeout(() => {
      if (interacted || !game) return;
      game.setTargetFromClient(innerWidth * x, innerHeight * y);
      if (jump && !game.isJumping) game.jump();
    }, delay));
  });
  ghostTimers.push(setTimeout(() => {
    ghost.hidden = true;
  }, 3100));
}

function onFirstInteraction() {
  if (interacted) return;
  interacted = true;
  clearGhost();
}

function onCarrot() {
  carrots += 1;
  scoreValue.textContent = `${carrots} / ${TARGET_CARROTS}`;
  score.classList.remove("is-hit");
  void score.offsetWidth;
  score.classList.add("is-hit");
  playCollect();
  return carrots >= TARGET_CARROTS;
}

function finishRound() {
  tone(330, 0.32, 0);
  tone(495, 0.30, 0.08);
  tone(660, 0.28, 0.16);
  tone(990, 0.24, 0.24);
  setTimeout(() => {
    result.hidden = false;
  }, 450);
}

async function start() {
  if (loading || game) return;
  loading = true;
  startButton.disabled = true;
  startButton.setAttribute("aria-busy", "true");
  try {
    const { SkatingBunny } = await import("./SkatingBunny.js");
    game = new SkatingBunny({
      canvas,
      onReady() {
        cover.classList.add("is-gone");
        hud.hidden = baseline;
        tone(220, 0.18, 0, 440);
        if (!baseline) setTimeout(runGhostDemo, 900);
        window.__SB_QA__ = {
          get game() { return game; },
          get carrots() { return carrots; },
          collect() {
            if (!game?.carrot || !game?.rabbit) return;
            game.rabbit.position.copy(game.carrot.position);
            game.heroSpeed.set(0, 0);
            game.testCollision();
          },
          jump() { game?.jump(); },
          target(x, y) { game?.setTargetFromClient(x, y); }
        };
      },
      onFirstInteraction,
      onJump: () => tone(180, 0.14, 0, 520),
      onCarrot,
      onCompleteEffect: finishRound,
      onError(error) {
        console.error("Skating Bunny asset load failed", error);
        startButton.disabled = false;
        startButton.removeAttribute("aria-busy");
      }
    });
  } catch (error) {
    console.error("Skating Bunny failed to start", error);
    startButton.disabled = false;
    startButton.removeAttribute("aria-busy");
  } finally {
    loading = false;
  }
}

function restart() {
  carrots = 0;
  interacted = false;
  scoreValue.textContent = `0 / ${TARGET_CARROTS}`;
  result.hidden = true;
  game?.resetRound();
  setTimeout(runGhostDemo, 700);
}

startButton.addEventListener("click", start);
restartButton.addEventListener("click", restart);

const visibilityObserver = new IntersectionObserver(([entry]) => {
  if (game) game.setRunning(entry.isIntersecting && !document.hidden);
}, { threshold: 0.05 });
visibilityObserver.observe(document.querySelector("#app"));

window.addEventListener("pagehide", () => game?.setRunning(false));
window.addEventListener("pageshow", () => game?.setRunning(!document.hidden));

if (baseline) start();
