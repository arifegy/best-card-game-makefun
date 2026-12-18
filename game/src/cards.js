// cards.js — suit definitions, the original card pool, and seeded deck building for TIDEBINDER.

export const SUITS = {
  tide:    { id: 'tide',    name: 'Tide',    icon: '🌊', glyph: '≋', color: '#2ea8ff', deep: '#0b4f8a', shape: 'wave' },
  ember:   { id: 'ember',   name: 'Ember',   icon: '🔥', glyph: '▲', color: '#ff7a2f', deep: '#8a2f0b', shape: 'flame' },
  verdant: { id: 'verdant', name: 'Verdant', icon: '🌿', glyph: '❦', color: '#3ddc74', deep: '#0f6b34', shape: 'leaf' },
  umbral:  { id: 'umbral',  name: 'Umbral',  icon: '🌙', glyph: '☾', color: '#b06bff', deep: '#4a1e8a', shape: 'moon' },
};

export const LANES = [
  { id: 'reef',   name: 'The Reef',   affinity: 'tide',    icon: '🪸', hint: 'Tide allies +2' },
  { id: 'shore',  name: 'The Shore',  affinity: 'ember',   icon: '🏖️', hint: 'Ember allies +2' },
  { id: 'canopy', name: 'The Canopy', affinity: 'verdant', icon: '🌳', hint: 'Verdant allies +2' },
];

// Each card: original name, suit, cost (energy), power, keyword, one-line effect text.
// kind: 'ally' stays on a lane; 'sigil' is an instant played onto a lane for its effect.
export const CARD_POOL = [
  { id: 'tidecaller',   name: 'Tidecaller',    suit: 'tide',    kind: 'ally',  cost: 2, power: 3, keyword: 'Surge',  text: 'Surge: draw a card.' },
  { id: 'reefwarden',   name: 'Reef Warden',   suit: 'tide',    kind: 'ally',  cost: 3, power: 4, keyword: 'Guard',  text: 'Guard: gain 4 shield.' },
  { id: 'undertow',     name: 'Undertow',      suit: 'tide',    kind: 'ally',  cost: 4, power: 5, keyword: 'Pierce', text: 'Pierce: lane damage ignores shield.' },
  { id: 'pearldiver',   name: 'Pearl Diver',   suit: 'tide',    kind: 'ally',  cost: 1, power: 2, keyword: 'Echo',   text: 'Echo: +1 per Tide ally you hold.' },
  { id: 'stormsurge',   name: 'Storm Surge',   suit: 'tide',    kind: 'sigil', cost: 3, power: 0, keyword: 'Sigil',  text: 'Sigil: deal 4 damage, draw 1.' },
  { id: 'emberfox',     name: 'Ember Fox',     suit: 'ember',   kind: 'ally',  cost: 1, power: 2, keyword: 'Echo',   text: 'Echo: +1 per Ember ally you hold.' },
  { id: 'ashknight',    name: 'Ash Knight',    suit: 'ember',   kind: 'ally',  cost: 3, power: 4, keyword: 'Guard',  text: 'Guard: gain 4 shield.' },
  { id: 'pyrebeast',    name: 'Pyre Beast',    suit: 'ember',   kind: 'ally',  cost: 5, power: 6, keyword: 'Pierce', text: 'Pierce: lane damage ignores shield.' },
  { id: 'cindersprite', name: 'Cinder Sprite', suit: 'ember',   kind: 'ally',  cost: 2, power: 3, keyword: 'Bloom',  text: 'Bloom: +1 energy next round.' },
  { id: 'wildfire',     name: 'Wildfire',      suit: 'ember',   kind: 'sigil', cost: 2, power: 0, keyword: 'Sigil',  text: 'Sigil: foes in lane lose 2 power.' },
  { id: 'mossgiant',    name: 'Moss Giant',    suit: 'verdant', kind: 'ally',  cost: 4, power: 5, keyword: 'Guard',  text: 'Guard: gain 4 shield.' },
  { id: 'thornweaver',  name: 'Thorn Weaver',  suit: 'verdant', kind: 'ally',  cost: 2, power: 3, keyword: 'Mend',   text: 'Mend: heal 4 life.' },
  { id: 'seedkeeper',   name: 'Seed Keeper',   suit: 'verdant', kind: 'ally',  cost: 1, power: 1, keyword: 'Bloom',  text: 'Bloom: +1 energy next round.' },
  { id: 'canopyroc',    name: 'Canopy Roc',    suit: 'verdant', kind: 'ally',  cost: 3, power: 4, keyword: 'Surge',  text: 'Surge: draw a card.' },
  { id: 'overgrowth',   name: 'Overgrowth',    suit: 'verdant', kind: 'sigil', cost: 2, power: 0, keyword: 'Sigil',  text: 'Sigil: heal 4, gain 2 shield.' },
  { id: 'moonshade',    name: 'Moon Shade',    suit: 'umbral',  kind: 'ally',  cost: 2, power: 3, keyword: 'Frost',  text: 'Frost: foes in lane -2 this round.' },
  { id: 'duskreaper',   name: 'Dusk Reaper',   suit: 'umbral',  kind: 'ally',  cost: 4, power: 5, keyword: 'Pierce', text: 'Pierce: lane damage ignores shield.' },
  { id: 'nightoracle',  name: 'Night Oracle',  suit: 'umbral',  kind: 'ally',  cost: 3, power: 3, keyword: 'Surge',  text: 'Surge: draw a card.' },
  { id: 'gloomwarden',  name: 'Gloom Warden',  suit: 'umbral',  kind: 'ally',  cost: 3, power: 4, keyword: 'Mend',   text: 'Mend: heal 4 life.' },
  { id: 'eclipse',      name: 'Eclipse',       suit: 'umbral',  kind: 'sigil', cost: 3, power: 0, keyword: 'Sigil',  text: 'Sigil: your lane allies +2.' },
  { id: 'saltgolem',    name: 'Salt Golem',    suit: 'tide',    kind: 'ally',  cost: 5, power: 7, keyword: 'Guard',  text: 'Guard: gain 4 shield.' },
  { id: 'magmahound',   name: 'Magma Hound',   suit: 'ember',   kind: 'ally',  cost: 4, power: 5, keyword: 'Frost',  text: 'Frost: foes in lane -2 this round.' },
];

export function cardById(id) {
  return CARD_POOL.find((c) => c.id === id) || null;
}

// Deterministic RNG so seeded games and screenshot stages are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffleWithRng(items, rng) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// A 28-card deck: every pool card once, plus a second copy of the cheap core.
export function buildDeck(rng) {
  const ids = CARD_POOL.map((c) => c.id);
  const extra = CARD_POOL.filter((c) => c.cost <= 2).map((c) => c.id);
  return shuffleWithRng(ids.concat(extra.slice(0, 28 - ids.length)), rng);
}
