// state.js — game state and rules: lanes, energy, chains, lane affinities,
// the clash that ends every round, and beasts bowing out after two clashes.
"use strict";

const LANES = [
  { id: "brass", name: "BRASS LANE", affinity: "gear",   icon: "\u2699" },
  { id: "velvet", name: "VELVET LANE", affinity: "velvet", icon: "\u2666" },
  { id: "garden", name: "GARDEN LANE", affinity: "bloom",  icon: "\u273F" },
];
const MAX_LANE_BEASTS = 3;
const START_LIFE = 20;
const LAST_ROUND = 12;

// Seedable RNG so screenshots and replays are deterministic (?seed=7).
function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(ids, rng) {
  const deck = ids.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

let beastSeq = 0;
function makeBeast(cardId, owner) {
  return { uid: ++beastSeq, cardId, owner, vigor: 2, justPlayed: false };
}

function newGame(seed) {
  const rng = mulberry32(seed);
  const state = {
    rng, seed, round: 1, phase: "title", // title | player | clash | over
    player: { life: START_LIFE, deck: shuffled(buildDeckIds(), rng), hand: [], energy: 0, energyMax: 0 },
    maestro: { life: START_LIFE + 2, deck: shuffled(buildDeckIds(), rng), hand: [], energy: 0, energyMax: 0 },
    lanes: LANES.map(() => ({ player: [], maestro: [] })),
    intent: null, log: "The house lights dim. The menagerie stirs.",
    selected: -1, winner: null, stats: { played: 0, lanesWon: 0, damageDealt: 0 },
  };
  drawCards(state, "player", 5);
  drawCards(state, "maestro", 5);
  return state;
}

function drawCards(state, who, count) {
  const side = state[who];
  for (let i = 0; i < count && side.deck.length && side.hand.length < 6; i++)
    side.hand.push(side.deck.pop());
}

function energyForRound(round) { return Math.min(3 + round, 8); }

function startPlayerTurn(state) {
  state.phase = "player";
  state.player.energyMax = energyForRound(state.round);
  state.player.energy = state.player.energyMax;
  if (state.round > 1) drawCards(state, "player", 2);
  state.selected = -1;
}

// Effective power of one beast: base + lane affinity + echo bonus.
function beastPower(state, laneIndex, beast) {
  const card = cardById(beast.cardId);
  let power = card.power;
  if (LANES[laneIndex].affinity === card.family) power += 1;
  if (card.keyword === "echo") {
    const kin = state.lanes[laneIndex][beast.owner]
      .filter((b) => b.uid !== beast.uid && cardById(b.cardId).family === card.family).length;
    power += kin;
  }
  return power;
}

// Lane total: beast powers + chain bonus (+1 per same-family pair beyond the first).
function laneTotal(state, laneIndex, who) {
  const beasts = state.lanes[laneIndex][who];
  let total = beasts.reduce((sum, b) => sum + beastPower(state, laneIndex, b), 0);
  const byFamily = {};
  for (const b of beasts) {
    const fam = cardById(b.cardId).family;
    byFamily[fam] = (byFamily[fam] || 0) + 1;
  }
  for (const fam of Object.keys(byFamily))
    if (byFamily[fam] > 1) total += byFamily[fam] - 1;
  return total;
}

function chainFamilies(state, laneIndex, who) {
  const byFamily = {};
  for (const b of state.lanes[laneIndex][who]) {
    const fam = cardById(b.cardId).family;
    byFamily[fam] = (byFamily[fam] || 0) + 1;
  }
  return Object.keys(byFamily).filter((fam) => byFamily[fam] > 1);
}

function canPlay(state, handIndex, laneIndex) {
  const cardId = state.player.hand[handIndex];
  if (!cardId) return false;
  return cardById(cardId).cost <= state.player.energy &&
         state.lanes[laneIndex].player.length < MAX_LANE_BEASTS;
}

function playCard(state, who, handIndex, laneIndex) {
  const side = state[who];
  const cardId = side.hand[handIndex];
  const card = cardById(cardId);
  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  const beast = makeBeast(cardId, who);
  beast.justPlayed = true;
  state.lanes[laneIndex][who].push(beast);
  if (who === "player") state.stats.played++;
  return beast;
}

// Resolve all three lanes. Returns a list of clash events for animation/log.
function resolveClash(state) {
  const events = [];
  LANES.forEach((lane, laneIndex) => {
    const you = laneTotal(state, laneIndex, "player");
    const foe = laneTotal(state, laneIndex, "maestro");
    if (you === foe) { events.push({ laneIndex, text: `${lane.name}: ${you} vs ${foe} — a held breath, no damage.` }); return; }
    const winner = you > foe ? "player" : "maestro";
    const loser = winner === "player" ? "maestro" : "player";
    let damage = Math.abs(you - foe);
    const winners = state.lanes[laneIndex][winner];
    const swift = winners.filter((b) => cardById(b.cardId).keyword === "swift").length;
    if (swift) damage += 2 * swift;
    const guard = state.lanes[laneIndex][loser]
      .filter((b) => cardById(b.cardId).keyword === "guard").length;
    damage = Math.max(0, damage - 2 * guard);
    state[loser].life -= damage;
    const siphon = winners.filter((b) => cardById(b.cardId).keyword === "siphon").length;
    if (siphon) state[winner].life = Math.min(START_LIFE + 4, state[winner].life + 2 * siphon);
    if (winner === "player") { state.stats.lanesWon++; state.stats.damageDealt += damage; }
    const whoText = winner === "player" ? "You win" : "Maestro wins";
    const extras = [swift ? `Swift +${2 * swift}` : "", guard ? `Guard −${2 * guard}` : "",
                    siphon ? `Siphon heals ${2 * siphon}` : ""].filter(Boolean).join(", ");
    events.push({ laneIndex, winner, damage,
      text: `${lane.name}: ${you} vs ${foe} — ${whoText}, ${damage} damage${extras ? ` (${extras})` : ""}.` });
  });
  // Every beast winds down; at zero vigor it bows and leaves the stage.
  for (const lane of state.lanes)
    for (const who of ["player", "maestro"]) {
      lane[who].forEach((b) => { b.vigor -= 1; b.justPlayed = false; });
      lane[who] = lane[who].filter((b) => b.vigor > 0);
    }
  return events;
}

function checkGameOver(state) {
  if (state.maestro.life <= 0 && state.player.life > 0) state.winner = "player";
  else if (state.player.life <= 0) state.winner = "maestro";
  else if (state.round > LAST_ROUND)
    state.winner = state.player.life >= state.maestro.life ? "player" : "maestro";
  if (state.winner) state.phase = "over";
  return state.winner;
}
