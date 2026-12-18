// main.js — input, turn flow with animation, and deterministic screenshot staging for TIDEBINDER.
import { createGame, playCard, canPlay, chooseAiPlay, resolveClash, endRound, concede, pushLog } from './engine.js';
import { renderTable, renderTitle, renderGameOver, renderHelp } from './render.js';
import * as sfx from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7) || 7;

let difficulty = 'storm';
let screen = 'title'; // title | table
let state = null;
let ui = freshUi();
let showHelp = false;

function freshUi() {
  return { selectedCard: null, phase: 'player', banner: '', floaters: [], shake: false, clashLane: null, muted: sfx.isMuted() };
}

function render() {
  if (screen === 'title') {
    app.innerHTML = renderTitle(difficulty);
    return;
  }
  let html = renderTable(state, ui);
  if (state.winner) html += renderGameOver(state);
  if (showHelp) html += renderHelp();
  app.innerHTML = html;
}

function startDuel() {
  state = createGame({ seed: shot ? seed : (Date.now() % 100000), difficulty });
  ui = freshUi();
  screen = 'table';
  showHelp = false;
  sfx.playDealSound();
  render();
}

function addFloater(text, kind, x, y) {
  const floater = { text, kind, x, y };
  ui.floaters.push(floater);
  setTimeout(() => { ui.floaters = ui.floaters.filter((f) => f !== floater); if (screen === 'table') render(); }, 1600);
}

function tryPlaySelected(laneIndex) {
  if (ui.phase !== 'player' || !state || state.winner || ui.selectedCard === null) return;
  const handIndex = ui.selectedCard;
  if (!canPlay(state, 'player', handIndex, laneIndex)) {
    ui.banner = 'Cannot play there — check energy and lane space (max 3 allies).';
    render();
    setTimeout(() => { ui.banner = ''; render(); }, 1800);
    return;
  }
  const ev = playCard(state, 'player', handIndex, laneIndex);
  ui.selectedCard = null;
  if (ev && ev.chained) { ui.banner = '⚡ CURRENT CHAIN +1!'; sfx.playChainSound(); setTimeout(() => { ui.banner = ''; render(); }, 1600); }
  else sfx.playCardSound();
  render();
  if (state.winner) finishGame();
}

