import "./style.css";

const TARGET_CARROTS = 5;
const canvas = document.querySelector(".webgl");
const cover = document.querySelector("#ice-cover");
const startButton = document.querySelector("#start-button");
const hud = document.querySelector("#hud");
const score = document.querySelector(".score");
const scoreValue = document.querySelector("#score-value");
const pointsValue = document.querySelector("#points-value");
const comboValue = document.querySelector("#combo-value");
const scoreBurst = document.querySelector("#score-burst");
const ghost = document.querySelector("#ghost-demo");
const result = document.querySelector("#result");
const finalScore = document.querySelector("#final-score");
const resultDetail = document.querySelector("#result-detail");
const restartButton = document.querySelector("#restart-button");
const rankButton = document.querySelector("#rank-button");
const leaderboard = document.querySelector("#leaderboard");
const rankClose = document.querySelector("#rank-close");
const rankList = document.querySelector("#rank-list");
const champion = document.querySelector("#champion");
const baseline = new URLSearchParams(location.search).get("baseline") === "1";
const A = window.Aigram;

let game;
let loading = false;
let carrots = 0;
let points = 0;
let combo = 0;
let bestCombo = 0;
let lastCollectAt = 0;
let leaderboardRows = [];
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

function showScoreBurst(gain, jumped) {
  scoreBurst.textContent = `${jumped ? "AIR · " : ""}+${gain}${combo > 1 ? ` · ×${combo}` : ""}`;
  scoreBurst.classList.remove("is-showing");
  void scoreBurst.offsetWidth;
  scoreBurst.classList.add("is-showing");
}

function onCarrot(context = {}) {
  const now = performance.now();
  const gapSeconds = lastCollectAt ? (now - lastCollectAt) / 1000 : 6;
  combo = gapSeconds <= 4.8 ? combo + 1 : 1;
  bestCombo = Math.max(bestCombo, combo);
  lastCollectAt = now;
  const quickBonus = Math.max(0, Math.round((6 - gapSeconds) * 42));
  const airBonus = context.isJumping ? 120 : 0;
  const multiplier = 1 + Math.min(4, combo - 1) * 0.2;
  const gain = Math.round((100 + quickBonus + airBonus) * multiplier);
  points += gain;
  carrots += 1;
  scoreValue.textContent = `${carrots} / ${TARGET_CARROTS}`;
  pointsValue.textContent = String(points);
  comboValue.textContent = `×${combo}`;
  comboValue.hidden = combo < 2;
  score.classList.remove("is-hit");
  void score.offsetWidth;
  score.classList.add("is-hit");
  showScoreBurst(gain, context.isJumping);
  playCollect();
  return carrots >= TARGET_CARROTS;
}

function finishRound() {
  tone(330, 0.32, 0);
  tone(495, 0.30, 0.08);
  tone(660, 0.28, 0.16);
  tone(990, 0.24, 0.24);
  finalScore.textContent = String(points);
  resultDetail.textContent = `5 CARROTS · BEST COMBO ×${bestCombo}`;
  submitScore(points);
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
        lastCollectAt = performance.now();
        if (!baseline) setTimeout(runGhostDemo, 900);
        window.__SB_QA__ = {
          get game() { return game; },
          get carrots() { return carrots; },
          collect() {
            if (!game?.carrot || !game?.rabbit) return;
            const before = carrots;
            game.rabbit.position.set(
              game.carrot.position.x + 1.45,
              0,
              game.carrot.position.z
            );
            game.heroSpeed.set(0, 0);
            const planarDistance = Math.hypot(
              game.rabbit.position.x - game.carrot.position.x,
              game.rabbit.position.z - game.carrot.position.z
            );
            const rabbitY = game.rabbit.position.y;
            const carrotY = game.carrot.position.y;
            game.testCollision();
            return { before, after: carrots, rabbitY, carrotY, planarDistance };
          },
          jump() { game?.jump(); },
          target(x, y) { game?.setTargetFromClient(x, y); }
        };
      },
      onFirstInteraction,
      canCollect: () => interacted || baseline,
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
  points = 0;
  combo = 0;
  bestCombo = 0;
  lastCollectAt = performance.now();
  interacted = false;
  scoreValue.textContent = `0 / ${TARGET_CARROTS}`;
  pointsValue.textContent = "0";
  comboValue.hidden = true;
  result.hidden = true;
  leaderboard.classList.remove("is-showing");
  game?.resetRound();
  setTimeout(runGhostDemo, 700);
}

