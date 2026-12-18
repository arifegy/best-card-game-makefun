// engine.js — pure game state for TIDEBINDER (no DOM). Importable from Node for simulation tests.
import { CARD_POOL, LANES, SUITS, buildDeck, cardById, makeRng } from './cards.js';

export const MAX_ALLIES_PER_LANE = 3;
export const MAX_HAND = 7;
export const DIFFICULTIES = {
  calm:    { id: 'calm',    label: 'Calm',    aiLife: 22, skill: 0.3 },
  storm:   { id: 'storm',   label: 'Storm',   aiLife: 24, skill: 0.5 },
  tempest: { id: 'tempest', label: 'Tempest', aiLife: 27, skill: 0.9 },
};

let uidCounter = 1;
function makeAlly(card, laneIndex) {
  return { uid: uidCounter++, cardId: card.id, lane: laneIndex, wear: 0, bonus: 0, frost: 0, justPlayed: true };
}

export function energyForRound(round) {
  return Math.min(7, 3 + Math.floor((round - 1) / 2));
}

function makeSide(life, rng) {
  return {
    life, shield: 4, energy: 3, bonusEnergy: 0,
    deck: buildDeck(rng), hand: [], discard: [],
    allies: [[], [], []], // per lane
    playedThisRound: [],   // suits, for Current Chain
  };
}

export function createGame({ seed = 7, difficulty = 'storm' } = {}) {
  const rng = makeRng(seed);
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.storm;
  const state = {
    seed, difficulty: diff.id, round: 1, phase: 'player', winner: null,
    player: makeSide(24, rng), ai: makeSide(diff.aiLife, rng),
    log: [], stats: { damageDealt: 0, damageTaken: 0, chains: 0, cardsPlayed: 0 },
    aiIntent: null, lastClash: null, rngState: seed,
  };
  state._rng = rng;
  for (let i = 0; i < 5; i++) { drawCard(state, 'player'); drawCard(state, 'ai'); }
  startRound(state, true);
  pushLog(state, 'The duel begins. Bind the currents!');
  return state;
}

export function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 30) state.log.shift();
}

export function drawCard(state, sideName) {
  const side = state[sideName];
  if (side.hand.length >= MAX_HAND) return null;
  if (side.deck.length === 0) {
    if (side.discard.length === 0) return null;
    side.deck = side.discard.splice(0);
    // reshuffle discard into deck with game rng
    for (let i = side.deck.length - 1; i > 0; i--) {
      const j = Math.floor(state._rng() * (i + 1));
      [side.deck[i], side.deck[j]] = [side.deck[j], side.deck[i]];
    }
  }
  const id = side.deck.pop();
  side.hand.push(id);
  return id;
}

export function startRound(state, first = false) {
  for (const name of ['player', 'ai']) {
    const side = state[name];
    // The Tidebinder moves first into the Keeper's counterplay, so they bind +1 energy.
    side.energy = energyForRound(state.round) + (name === 'player' ? 1 : 0) + side.bonusEnergy;
    side.bonusEnergy = 0;
    side.playedThisRound = [];
    for (const lane of side.allies) for (const a of lane) { a.frost = 0; a.justPlayed = false; }
    if (!first) drawCard(state, name);
  }
  state.phase = 'player';
  state.aiIntent = computeAiIntent(state);
}

// Effective power of one ally: base - wear + bonus - frost + lane affinity + Echo.
export function allyPower(state, sideName, ally) {
  const card = cardById(ally.cardId);
  let p = card.power - ally.wear + ally.bonus - ally.frost;
  if (LANES[ally.lane].affinity === card.suit) p += 2;
  if (card.keyword === 'Echo') {
    let count = 0;
    for (const lane of state[sideName].allies) for (const a of lane) {
      if (a.uid !== ally.uid && cardById(a.cardId).suit === card.suit) count++;
    }
    p += count;
  }
  return p;
}

export function lanePower(state, sideName, laneIndex) {
  return state[sideName].allies[laneIndex].reduce((sum, a) => sum + Math.max(0, allyPower(state, sideName, a)), 0);
}

export function laneHasPierce(state, sideName, laneIndex) {
  return state[sideName].allies[laneIndex].some((a) => cardById(a.cardId).keyword === 'Pierce');
}

export function canPlay(state, sideName, handIndex, laneIndex) {
  if (state.winner) return false;
  const side = state[sideName];
  const card = cardById(side.hand[handIndex]);
  if (!card || card.cost > side.energy) return false;
  if (card.kind === 'ally' && side.allies[laneIndex].length >= MAX_ALLIES_PER_LANE) return false;
  return true;
}

