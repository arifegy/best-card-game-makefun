// render.js — DOM rendering for TIDEBINDER: title screen, duel table, cards, overlays.
import { LANES, SUITS, cardById } from './cards.js';
import { allyPower, lanePower } from './engine.js';

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// One readable card face: cost orb, big power, coloured suit band, keyword + effect line.
export function cardFaceHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const power = opts.power !== undefined ? opts.power : card.power;
  const affinity = opts.affinity ? '<span class="affinity-tag">+2 affinity</span>' : '';
  const wear = opts.wear ? `<span class="wear-tag">wear -${opts.wear}</span>` : '';
  const frost = opts.frost ? `<span class="frost-tag">❄ -${opts.frost}</span>` : '';
  return `
  <div class="card suit-${card.suit} ${opts.extraClass || ''}" ${opts.attrs || ''} style="--suit:${suit.color};--suit-deep:${suit.deep}">
    <div class="card-band"><span class="suit-icon">${suit.icon}</span><span class="suit-name">${suit.name}</span><span class="suit-glyph">${suit.glyph}</span></div>
    <div class="cost-orb" title="Energy cost">${card.cost}</div>
    <div class="card-art art-${suit.shape}"><span class="art-glyph">${suit.glyph}</span></div>
    <div class="card-name">${escapeHtml(card.name)}</div>
    <div class="card-keyword">${card.keyword}</div>
    <div class="card-text">${escapeHtml(card.text)}</div>
    ${affinity}${wear}${frost}
    ${card.kind === 'ally' ? `<div class="power-badge" title="Power">${power}</div>` : '<div class="power-badge sigil-badge">✦</div>'}
  </div>`;
}

// Keeper hand as a fan of small card backs (one per card, capped at 5) + count badge.
export function cardBackHtml(count) {
  const shown = Math.max(1, Math.min(5, count));
  const backs = Array.from({ length: shown }, () => '<div class="card-back"><span class="back-wave">≋</span></div>').join('');
  return `<div class="foe-fan" title="Keeper hand: ${count} cards">${backs}<span class="back-count">${count}</span></div>`;
}

function lifeBarHtml(label, side, isPlayer) {
  const pct = Math.max(0, Math.min(100, (side.life / 27) * 100));
  return `
  <div class="life-panel ${isPlayer ? 'life-player' : 'life-ai'}">
    <div class="life-label">${label}</div>
    <div class="life-bar"><div class="life-fill" style="width:${pct}%"></div></div>
    <div class="life-nums"><span class="life-heart">❤ ${side.life}</span>
    <span class="shield-num" title="Shield absorbs damage">🛡 ${side.shield}</span></div>
  </div>`;
}

function allyRowHtml(state, sideName, laneIndex) {
  const allies = state[sideName].allies[laneIndex];
  if (!allies.length) return '<div class="lane-empty">· empty ·</div>';
  return allies.map((ally) => {
    const card = cardById(ally.cardId);
    return cardFaceHtml(card, {
      power: Math.max(0, allyPower(state, sideName, ally)),
      affinity: LANES[laneIndex].affinity === card.suit,
      wear: ally.wear, frost: ally.frost,
      extraClass: `ally-card ${ally.justPlayed ? 'just-played' : ''}`,
    });
  }).join('');
}

function laneHtml(state, laneIndex, ui) {
  const lane = LANES[laneIndex];
  const suit = SUITS[lane.affinity];
  const p = lanePower(state, 'player', laneIndex);
  const a = lanePower(state, 'ai', laneIndex);
  const verdict = p > a ? `you +${p - a}` : a > p ? `keeper +${a - p}` : 'even';
  const targeted = ui.selectedCard !== null && ui.phase === 'player';
  const clash = ui.clashLane === laneIndex ? ' lane-clash' : '';
  const intent = state.aiIntent && state.aiIntent.lane === laneIndex ? '<span class="intent-eye">👁 Keeper eyes this lane</span>' : '';
  return `
  <section class="lane${targeted ? ' lane-targetable' : ''}${clash}" data-lane="${laneIndex}" style="--suit:${suit.color}">
    <header class="lane-head"><span class="lane-icon">${lane.icon}</span>
      <span class="lane-name">${lane.name}</span>
      <span class="lane-affinity">${suit.icon} ${lane.hint}</span>${intent}
      <span class="lane-key">${'QWE'[laneIndex]}</span></header>
    <div class="lane-side lane-ai">${allyRowHtml(state, 'ai', laneIndex)}</div>
    <div class="lane-score"><span class="score-ai">${a}</span><span class="score-vs">⚔ ${verdict}</span><span class="score-player">${p}</span></div>
    <div class="lane-side lane-player">${allyRowHtml(state, 'player', laneIndex)}</div>
  </section>`;
}