startButton.addEventListener("click", start);
restartButton.addEventListener("click", restart);
rankButton.addEventListener("click", openLeaderboard);
rankClose.addEventListener("click", () => leaderboard.classList.remove("is-showing"));
champion.addEventListener("click", openLeaderboard);

function unwrapRows(response) {
  const data = Array.isArray(response) ? response : response?.data;
  return Array.isArray(data)
    ? data.map((row) => ({
      ...row,
      rank: Number(row.rank) || 0,
      score: Number(row.score) || 0
    }))
    : [];
}

function makeAvatar(row) {
  const avatar = document.createElement("span");
  avatar.className = "sb-avatar";
  if (row.head_url) {
    const image = document.createElement("img");
    image.src = row.head_url;
    image.alt = "";
    image.draggable = false;
    image.onerror = () => {
      avatar.textContent = (row.user_name || "?").trim().charAt(0).toUpperCase() || "?";
    };
    avatar.appendChild(image);
  } else {
    avatar.textContent = (row.user_name || "?").trim().charAt(0).toUpperCase() || "?";
  }
  return avatar;
}

function makeRankRow(row) {
  const isMe = String(row.user_id) === String(A?.telegramId);
  const item = document.createElement(isMe ? "div" : "button");
  if (!isMe) item.type = "button";
  item.className = `sb-rank-row${isMe ? " sb-rank-row--me" : ""}`;
  const rank = document.createElement("b");
  rank.textContent = `#${row.rank || "—"}`;
  const name = document.createElement("span");
  name.className = "sb-rank-row__name";
  name.textContent = isMe ? "你" : (row.user_name || "?");
  const value = document.createElement("strong");
  value.textContent = String(row.score);
  item.append(rank, makeAvatar(row), name, value);
  if (!isMe) {
    item.addEventListener("click", () => {
      if (A?.isInAigram) A.openAigramProfile(row.user_id);
    });
  }
  return item;
}

function renderLeaderboard() {
  rankList.innerHTML = "";
  if (!A?.canRank) {
    const box = document.createElement("div");
    box.className = "sb-rank-download";
    const text = document.createElement("p");
    text.textContent = "在 AlterU 中打开即可记录积分并查看排行榜。";
    const link = document.createElement("a");
    link.href = "https://alteru.app";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "下载 AlterU";
    box.append(text, link);
    rankList.appendChild(box);
    return;
  }
  if (!leaderboardRows.length) {
    const empty = document.createElement("p");
    empty.className = "sb-rank-empty";
    empty.textContent = "还没有人留下冰上纪录";
    rankList.appendChild(empty);
    return;
  }
  leaderboardRows.forEach((row) => rankList.appendChild(makeRankRow(row)));
}

function renderChampion() {
  if (!A?.canRank) {
    champion.hidden = true;
    return;
  }
  champion.hidden = false;
  champion.innerHTML = "";
  const top = leaderboardRows[0];
  if (!top) {
    champion.textContent = "排行榜";
    return;
  }
  const name = document.createElement("span");
  name.textContent = String(top.user_id) === String(A.telegramId)
    ? "你"
    : (top.user_name || "?");
  const value = document.createElement("strong");
  value.textContent = String(top.score);
  champion.append(makeAvatar(top), name, value);
}

async function refreshLeaderboard() {
  if (!A?.canRank) return;
  try {
    leaderboardRows = unwrapRows(await A.callAigramAPI(
      `/note/aigram/ai/game/rank/score/list/by/session_id?session_id=${encodeURIComponent(A.gameUuid)}`,
      "GET"
    )).sort((a, b) => a.rank - b.rank);
    renderChampion();
    if (leaderboard.classList.contains("is-showing")) renderLeaderboard();
  } catch {
    // Ranking is optional and must never block the game.
  }
}

async function submitScore(value) {
  if (!A?.canRank || value <= 0) return;
  try {
    await A.callAigramAPI("/note/aigram/ai/game/rank/score/save", "POST", {
      session_id: A.gameUuid,
      score: Math.round(value)
    });
    window.setTimeout(refreshLeaderboard, 700);
  } catch {
    // The result remains visible if the platform request fails.
  }
}

function openLeaderboard() {
  renderLeaderboard();
  leaderboard.classList.add("is-showing");
  if (A?.canRank) refreshLeaderboard();
}

const visibilityObserver = new IntersectionObserver(([entry]) => {
  if (game) game.setRunning(entry.isIntersecting && !document.hidden);
}, { threshold: 0.05 });
visibilityObserver.observe(document.querySelector("#app"));

window.addEventListener("pagehide", () => game?.setRunning(false));
window.addEventListener("pageshow", () => game?.setRunning(!document.hidden));

refreshLeaderboard();

if (baseline) start();