// Play a card from hand onto a lane. Returns an event object for animation/log, or null if illegal.
export function playCard(state, sideName, handIndex, laneIndex) {
  if (!canPlay(state, sideName, handIndex, laneIndex)) return null;
  const side = state[sideName];
  const foeName = sideName === 'player' ? 'ai' : 'player';
  const foe = state[foeName];
  const card = cardById(side.hand[handIndex]);
  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  if (sideName === 'player') state.stats.cardsPlayed++;

  // Current Chain: second+ card of a suit already played this round.
  const chained = side.playedThisRound.includes(card.suit);
  side.playedThisRound.push(card.suit);

  let ally = null;
  if (card.kind === 'ally') {
    ally = makeAlly(card, laneIndex);
    if (chained) ally.bonus += 1;
    side.allies[laneIndex].push(ally);
  } else {
    side.discard.push(card.id);
    applySigil(state, sideName, card, laneIndex);
  }
  applyKeyword(state, sideName, card, laneIndex);

  const who = sideName === 'player' ? 'You play' : 'Keeper plays';
  pushLog(state, `${who} ${card.name} → ${LANES[laneIndex].name}.`);
  if (chained) {
    if (sideName === 'player') state.stats.chains++;
    pushLog(state, `⚡ Current Chain! ${SUITS[card.suit].name} flows stronger (+1).`);
  }
  checkWinner(state);
  return { card, laneIndex, ally, chained, sideName };
}

function applyKeyword(state, sideName, card, laneIndex) {
  const side = state[sideName];
  const foe = state[sideName === 'player' ? 'ai' : 'player'];
  switch (card.keyword) {
    case 'Guard': side.shield += 4; break;
    case 'Surge': drawCard(state, sideName); break;
    case 'Mend': side.life = Math.min(30, side.life + 4); break;
    case 'Bloom': side.bonusEnergy += 1; break;
    case 'Frost': for (const a of foe.allies[laneIndex]) a.frost += 2; break;
    default: break; // Pierce / Echo are passive, read at clash / power time
  }
}

function applySigil(state, sideName, card, laneIndex) {
  const side = state[sideName];
  const foe = state[sideName === 'player' ? 'ai' : 'player'];
  if (card.id === 'stormsurge') { dealDamage(state, sideName === 'player' ? 'ai' : 'player', 4, false); drawCard(state, sideName); }
  else if (card.id === 'wildfire') { for (const a of foe.allies[laneIndex]) a.wear += 2; retireDead(state); }
  else if (card.id === 'overgrowth') { side.life = Math.min(30, side.life + 4); side.shield += 2; }
  else if (card.id === 'eclipse') { for (const a of side.allies[laneIndex]) a.bonus += 2; }
}

// Damage to a side; shield absorbs unless pierce. Returns life actually lost.
export function dealDamage(state, targetName, amount, pierce) {
  const side = state[targetName];
  let left = amount;
  if (!pierce && side.shield > 0) {
    const absorbed = Math.min(side.shield, left);
    side.shield -= absorbed; left -= absorbed;
  }
  side.life -= left;
  if (targetName === 'ai') state.stats.damageDealt += left;
  else state.stats.damageTaken += left;
  return left;
}

function retireDead(state) {
  for (const name of ['player', 'ai']) {
    const side = state[name];
    side.allies = side.allies.map((lane) => lane.filter((a) => {
      if (cardById(a.cardId).power - a.wear + a.bonus <= 0) { side.discard.push(a.cardId); return false; }
      return true;
    }));
  }
}

// Clash all three lanes: bigger total deals the difference; clashing allies take 1 wear.
export function resolveClash(state) {
  const results = [];
  for (let lane = 0; lane < 3; lane++) {
    const p = lanePower(state, 'player', lane);
    const a = lanePower(state, 'ai', lane);
    let entry = { lane, playerPower: p, aiPower: a, damageTo: null, amount: 0, lifeLost: 0 };
    if (p > a) {
      entry.damageTo = 'ai'; entry.amount = p - a;
      entry.lifeLost = dealDamage(state, 'ai', p - a, laneHasPierce(state, 'player', lane));
    } else if (a > p) {
      entry.damageTo = 'player'; entry.amount = a - p;
      entry.lifeLost = dealDamage(state, 'player', a - p, laneHasPierce(state, 'ai', lane));
    }
    if (p > 0 || a > 0) { // every ally that fought or struck unopposed tires by 1 wear
      for (const ally of state.player.allies[lane]) ally.wear += 1;
      for (const ally of state.ai.allies[lane]) ally.wear += 1;
    }
    results.push(entry);
    if (entry.amount > 0) {
      pushLog(state, `${LANES[lane].name}: ${p} vs ${a} — ${entry.damageTo === 'ai' ? 'Keeper' : 'You'} take ${entry.amount}.`);
    } else if (p > 0 || a > 0) {
      pushLog(state, `${LANES[lane].name}: ${p} vs ${a} — dead even.`);
    }
  }
  retireDead(state);
  state.lastClash = results;
  checkWinner(state);
  return results;
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.ai.life <= 0 && state.player.life <= 0) state.winner = state.player.life >= state.ai.life ? 'player' : 'ai';
  else if (state.ai.life <= 0) state.winner = 'player';
  else if (state.player.life <= 0) state.winner = 'ai';
  if (state.winner) state.phase = 'over';
  return state.winner;
}

