// ai.js — Maestro Vellum: he telegraphs his next beast and lane (his INTENT,
// shown face-up all round) so the player can read and counter him, then he
// plays exactly that, plus a second hidden beast in later rounds.
"use strict";

// Score a hypothetical Maestro play: winning a lane matters most, then
// chain/affinity synergy, then raw power per energy.
function scoreMaestroPlay(state, cardId, laneIndex) {
  const card = cardById(cardId);
  const lane = state.lanes[laneIndex];
  if (lane.maestro.length >= MAX_LANE_BEASTS) return -Infinity;
  const before = laneTotal(state, laneIndex, "maestro");
  const ghost = makeBeast(cardId, "maestro");
  lane.maestro.push(ghost);
  const after = laneTotal(state, laneIndex, "maestro");
  lane.maestro.pop();
  const yours = laneTotal(state, laneIndex, "player");
  let score = (after - before) * 2 - card.cost * 0.6;
  if (before <= yours && after > yours) score += 9;          // flips the lane
  else if (after > yours) score += 3;                        // extends a lead
  if (LANES[laneIndex].affinity === card.family) score += 1.5;
  if (card.keyword === "guard" && yours > after) score += 2; // plugs a leak
  if (card.keyword === "swift") score += 1;
  return score;
}

function bestMaestroPlay(state, energyBudget, excludeHandIndex) {
  let best = null;
  state.maestro.hand.forEach((cardId, handIndex) => {
    if (handIndex === excludeHandIndex) return;
    const card = cardById(cardId);
    if (card.cost > energyBudget) return;
    LANES.forEach((lane, laneIndex) => {
      const score = scoreMaestroPlay(state, cardId, laneIndex) + state.rng() * 0.8;
      if (!best || score > best.score) best = { handIndex, cardId, laneIndex, score };
    });
  });
  return best;
}

// At the start of the player's round the Maestro commits to his intent.
function planMaestroIntent(state) {
  // The Maestro's house advantage: one extra energy from round 3 on.
  state.maestro.energyMax = energyForRound(state.round) + (state.round >= 3 ? 1 : 0);
  state.maestro.energy = state.maestro.energyMax;
  const first = bestMaestroPlay(state, state.maestro.energy, -1);
  if (!first) { state.intent = null; return null; }
  const rest = state.maestro.energy - cardById(first.cardId).cost;
  const second = state.round >= 3 ? bestMaestroPlay(state, rest, first.handIndex) : null;
  state.intent = { handIndex: first.handIndex, cardId: first.cardId,
                   laneIndex: first.laneIndex, secondCardId: second ? second.cardId : null };
  return state.intent;
}

// After the player ends the turn, the Maestro plays his telegraphed intent
// (re-aimed only if that lane filled up), then his hidden second beast.
function executeMaestroTurn(state) {
  const played = [];
  drawCards(state, "maestro", state.round > 1 ? 2 : 0);
  if (state.intent) {
    let { handIndex, laneIndex } = state.intent;
    if (state.maestro.hand[handIndex] !== state.intent.cardId)
      handIndex = state.maestro.hand.indexOf(state.intent.cardId);
    if (handIndex >= 0 && cardById(state.intent.cardId).cost <= state.maestro.energy) {
      if (state.lanes[laneIndex].maestro.length >= MAX_LANE_BEASTS) {
        const alt = bestMaestroPlay(state, state.maestro.energy, -1);
        if (alt) { handIndex = alt.handIndex; laneIndex = alt.laneIndex; }
      }
      if (state.lanes[laneIndex].maestro.length < MAX_LANE_BEASTS)
        played.push(playCard(state, "maestro", handIndex, laneIndex));
    }
  }
  if (state.round >= 3) {
    const extra = bestMaestroPlay(state, state.maestro.energy, -1);
    if (extra) played.push(playCard(state, "maestro", extra.handIndex, extra.laneIndex));
  }
  state.intent = null;
  return played;
}

function intentText(state) {
  if (!state.intent) return "The Maestro studies you, hands folded.";
  const card = cardById(state.intent.cardId);
  const lane = LANES[state.intent.laneIndex];
  const fam = FAMILIES[card.family];
  const extra = state.intent.secondCardId ? " · plus one beast face-down" : "";
  return `Maestro will play <b>${card.name}</b> ${fam.suit} power ${card.power}` +
         ` into the <b>${lane.name}</b>${extra} — counter it!`;
}