export function renderTable(state, ui) {
  const intent = state.aiIntent;
  const intentSuit = intent ? SUITS[intent.suit] : null;
  const hand = state.player.hand.map((id, i) => {
    const card = cardById(id);
    const affordable = card.cost <= state.player.energy && ui.phase === 'player';
    return `<div class="hand-slot ${ui.selectedCard === i ? 'selected' : ''} ${affordable ? '' : 'unaffordable'}" data-hand="${i}">
      ${cardFaceHtml(card)}<div class="hand-key">${i + 1}</div></div>`;
  }).join('');
  const log = state.log.slice(-4).map((l) => `<div class="log-line">${escapeHtml(l)}</div>`).join('');
  const energyOrbs = Array.from({ length: 7 }, (_, i) =>
    `<span class="energy-orb ${i < state.player.energy ? 'full' : ''}"></span>`).join('');
  return `
  <div class="table ${ui.shake ? 'shake' : ''}">
    <div class="top-bar">
      <div class="brand">≋ TIDEBINDER</div>
      <div class="round-badge">Round ${state.round}</div>
      <div class="intent-panel">${intent ? `👁 <b>${escapeHtml(intent.text)}</b> · favours ${intentSuit.icon} ${intentSuit.name}` : ''}</div>
      <div class="top-buttons">
        <button class="small-btn" data-action="help">? Help (H)</button>
        <button class="small-btn" data-action="mute">${ui.muted ? '🔇 Muted (M)' : '🔊 Sound (M)'}</button>
        <button class="small-btn" data-action="concede">Concede</button>
      </div>
    </div>
    <div class="foe-row">
      ${lifeBarHtml('🌙 The Keeper', state.ai, false)}
      <div class="foe-hand">${cardBackHtml(state.ai.hand.length)}<div class="pile-counts">Keeper hand ${state.ai.hand.length} · deck ${state.ai.deck.length} · discard ${state.ai.discard.length}</div></div>
      <div class="banner-slot">${ui.banner ? `<div class="chain-banner">${escapeHtml(ui.banner)}</div>` : ''}</div>
    </div>
    <div class="lanes">${[0, 1, 2].map((i) => laneHtml(state, i, ui)).join('')}</div>
    <div class="player-row">
      ${lifeBarHtml('≋ You, the Tidebinder', state.player, true)}
      <div class="energy-panel"><div class="energy-label">⚡ Energy ${state.player.energy}</div><div class="energy-orbs">${energyOrbs}</div>
        <div class="pile-counts">deck ${state.player.deck.length} · discard ${state.player.discard.length}</div></div>
      <div class="log-panel">${log}</div>
      <button class="end-turn-btn" data-action="end-turn" ${ui.phase !== 'player' || state.winner ? 'disabled' : ''}>
        ${ui.phase === 'player' ? 'End Turn ⏎' : ui.phase === 'ai' ? 'Keeper plays…' : 'Clash! ⚔'}</button>
    </div>
    <div class="hand-row">${hand || '<div class="hand-empty">No cards in hand — End Turn to draw.</div>'}</div>
    <div class="hint-line">${ui.selectedCard !== null ? 'Now click a lane (or press Q / W / E) to play the selected card.' : 'Click a card, then a lane. Keys 1–7 select · Q/W/E lane · Enter end turn · R restart.'}</div>
    ${ui.floaters.map((f) => `<div class="floater ${f.kind}" style="left:${f.x}%;top:${f.y}%">${escapeHtml(f.text)}</div>`).join('')}
  </div>`;
}

