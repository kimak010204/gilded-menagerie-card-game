// render.js — draws the whole stage from state: duelist bars, the intent
// banner, three lanes with power totals and chain notes, and the player's
// hand. Also builds the title / win / loss overlays and confetti bursts.
"use strict";

const $ = (id) => document.getElementById(id);

function cardElement(cardId, options) {
  const card = cardById(cardId);
  const fam = FAMILIES[card.family];
  const el = document.createElement("div");
  el.className = `card fam-${card.family}` + (options.mini ? " mini" : "") +
                 (options.hand ? " hand-card" : "") +
                 (options.justPlayed ? " just-played" : "") +
                 (options.dealt ? " dealt" : "");
  if (options.dealt) el.style.animationDelay = `${options.dealtDelay || 0}ms`;
  const keyword = KEYWORD_LABEL[card.keyword];
  el.innerHTML =
    `<div class="art">${beastArtSvg(card)}</div><div class="shade"></div>` +
    `<div class="cost" title="Energy cost">${card.cost}</div>` +
    `<div class="suit" title="${fam.label} family">${fam.suit}</div>` +
    `<div class="card-name">${card.name}</div>` +
    (options.keyHint ? `<div class="key-hint">${options.keyHint}</div>` : "") +
    (keyword ? `<div class="keyword">${keyword}</div>` : "") +
    (options.mini ? `<div class="fam-label">${fam.label}</div>` : "") +
    `<div class="rules">${card.rules}</div>` +
    (options.vigor ? `<div class="vigor" title="Clashes left on stage">${"\u25CF".repeat(options.vigor)}${"\u25CB".repeat(2 - options.vigor)}</div>` : "") +
    `<div class="power" title="Power">${options.power != null ? options.power : card.power}</div>`;
  el.title = `${card.name} — ${fam.label}, cost ${card.cost}, power ${card.power}. ${card.rules}`;
  return el;
}

function renderBars(state) {
  $("maestro-life").textContent = Math.max(0, state.maestro.life);
  $("player-life").textContent = Math.max(0, state.player.life);
  $("maestro-deck").textContent = `deck ${state.maestro.deck.length} · hand ${state.maestro.hand.length}`;
  $("player-deck").textContent = `deck ${state.player.deck.length}`;
  $("round-label").textContent = `ROUND ${Math.min(state.round, LAST_ROUND)} / ${LAST_ROUND}`;
  $("phase-label").textContent =
    state.phase === "player" ? "Your move — then lanes clash" :
    state.phase === "clash" ? "The lanes clash!" :
    state.phase === "over" ? "The duel is decided" : "The menagerie awaits";
  const hand = $("maestro-hand");
  hand.innerHTML = "";
  state.maestro.hand.forEach(() => {
    const back = document.createElement("div");
    back.className = "card-back";
    hand.appendChild(back);
  });
  $("intent-banner").innerHTML =
    `<span class="intent-tag">\u26A0 MAESTRO'S INTENT — READ &amp; COUNTER</span>` + intentText(state);
  const gems = [];
  for (let i = 0; i < state.player.energyMax; i++)
    gems.push(`<span class="${i < state.player.energy ? "gem-on" : "gem-off"}">\u25C6</span>`);
  $("energy-row").innerHTML = gems.join("") +
    `<span class="energy-num">energy ${state.player.energy}/${state.player.energyMax}</span>`;
  $("log-strip").textContent = state.log;
  $("end-turn").disabled = state.phase !== "player";
}

function renderLanes(state, handlers) {
  const wrap = $("lanes");
  wrap.innerHTML = "";
  LANES.forEach((lane, laneIndex) => {
    const fam = FAMILIES[lane.affinity];
    const el = document.createElement("section");
    el.className = "lane" + (state.selected >= 0 && canPlay(state, state.selected, laneIndex) ? " targetable" : "") +
                   (state.intent && state.intent.laneIndex === laneIndex ? " threatened" : "");
    el.dataset.lane = laneIndex;
    const youTotal = laneTotal(state, laneIndex, "player");
    const foeTotal = laneTotal(state, laneIndex, "maestro");
    const chains = [...chainFamilies(state, laneIndex, "player").map((f) => `your ${FAMILIES[f].label} chain +1`),
                    ...chainFamilies(state, laneIndex, "maestro").map((f) => `his ${FAMILIES[f].label} chain +1`)];
    el.innerHTML =
      `<div class="lane-head"><span class="lane-name" style="color:${fam.color}">${lane.icon} ${lane.name}</span>` +
      `<span class="lane-affinity">${fam.suit} ${fam.label} beasts +1 here</span></div>` +
      `<div class="lane-row" data-row="maestro"></div>` +
      `<div class="lane-vs"><span class="power-total power-foe">${foeTotal}</span>` +
      `<span class="vs-badge">\u2694 CLASH \u2694</span>` +
      `<span class="power-total power-you">${youTotal}</span></div>` +
      `<div class="chain-note">${chains.length ? "\u26D3 " + chains.join(" · ") : ""}</div>` +
      `<div class="lane-row" data-row="player"></div>`;
    for (const who of ["maestro", "player"]) {
      const row = el.querySelector(`[data-row="${who}"]`);
      const beasts = state.lanes[laneIndex][who];
      beasts.forEach((beast) => row.appendChild(cardElement(beast.cardId, {
        mini: true, vigor: beast.vigor, justPlayed: beast.justPlayed,
        power: beastPower(state, laneIndex, beast),
      })));
      for (let i = beasts.length; i < MAX_LANE_BEASTS; i++) {
        const slot = document.createElement("div");
        slot.className = "empty-slot"; slot.textContent = "+";
        row.appendChild(slot);
      }
    }
    el.addEventListener("click", () => handlers.onLane(laneIndex));
    wrap.appendChild(el);
  });
}

