/* ── CogniCheck test.js ───────────────────────────────────────── */

"use strict";

// ── state ────────────────────────────────────────────────────────
const STATE = {
  step: 1,        // current test step 1=memory, 2=speech, 3=eye
  scores: { memory: null, speech: null, eye: null },
  pairs: [],
  answers: {},
  currentQ: 0,
  studyTimerID: null,
};

// ── word pairs ────────────────────────────────────────────────────
const PAIRS = [
  ["ocean",  "piano"],
  ["fire",   "clock"],
  ["apple",  "mountain"],
  ["river",  "candle"],
  ["bridge", "falcon"],
  ["storm",  "lantern"],
];

// ── speech prompts ─────────────────────────────────────────────────
const PROMPTS = [
  "Describe a memorable experience from your childhood in as much detail as you can remember.",
  "If you could visit any place in the world, where would you go and why?",
  "Describe your morning routine and how it affects the rest of your day.",
];

// ── helpers ───────────────────────────────────────────────────────
const $  = id => document.getElementById(id);
const qs = sel => document.querySelector(sel);

function showPhase(id) {
  document.querySelectorAll(".phase").forEach(p => p.classList.remove("active"));
  const el = $(id);
  if (el) { el.classList.add("active"); void el.offsetWidth; }
}

function updateGlobalProgress(pct, stepLabel) {
  $("global-bar").style.width = pct + "%";
  $("step-label").textContent  = stepLabel;
}

function setDots(active, done) {
  [1,2,3].forEach(i => {
    $("dot"+i).className = "step-dot";
    if (i <  active) $("dot"+i).className += " done";
    if (i === active) $("dot"+i).className += " active";
  });
}

function countdown(n, cb) {
  const overlay = $("countdown-overlay");
  const numEl   = $("countdown-number");
  overlay.classList.remove("hidden");
  numEl.textContent = n;

  const id = setInterval(() => {
    n--;
    if (n <= 0) {
      clearInterval(id);
      overlay.classList.add("hidden");
      cb();
    } else {
      numEl.textContent = n;
    }
  }, 1000);
}

// ── ❶ MEMORY: study phase ─────────────────────────────────────────
function initStudy() {
  STATE.pairs = PAIRS.slice();

  // render pairs
  const container = $("pairs-display");
  container.innerHTML = STATE.pairs.map(([a, b]) =>
    `<div class="pair-row">
      <div class="pair-word">${a}</div>
      <div class="pair-arrow">→</div>
      <div class="pair-word">${b}</div>
    </div>`
  ).join("");

  // countdown timer
  let t = 20;
  $("study-timer").textContent = t;
  STATE.studyTimerID = setInterval(() => {
    t--;
    $("study-timer").textContent = t;
    if (t <= 0) {
      clearInterval(STATE.studyTimerID);
      startRecall();
    }
  }, 1000);

  $("btn-start-recall").addEventListener("click", () => {
    clearInterval(STATE.studyTimerID);
    startRecall();
  });

  updateGlobalProgress(5, "Test 1 of 3 — Memory");
  setDots(1, 0);
}

// ── ❶ MEMORY: recall phase ────────────────────────────────────────
function startRecall() {
  STATE.currentQ = 0;
  STATE.answers  = {};
  showPhase("phase-recall");
  $("q-total").textContent = STATE.pairs.length;
  updateGlobalProgress(15, "Test 1 of 3 — Memory Recall");
  showQuestion();
}

function showQuestion() {
  const idx  = STATE.currentQ;
  const pair = STATE.pairs[idx];
  const cue  = pair[0];
  const correct = pair[1];

  $("q-num").textContent = idx + 1;

  // build distractors
  const allTargets = STATE.pairs.map(p => p[1]);
  const distractors = allTargets.filter(w => w !== correct)
    .sort(() => Math.random() - .5).slice(0, 3);
  const options = [correct, ...distractors].sort(() => Math.random() - .5);

  $("mcq-container").innerHTML =
    `<div class="mcq-question">
      <h4>What word was paired with <span class="mcq-cue">"${cue}"</span>?</h4>
      <div class="mcq-options" id="opts-${idx}">
        ${options.map(o =>
          `<button class="mcq-option" data-val="${o}">${o}</button>`
        ).join("")}
      </div>
    </div>`;

  // option click
  document.querySelectorAll(".mcq-option").forEach(btn => {
    btn.addEventListener("click", () => {
      const val = btn.getAttribute("data-val");
      STATE.answers[cue] = val;

      // highlight
      document.querySelectorAll(".mcq-option").forEach(b => {
        b.disabled = true;
        if (b.getAttribute("data-val") === correct)  b.classList.add("correct");
        else if (b === btn) b.classList.add("wrong");
      });

      setTimeout(() => {
        STATE.currentQ++;
        if (STATE.currentQ < STATE.pairs.length) {
          showQuestion();
          const pct = 15 + Math.round((STATE.currentQ / STATE.pairs.length) * 20);
          updateGlobalProgress(pct, `Test 1 of 3 — Memory Recall (${STATE.currentQ+1}/${STATE.pairs.length})`);
        } else {
          submitMemory();
        }
      }, 600);
    });
  });
}

async function submitMemory() {
  updateGlobalProgress(35, "Test 1 of 3 — Submitting…");

  const res = await fetch("/memory", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers: STATE.answers, pairs: STATE.pairs })
  });
  const data = await res.json();
  STATE.scores.memory = data.score;

  // transition to speech with countdown
  countdown(3, () => {
    STATE.step = 2;
    initSpeech();
  });
}