export function renderTitle(difficulty) {
  const fan = ['tide', 'ember', 'verdant', 'umbral'].map((suitId, i) => {
    const sample = { tide: 'undertow', ember: 'pyrebeast', verdant: 'mossgiant', umbral: 'duskreaper' }[suitId];
    return `<div class="fan-card fan-${i}">${cardFaceHtml(cardById(sample))}</div>`;
  }).join('');
  const diffBtns = [['calm', 'Calm · Keeper 22 ❤'], ['storm', 'Storm · Keeper 24 ❤'], ['tempest', 'Tempest · Keeper 27 ❤']]
    .map(([id, label]) => `<button class="diff-btn ${difficulty === id ? 'chosen' : ''}" data-action="difficulty" data-diff="${id}">${label}</button>`).join('');
  return `
  <div class="title-screen">
    <div class="title-kicker">A DUEL OF CURRENTS</div>
    <h1 class="game-title">TIDE<span>BINDER</span></h1>
    <p class="title-sub">Bind four currents across three shores. Out-power the Keeper lane by lane — or be swept away.</p>
    <div class="card-fan">${fan}</div>
    <div class="how-to">
      <div class="how-col"><h3>🃏 Play cards</h3><p>Spend ⚡ energy each round. Click a card, then a lane. Max 3 allies per lane.</p></div>
      <div class="how-col"><h3>🪸 Affinity +2</h3><p>Tide loves the Reef, Ember the Shore, Verdant the Canopy. Umbral strikes anywhere.</p></div>
      <div class="how-col"><h3>⚔ Clash</h3><p>After the Keeper plays, each lane compares power. The difference wounds the loser; 🛡 shield absorbs, Pierce ignores it.</p></div>
      <div class="how-col"><h3>⚡ Current Chain</h3><p>Play 2+ cards of one suit in a round for +1 power. Guard, Surge, Mend, Frost, Echo, Bloom — chain them!</p></div>
    </div>
    <div class="diff-row"><span class="diff-label">Difficulty:</span>${diffBtns}</div>
    <button class="start-btn" data-action="start">▶ Start Duel</button>
    <div class="title-keys">Keyboard: 1–7 select card · Q/W/E play to lane · Enter end turn · H help · M mute · R restart</div>
  </div>`;
}

export function renderGameOver(state) {
  const won = state.winner === 'player';
  const s = state.stats;
  const confetti = won ? Array.from({ length: 40 }, (_, i) =>
    `<span class="confetti" style="left:${(i * 37) % 100}%;animation-delay:${(i % 10) * 0.18}s;background:${['#2ea8ff', '#ff7a2f', '#3ddc74', '#b06bff', '#ffd23f'][i % 5]}"></span>`).join('') : '';
  return `
  <div class="overlay ${won ? 'overlay-win' : 'overlay-loss'}">
    ${confetti}
    <div class="overlay-card">
      <div class="overlay-icon">${won ? '🏆' : '🌊'}</div>
      <h2 class="overlay-title">${won ? 'VICTORY!' : 'DEFEAT'}</h2>
      <p class="overlay-text">${won ? 'The currents bow to you. The Keeper yields the shore.' : 'The tide takes another binder. The Keeper endures…'}</p>
      <div class="stat-grid">
        <div><b>${state.round}</b><span>rounds</span></div>
        <div><b>${s.damageDealt}</b><span>damage dealt</span></div>
        <div><b>${s.damageTaken}</b><span>damage taken</span></div>
        <div><b>${s.chains}</b><span>current chains</span></div>
        <div><b>${s.cardsPlayed}</b><span>cards played</span></div>
        <div><b>${state.player.life} ❤</b><span>your life left</span></div>
      </div>
      <button class="start-btn" data-action="play-again">↻ Play Again</button>
      <button class="small-btn overlay-menu" data-action="menu">Title screen</button>
    </div>
  </div>`;
}

export function renderHelp() {
  return `
  <div class="overlay overlay-help"><div class="overlay-card help-card">
    <h2 class="overlay-title small">How to play</h2>
    <p><b>Goal:</b> drop the Keeper to 0 ❤ before it drops you.</p>
    <p><b>Each round:</b> energy refills (3, +1 every 2 rounds, max 7 — you bind +1 extra for moving first), you draw 1. Play allies and sigils, then End Turn. The Keeper answers, then all 3 lanes clash.</p>
    <p><b>Clash:</b> higher lane power deals the difference as damage. 🛡 shield absorbs it — unless a <b>Pierce</b> ally is in the winning lane. Allies that fight or strike take 1 wear; at 0 power they retire.</p>
    <p><b>Affinity:</b> Tide +2 on the Reef, Ember +2 on the Shore, Verdant +2 on the Canopy.</p>
    <p><b>Keywords:</b> Guard +4 shield · Surge draw 1 · Mend heal 4 · Pierce ignores shield · Echo +1 per same-suit ally · Bloom +1 energy next round · Frost foes in lane −2 · Sigil instant effect.</p>
    <p><b>Current Chain:</b> 2nd+ card of a suit in one round gets +1 power.</p>
    <p><b>Read the Keeper:</b> its intent panel shows the lane it eyes and its favourite suit — counter it before you end your turn.</p>
    <button class="start-btn" data-action="close-help">Back to the duel</button>
  </div></div>`;
}