function renderHand(state, handlers, dealtFresh) {
  const hand = $("player-hand");
  hand.innerHTML = "";
  state.player.hand.forEach((cardId, index) => {
    const card = cardById(cardId);
    const el = cardElement(cardId, { hand: true, keyHint: index + 1,
      dealt: dealtFresh, dealtDelay: index * 90 });
    if (card.cost > state.player.energy || state.phase !== "player")
      el.classList.add("unaffordable");
    if (index === state.selected) el.classList.add("selected");
    el.addEventListener("click", (event) => { event.stopPropagation(); handlers.onCard(index); });
    hand.appendChild(el);
  });
}

function renderAll(state, handlers, dealtFresh) {
  renderBars(state);
  renderLanes(state, handlers);
  renderHand(state, handlers, dealtFresh);
}

// --- overlays -------------------------------------------------------------
function fanOfCards(ids) {
  const fan = document.createElement("div");
  fan.className = "fan";
  ids.forEach((id, i) => {
    const el = cardElement(id, {});
    el.style.transform = `rotate(${(i - (ids.length - 1) / 2) * 7}deg) translateY(${Math.abs(i - (ids.length - 1) / 2) * 9}px)`;
    fan.appendChild(el);
  });
  return fan;
}

function showTitle(state, onPlay) {
  const overlay = $("overlay");
  overlay.className = ""; overlay.hidden = false;
  overlay.innerHTML =
    `<div class="kicker">A CLOCKWORK BEAST CARD DUEL</div>` +
    `<h1>THE <span class="gold">GILDED</span><br>MENAGERIE</h1>` +
    `<div class="tagline">Out-play Maestro Vellum across three lanes — he shows his next beast. Counter it.</div>`;
  overlay.appendChild(fanOfCards(["iron-stag", "orchid-serpent", "eclipse-dragon", "scarlet-lion", "brass-owl"]));
  const howto = document.createElement("div");
  howto.className = "howto";
  howto.innerHTML =
    `<div><b>1 · PLAY BEASTS</b>Spend energy to stage beasts in 3 lanes. Lane families give +1; same-family chains add more.</div>` +
    `<div><b>2 · READ HIS INTENT</b>The Maestro telegraphs his next beast and lane face-up. Block it, outbid it, or strike elsewhere.</div>` +
    `<div><b>3 · WIN THE CLASH</b>Each round lanes clash: higher power deals the difference. Guard, Swift, Siphon and Echo bend the math.</div>`;
  overlay.appendChild(howto);
  const button = document.createElement("button");
  button.className = "big-button"; button.textContent = "RAISE THE CURTAIN \u25B6";
  button.addEventListener("click", onPlay);
  overlay.appendChild(button);
}

function showEnd(state, onRestart) {
  const overlay = $("overlay");
  const won = state.winner === "player";
  overlay.className = won ? "" : "loss"; overlay.hidden = false;
  overlay.innerHTML = won
    ? `<div class="trophy bowing">\uD83C\uDFC6</div><div class="kicker">THE FINAL BOW</div>` +
      `<h1>THE MENAGERIE<br><span class="gold">BOWS TO YOU</span></h1>` +
      `<div class="tagline">Maestro Vellum tips his hat. The clockwork beasts are yours.</div>`
    : `<div class="trophy">\uD83C\uDFA9</div><div class="kicker">THE CURTAIN FALLS</div>` +
      `<h1>MAESTRO VELLUM<br><span class="gold">TAKES THE STAGE</span></h1>` +
      `<div class="tagline">His beasts bow in perfect unison. Study his intent — and return.</div>`;
  const stats = document.createElement("div");
  stats.className = "final-stats";
  stats.innerHTML =
    `Final life — You <b>${Math.max(0, state.player.life)}</b> · Maestro <b>${Math.max(0, state.maestro.life)}</b><br>` +
    `Rounds ${Math.min(state.round, LAST_ROUND)} · Beasts staged ${state.stats.played} · ` +
    `Lanes won ${state.stats.lanesWon} · Damage dealt ${state.stats.damageDealt}`;
  overlay.appendChild(stats);
  overlay.appendChild(fanOfCards(won ? ["eclipse-dragon", "scarlet-lion", "grand-orrery"]
                                     : ["duchess-viper", "crimson-wolf", "moon-raven"]));
  const button = document.createElement("button");
  button.className = "big-button"; button.textContent = won ? "ENCORE \u25B6" : "TRY AGAIN \u25B6";
  button.addEventListener("click", onRestart);
  overlay.appendChild(button);
  if (won) confettiBurst();
}

function hideOverlay() { $("overlay").hidden = true; }

// --- confetti on the fx canvas ---------------------------------------------
function confettiBurst() {
  const canvas = $("fx-canvas"), ctx = canvas.getContext("2d");
  const colors = ["#e9b64f", "#4fe0a5", "#ff8fa0", "#b79cff", "#57d9ff", "#fff3d6"];
  const parts = Array.from({ length: 240 }, () => ({
    x: 640 + (Math.random() - 0.5) * 500, y: 300 + (Math.random() - 0.5) * 120,
    vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 10 - 3,
    w: 6 + Math.random() * 7, h: 4 + Math.random() * 6,
    rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
  const started = performance.now();
  (function frame(now) {
    const t = (now - started) / 1000;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.32; p.rot += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, 1 - t / 3.2);
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    if (t < 3.4) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  })(started);
}

function shakeElement(id) {
  const el = $(id);
  el.classList.remove("shaking"); void el.offsetWidth; el.classList.add("shaking");
}