// ── ❷ SPEECH ──────────────────────────────────────────────────────
function initSpeech() {
  showPhase("phase-speech");
  updateGlobalProgress(40, "Test 2 of 3 — Verbal Fluency");
  setDots(2, 1);

  // random prompt
  const prompt = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
  $("speech-prompt").textContent = prompt;

  const input = $("speech-input");
  const wc    = $("word-count");

  input.addEventListener("input", () => {
    const words = input.value.trim().split(/\s+/).filter(Boolean).length;
    wc.textContent = words;
  });

  $("btn-submit-speech").addEventListener("click", async () => {
    const text = input.value.trim();
    if (text.length < 5) {
      input.style.borderColor = "var(--high)";
      input.placeholder = "Please type at least a few words!";
      return;
    }

    updateGlobalProgress(65, "Test 2 of 3 — Analysing…");

    const res = await fetch("/speech", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, prompt })
    });
    const data = await res.json();
    STATE.scores.speech = data.score;

    countdown(3, () => {
      STATE.step = 3;
      initEye();
    });
  });
}

// ── ❸ EYE TRACKING (mouse cursor) ─────────────────────────────────
function initEye() {
  showPhase("phase-eye");
  updateGlobalProgress(70, "Test 3 of 3 — Visual Attention");
  setDots(3, 2);

  const canvas = $("eye-canvas");
  const ctx    = canvas.getContext("2d");
  const status = $("eye-status");
  const btn    = $("btn-submit-eye");

  // size canvas
  const W = canvas.offsetWidth;
  const H = canvas.offsetHeight;
  canvas.width  = W;
  canvas.height = H;

  // dot movement
  let dotX = W / 2, dotY = H / 2;
  let cursorX = -200, cursorY = -200;
  let angle = 0;
  let tracking = false;
  let samples  = [];
  let frameID;

  const DOT_R  = 14;
  const SPEED  = 1.4;
  const RX     = W * 0.36;
  const RY     = H * 0.38;

  canvas.addEventListener("mousemove", e => {
    const rect = canvas.getBoundingClientRect();
    cursorX = e.clientX - rect.left;
    cursorY = e.clientY - rect.top;
  });

  canvas.addEventListener("touchmove", e => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    cursorX = e.touches[0].clientX - rect.left;
    cursorY = e.touches[0].clientY - rect.top;
  }, { passive: false });

  function tick() {
    // clear
    ctx.clearRect(0, 0, W, H);

    // grid background
    ctx.strokeStyle = "rgba(42,52,80,.4)";
    ctx.lineWidth   = 1;
    for (let gx = 0; gx <= W; gx += 40) { ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,H); ctx.stroke(); }
    for (let gy = 0; gy <= H; gy += 40) { ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(W,gy); ctx.stroke(); }

    // move dot
    if (tracking) {
      angle += SPEED * Math.PI / 180;
      dotX = W/2 + RX * Math.cos(angle);
      dotY = H/2 + RY * Math.sin(angle);
    }

    // draw trail
    const dx = dotX - cursorX, dy = dotY - cursorY;
    const dist = Math.sqrt(dx*dx + dy*dy);
    ctx.strokeStyle = dist < 40 ? "rgba(79,156,249,.35)" : "rgba(239,68,68,.2)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4,4]);
    ctx.beginPath(); ctx.moveTo(cursorX, cursorY); ctx.lineTo(dotX, dotY); ctx.stroke();
    ctx.setLineDash([]);

    // draw dot
    const grd = ctx.createRadialGradient(dotX, dotY, 0, dotX, dotY, DOT_R);
    grd.addColorStop(0, "#4f9cf9");
    grd.addColorStop(1, "rgba(79,156,249,0)");
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(dotX, dotY, DOT_R, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = "#4f9cf9";
    ctx.lineWidth   = 2.5;
    ctx.stroke();

    // cursor circle
    if (cursorX > 0) {
      ctx.strokeStyle = dist < 40 ? "rgba(34,197,94,.7)" : "rgba(239,68,68,.5)";
      ctx.lineWidth   = 2;
      ctx.beginPath(); ctx.arc(cursorX, cursorY, 10, 0, Math.PI*2); ctx.stroke();
    }

    // sample accuracy
    if (tracking && cursorX > 0) {
      samples.push(dist);
    }

    frameID = requestAnimationFrame(tick);
  }

  // start after 1.5s
  setTimeout(() => {
    tracking = true;
    status.textContent = "Track the dot!";

    // stop after 15s
    setTimeout(() => {
      tracking = false;
      cancelAnimationFrame(frameID);
      finishEye();
    }, 15000);
  }, 1500);

  tick();

  function finishEye() {
    const avgDist = samples.length
      ? samples.reduce((a,b) => a+b, 0) / samples.length
      : 80;

    // convert avg distance → score (lower dist = higher score)
    const maxDist = Math.sqrt(W*W + H*H) / 3;
    const raw = Math.max(0, 100 - (avgDist / maxDist) * 100);
    const score = Math.round(Math.min(98, Math.max(30, raw)));

    STATE.scores.eye = score;
    status.textContent = "✅ Complete!";
    btn.classList.remove("hidden");
    btn.addEventListener("click", () => submitEye(score));
  }
}

async function submitEye(rawScore) {
  updateGlobalProgress(90, "Test 3 of 3 — Submitting…");

  await fetch("/eye", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ raw_score: rawScore })
  });

  showPhase("phase-loading");
  updateGlobalProgress(95, "Analysing…");

  // animate loading bar
  let lp = 0;
  const lid = setInterval(() => {
    lp = Math.min(lp + 4, 100);
    $("loading-bar").style.width = lp + "%";
    if (lp >= 100) clearInterval(lid);
  }, 40);

  setTimeout(() => {
    const { memory, speech, eye } = STATE.scores;
    window.location.href = `/results?memory=${memory}&speech=${speech}&eye=${eye}`;
  }, 2800);
}

// ── bootstrap ─────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", initStudy);