export function endRound(state) {
  if (state.winner) return;
  state.round++;
  if (state.round > 60) { // safety cap: higher life wins, keeps every game finite
    state.winner = state.player.life >= state.ai.life ? 'player' : 'ai';
    state.phase = 'over';
    return;
  }
  startRound(state);
}

// Readable AI intent: the lane it is eyeing and its most-held suit, from its real hand.
export function computeAiIntent(state) {
  const counts = {};
  for (const id of state.ai.hand) { const s = cardById(id).suit; counts[s] = (counts[s] || 0) + 1; }
  let favSuit = 'tide', best = -1;
  for (const [suit, n] of Object.entries(counts)) if (n > best) { best = n; favSuit = suit; }
  let lane = 0, worstGap = -Infinity;
  for (let i = 0; i < 3; i++) {
    const gap = lanePower(state, 'player', i) - lanePower(state, 'ai', i);
    const affinityBonus = LANES[i].affinity === favSuit ? 2 : 0;
    if (gap + affinityBonus > worstGap) { worstGap = gap + affinityBonus; lane = i; }
  }
  return { lane, suit: favSuit, text: `The Keeper eyes ${LANES[lane].name}` };
}

// Score one hypothetical AI play: lane swing, affinity, keyword value, chain, cost efficiency.
function scoreAiPlay(state, handIndex, laneIndex) {
  const card = cardById(state.ai.hand[handIndex]);
  let score = 0;
  if (card.kind === 'ally') {
    const before = lanePower(state, 'ai', laneIndex) - lanePower(state, 'player', laneIndex);
    let eff = card.power + (LANES[laneIndex].affinity === card.suit ? 2 : 0);
    if (card.keyword === 'Echo') eff += state.ai.allies.flat().filter((a) => cardById(a.cardId).suit === card.suit).length;
    const after = before + eff;
    score += eff * 2;
    if (before <= 0 && after > 0) score += 6;          // flipping a lane is huge
    if (before > 4) score -= 5;                        // already winning: save the card
    if (card.keyword === 'Pierce' && state.player.shield > 0) score += 3;
    if (card.keyword === 'Frost') score += state.player.allies[laneIndex].length * 2;
  } else {
    if (card.id === 'stormsurge') score += 9;
    else if (card.id === 'wildfire') score += state.player.allies[laneIndex].length * 4;
    else if (card.id === 'overgrowth') score += state.ai.life < 12 ? 7 : 2;
    else if (card.id === 'eclipse') score += state.ai.allies[laneIndex].length * 4;
  }
  if (card.keyword === 'Guard') score += 2;
  if (card.keyword === 'Surge') score += 2.5;
  if (card.keyword === 'Mend') score += state.ai.life < 14 ? 3 : 1;
  if (card.keyword === 'Bloom') score += 1.5;
  if (state.ai.playedThisRound.includes(card.suit)) score += 2; // chain
  score -= card.cost * 0.6;
  return score;
}

// One AI decision. Difficulty skill: chance to take the best-scoring legal play.
export function chooseAiPlay(state) {
  const skill = (DIFFICULTIES[state.difficulty] || DIFFICULTIES.storm).skill;
  const options = [];
  state.ai.hand.forEach((id, handIndex) => {
    for (let lane = 0; lane < 3; lane++) {
      if (canPlay(state, 'ai', handIndex, lane)) options.push({ handIndex, lane, score: scoreAiPlay(state, handIndex, lane) });
    }
  });
  if (!options.length) return null;
  options.sort((x, y) => y.score - x.score);
  // Hold cards when far ahead on life and board (readable, counterable behaviour).
  const boardLead = [0, 1, 2].reduce((s, i) => s + lanePower(state, 'ai', i) - lanePower(state, 'player', i), 0);
  if (state.ai.life - state.player.life > 8 && boardLead > 6 && state.ai.hand.length <= 3) return null;
  if (options[0].score < 1 && state.ai.energy < 7) return null;
  if (state._rng() < skill) return options[0];
  return options[Math.floor(state._rng() * options.length)];
}

// Play the whole AI turn (used by simulation; the browser animates chooseAiPlay step by step).
export function runAiTurn(state) {
  const events = [];
  let guard = 0;
  while (!state.winner && guard++ < 12) {
    const choice = chooseAiPlay(state);
    if (!choice) break;
    const ev = playCard(state, 'ai', choice.handIndex, choice.lane);
    if (!ev) break;
    events.push(ev);
  }
  return events;
}

export function concede(state) {
  state.winner = 'ai';
  state.phase = 'over';
  pushLog(state, 'You lower your binder. The Keeper keeps the tide.');
}
