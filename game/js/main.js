// main.js — wiring: input (mouse + keyboard), the turn loop with clash
// animation, stage scaling, and deterministic screenshot scenes (?shot=).
"use strict";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
let state = newGame(seed);
let laneCursor = 1;

const handlers = {
  onCard(index) {
    if (state.phase !== "player") return;
    ensureAudio();
    if (cardById(state.player.hand[index]).cost > state.player.energy) { sfx.denied(); return; }
    state.selected = state.selected === index ? -1 : index;
    sfx.pick();
    renderAll(state, handlers);
  },
  onLane(laneIndex) {
    if (state.phase !== "player" || state.selected < 0) return;
    if (!canPlay(state, state.selected, laneIndex)) { sfx.denied(); return; }
    const card = cardById(state.player.hand[state.selected]);
    playCard(state, "player", state.selected, laneIndex);
    state.selected = -1;
    state.log = `You stage ${card.name} in the ${LANES[laneIndex].name}. Energy left: ${state.player.energy}.`;
    sfx.play();
    renderAll(state, handlers);
  },
};

function beginDuel() {
  hideOverlay();
  state.round = 1;
  planMaestroIntent(state);
  startPlayerTurn(state);
  state.log = "Round 1 — stage your beasts, then END TURN to clash. Watch his intent!";
  sfx.deal();
  renderAll(state, handlers, true);
}

function restartDuel() {
  state = newGame((Math.random() * 1e9) | 0);
  beginDuel();
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function endTurn() {
  if (state.phase !== "player") return;
  ensureAudio();
  state.phase = "clash";
  state.selected = -1;
  const played = executeMaestroTurn(state);
  state.log = played.length
    ? `Maestro stages ${played.map((b) => cardById(b.cardId).name).join(" and ")}. The lanes clash!`
    : "The Maestro folds his hands. The lanes clash!";
  if (played.length) sfx.foePlay();
  renderAll(state, handlers);
  await wait(950);
  const events = resolveClash(state);
  sfx.clash();
  if (events.some((e) => e.winner === "maestro" && e.damage > 0)) { sfx.hurt(); shakeElement("player-card"); }
  if (events.some((e) => e.winner === "player" && e.damage > 0)) shakeElement("maestro-card");
  state.log = events.map((e) => e.text).join("  ");
  renderAll(state, handlers);
  await wait(1500);
  state.round += 1;
  if (checkGameOver(state)) {
    renderAll(state, handlers);
    if (state.winner === "player") sfx.win(); else sfx.lose();
    showEnd(state, restartDuel);
    return;
  }
  planMaestroIntent(state);
  startPlayerTurn(state);
  state.log = `Round ${state.round} — energy refilled, two cards drawn. His intent is showing.`;
  sfx.deal();
  renderAll(state, handlers, true);
}

$("end-turn").addEventListener("click", endTurn);
document.addEventListener("keydown", (event) => {
  if (state.phase === "title" && (event.key === "Enter" || event.key === " ")) { beginDuel(); return; }
  if (state.phase === "over" && event.key === "Enter") { restartDuel(); return; }
  if (state.phase !== "player") return;
  if (event.key >= "1" && event.key <= "6") handlers.onCard(Number(event.key) - 1);
  else if (event.key === "ArrowLeft") { laneCursor = Math.max(0, laneCursor - 1); markLaneCursor(); }
  else if (event.key === "ArrowRight") { laneCursor = Math.min(2, laneCursor + 1); markLaneCursor(); }
  else if (event.key === "Enter") handlers.onLane(laneCursor);
  else if (event.key === " ") { event.preventDefault(); endTurn(); }
});

function markLaneCursor() {
  document.querySelectorAll(".lane").forEach((el, i) => {
    el.style.outline = i === laneCursor ? "3px solid #ffd98a" : "";
  });
}

// Scale the fixed 1280x720 stage to fit any desktop window.
function fitStage() {
  const scale = Math.min(innerWidth / 1300, innerHeight / 740);
  $("stage").style.transform = `scale(${scale})`;
}
addEventListener("resize", fitStage);
fitStage();

// --- deterministic screenshot scenes (real renders of the real game) -------
function stageBeast(who, cardId, laneIndex, vigor) {
  const beast = makeBeast(cardId, who);
  beast.vigor = vigor;
  state.lanes[laneIndex][who].push(beast);
}

function shotTable() {
  state.round = 5;
  state.player.life = 16; state.maestro.life = 13;
  state.player.hand = ["fern-cat", "masquerade-cat", "comet-hare", "briar-boar", "eclipse-dragon"];
  state.maestro.hand = ["moon-raven", "velvet-bat", "cog-turtle", "astral-lynx"];
  state.player.deck = state.player.deck.slice(0, 14);
  state.maestro.deck = state.maestro.deck.slice(0, 13);
  stageBeast("maestro", "iron-stag", 0, 2);
  stageBeast("maestro", "brass-owl", 0, 1);
  stageBeast("player", "cog-turtle", 0, 2);
  stageBeast("player", "tin-fox", 0, 1);
  stageBeast("maestro", "crimson-wolf", 1, 2);
  stageBeast("maestro", "velvet-bat", 1, 2);
  stageBeast("player", "scarlet-lion", 1, 2);
  stageBeast("player", "masquerade-cat", 1, 1);
  stageBeast("maestro", "orchid-serpent", 2, 2);
  stageBeast("player", "elder-willow", 2, 2);
  stageBeast("player", "petal-moth", 2, 2);
  state.intent = { handIndex: 3, cardId: "astral-lynx", laneIndex: 1, secondCardId: "velvet-bat" };
  state.stats = { played: 9, lanesWon: 7, damageDealt: 14 };
  startPlayerTurn(state);
  state.player.hand = ["fern-cat", "masquerade-cat", "comet-hare", "briar-boar", "eclipse-dragon"];
  state.player.energy = 5; // 5 of 8 left: mid-decision
  state.selected = 1;
  state.log = "Round 5 — his Astral Lynx threatens Velvet. Chain your Masquerade Cat there, or strike the Garden?";
  hideOverlay();
  renderAll(state, handlers);
}

function shotEnd(won) {
  state.round = 9;
  state.player.life = won ? 11 : 0;
  state.maestro.life = won ? 0 : 9;
  state.winner = won ? "player" : "maestro";
  state.phase = "over";
  state.stats = { played: 17, lanesWon: won ? 15 : 8, damageDealt: won ? 26 : 15 };
  renderAll(state, handlers);
  showEnd(state, restartDuel);
}

const shot = params.get("shot");
if (shot === "table") shotTable();
else if (shot === "win") shotEnd(true);
else if (shot === "loss") shotEnd(false);
else {
  renderAll(state, handlers);
  showTitle(state, beginDuel);
}