function finishGame() {
  if (state.winner === 'player') sfx.playWinSound(); else sfx.playLoseSound();
  render();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// End turn: Keeper plays one card at a time (animated), then lanes clash one by one.
async function runEndTurn() {
  if (ui.phase !== 'player' || !state || state.winner) return;
  ui.selectedCard = null;
  ui.phase = 'ai';
  render();
  let guard = 0;
  while (!state.winner && guard++ < 12) {
    const choice = chooseAiPlay(state);
    if (!choice) break;
    await wait(650);
    const ev = playCard(state, 'ai', choice.handIndex, choice.lane);
    if (!ev) break;
    if (ev.chained) { ui.banner = '⚡ Keeper Current Chain!'; sfx.playChainSound(); }
    else sfx.playCardSound();
    render();
    if (ev.chained) { await wait(500); ui.banner = ''; render(); }
  }
  if (state.winner) { ui.phase = 'over'; finishGame(); return; }
  ui.phase = 'clash';
  render();
  await wait(450);
  const results = resolveClash(state);
  sfx.playClashSound();
  for (const r of results) {
    ui.clashLane = r.lane;
    if (r.amount > 0) {
      addFloater(`-${r.amount}`, r.damageTo === 'player' ? 'hurt' : 'hit', 18 + r.lane * 32, r.damageTo === 'player' ? 62 : 26);
      if (r.damageTo === 'player') { ui.shake = true; sfx.playHurtSound(); }
    }
    render();
    await wait(620);
    ui.shake = false;
  }
  ui.clashLane = null;
  if (state.winner) { ui.phase = 'over'; finishGame(); return; }
  endRound(state);
  ui.phase = state.winner ? 'over' : 'player';
  sfx.playDealSound();
  render();
  if (state.winner) finishGame();
}

// ---- deterministic screenshot staging (same render code, real cards, legal-ish state) ----
function stageShot(kind) {
  document.body.classList.add('shot-mode'); // static frame: no animation/transition/confetti
  difficulty = 'storm';
  state = createGame({ seed, difficulty });
  ui = freshUi();
  screen = 'table';
  if (kind === 'title') { screen = 'title'; render(); return; }
  // Build a mid-game round-4 table by really playing cards through the engine.
  state.round = 4;
  state.player.life = 18; state.player.shield = 3; state.player.energy = 4;
  state.ai.life = 15; state.ai.shield = 2; state.ai.energy = 4;
  const give = (side, ids) => { state[side].hand = ids.slice(); };
  give('player', ['tidecaller', 'ashknight', 'mossgiant', 'moonshade', 'emberfox', 'overgrowth', 'pearldiver', 'cindersprite']);
  state.player.energy = 12;
  playCard(state, 'player', 0, 0); // Tidecaller -> Reef (affinity)
  playCard(state, 'player', 0, 1); // Ash Knight -> Shore (affinity)
  playCard(state, 'player', 0, 2); // Moss Giant -> Canopy (affinity)
  give('ai', ['undertow', 'pyrebeast', 'thornweaver', 'duskreaper', 'seedkeeper']);
  state.ai.energy = 12;
  playCard(state, 'ai', 0, 0); // Undertow -> Reef
  playCard(state, 'ai', 0, 1); // Pyre Beast -> Shore
  playCard(state, 'ai', 0, 2); // Thorn Weaver -> Canopy
  playCard(state, 'ai', 0, 2); // Dusk Reaper -> Canopy
  give('ai', ['seedkeeper', 'undertow', 'pyrebeast', 'duskreaper']); // Keeper still holds 4 (fan of backs)
  // A readable 5-card hand for the player, energy mid-round.
  give('player', ['pearldiver', 'cindersprite', 'canopyroc', 'nightoracle', 'stormsurge']);
  state.player.energy = 4;
  state.player.shield = 3; state.ai.shield = 2;
  state.player.life = 18; state.ai.life = 15;
  state.aiIntent = { lane: 0, suit: 'tide', text: 'The Keeper eyes The Reef' };
  state.log = [
    'Keeper plays Dusk Reaper → The Canopy.',
    'You play Moss Giant → The Canopy.',
    'The Shore: 6 vs 8 — You take 2.',
    'Round 4 — your move, Tidebinder.',
  ];
  ui.selectedCard = 2;
  if (kind === 'win') {
    state.ai.life = 0; state.winner = 'player'; state.phase = 'over';
    state.stats = { damageDealt: 27, damageTaken: 9, chains: 3, cardsPlayed: 14 };
    state.round = 7;
  } else if (kind === 'loss') {
    state.player.life = 0; state.winner = 'ai'; state.phase = 'over';
    state.stats = { damageDealt: 11, damageTaken: 26, chains: 1, cardsPlayed: 12 };
    state.round = 6;
  }
  render();
}

// ---- input wiring ----
app.addEventListener('click', (event) => {
  const actionEl = event.target.closest('[data-action]');
  const handEl = event.target.closest('[data-hand]');
  const laneEl = event.target.closest('[data-lane]');
  if (actionEl) {
    const action = actionEl.dataset.action;
    sfx.playClickSound();
    if (action === 'start' || action === 'play-again') startDuel();
    else if (action === 'menu') { screen = 'title'; render(); }
    else if (action === 'difficulty') { difficulty = actionEl.dataset.diff; render(); }
    else if (action === 'end-turn') runEndTurn();
    else if (action === 'help') { showHelp = true; render(); }
    else if (action === 'close-help') { showHelp = false; render(); }
    else if (action === 'mute') { sfx.setMuted(!sfx.isMuted()); ui.muted = sfx.isMuted(); render(); }
    else if (action === 'concede' && state && !state.winner) { concede(state); ui.phase = 'over'; finishGame(); }
    return;
  }
  if (screen !== 'table' || !state || state.winner) return;
  if (handEl && ui.phase === 'player') {
    const i = Number(handEl.dataset.hand);
    ui.selectedCard = ui.selectedCard === i ? null : i;
    sfx.playClickSound();
    render();
  } else if (laneEl) {
    tryPlaySelected(Number(laneEl.dataset.lane));
  }
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { sfx.setMuted(!sfx.isMuted()); ui.muted = sfx.isMuted(); render(); return; }
  if (key === 'h') { showHelp = !showHelp; render(); return; }
  if (key === 'r') { if (screen === 'table') startDuel(); return; }
  if (screen === 'title') { if (key === 'enter' || key === ' ') startDuel(); return; }
  if (!state || state.winner || ui.phase !== 'player') return;
  if (/^[1-7]$/.test(key)) {
    const i = Number(key) - 1;
    if (i < state.player.hand.length) { ui.selectedCard = ui.selectedCard === i ? null : i; render(); }
  } else if (key === 'q') tryPlaySelected(0);
  else if (key === 'w') tryPlaySelected(1);
  else if (key === 'e') tryPlaySelected(2);
  else if (key === 'enter') runEndTurn();
  else if (key === 'escape') { ui.selectedCard = null; showHelp = false; render(); }
});

if (shot) stageShot(shot);
else render();
