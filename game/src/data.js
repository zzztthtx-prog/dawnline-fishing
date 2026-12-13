// Dawnline data: species, fishing spots, weather and shop gear.
// Every name here is invented for this game; colours drive the
// procedural fish painter in fish.js.

export const SPECIES = [
  { id: 'glass-minnow', name: 'Glass Minnow', shape: 'slim', rarity: 0,
    body: '#bfe6ef', belly: '#eefbfd', fin: '#7fc4d8', mark: 'stripe', markColor: '#5aa7c4',
    minKg: 0.08, maxKg: 0.4, baseValue: 6, depth: [0.05, 0.35], spots: ['reeds', 'open'], fight: 0.35,
    blurb: 'Nearly see-through; the lake shows through it.' },
  { id: 'ember-perch', name: 'Ember Perch', shape: 'perch', rarity: 0,
    body: '#e8833a', belly: '#f7c873', fin: '#c45a1e', mark: 'bars', markColor: '#8a3c14',
    minKg: 0.3, maxKg: 1.6, baseValue: 14, depth: [0.15, 0.55], spots: ['reeds', 'open'], fight: 0.55,
    blurb: 'Burns orange at first light, fades by noon.' },
  { id: 'mossback-carp', name: 'Mossback Carp', shape: 'round', rarity: 1,
    body: '#7d8f4e', belly: '#d8d9a8', fin: '#5c6e38', mark: 'scales', markColor: '#66783f',
    minKg: 1.2, maxKg: 5.5, baseValue: 26, depth: [0.45, 0.9], spots: ['reeds', 'channel'], fight: 0.8,
    blurb: 'Wears the lake bed like a slow green coat.' },
  { id: 'silver-darter', name: 'Silver Darter', shape: 'slim', rarity: 1,
    body: '#c9d6e2', belly: '#f4f8fb', fin: '#8fa9bd', mark: 'stripe', markColor: '#4d6f8a',
    minKg: 0.4, maxKg: 1.9, baseValue: 22, depth: [0.1, 0.45], spots: ['open'], fight: 0.7,
    blurb: 'Fast enough to leave its own reflection behind.' },
  { id: 'dusk-catfish', name: 'Dusk Catfish', shape: 'cat', rarity: 2,
    body: '#4a4e6d', belly: '#9aa0bd', fin: '#343854', mark: 'spots', markColor: '#2b2e47',
    minKg: 2.0, maxKg: 9.0, baseValue: 48, depth: [0.6, 1.0], spots: ['channel', 'reeds'], fight: 1.1,
    blurb: 'Whiskers first, questions later.' },
  { id: 'lantern-eel', name: 'Lantern Eel', shape: 'eel', rarity: 2,
    body: '#2e6f6a', belly: '#a8e0c8', fin: '#1f4f4a', mark: 'glow', markColor: '#ffe9a3',
    minKg: 0.8, maxKg: 3.4, baseValue: 55, depth: [0.55, 1.0], spots: ['channel'], fight: 1.0,
    blurb: 'Carries a row of small lit windows down its side.' },
  { id: 'crown-trout', name: 'Crown Trout', shape: 'trout', rarity: 2,
    body: '#8a6fb8', belly: '#e6d9f5', fin: '#6a4f96', mark: 'spots', markColor: '#f2c14e',
    minKg: 0.9, maxKg: 4.2, baseValue: 62, depth: [0.25, 0.7], spots: ['open', 'channel'], fight: 1.15,
    blurb: 'Gold-flecked, purple-backed, entirely unbothered.' },
  { id: 'reed-pike', name: 'Reed Pike', shape: 'pike', rarity: 1,
    body: '#5e7d46', belly: '#e3e8c8', fin: '#425c30', mark: 'spots', markColor: '#d9e6b0',
    minKg: 1.0, maxKg: 6.0, baseValue: 38, depth: [0.2, 0.6], spots: ['reeds'], fight: 1.0,
    blurb: 'A green arrow that lives between the stems.' },
  { id: 'moon-koi', name: 'Moon Koi', shape: 'round', rarity: 3,
    body: '#f2ede2', belly: '#ffffff', fin: '#e0d4bc', mark: 'patch', markColor: '#d84f35',
    minKg: 1.5, maxKg: 6.5, baseValue: 140, depth: [0.3, 0.8], spots: ['open', 'reeds'], fight: 1.25,
    blurb: 'One red moon painted on a white flank.' },
  { id: 'old-ferryman', name: 'The Old Ferryman', shape: 'cat', rarity: 4,
    body: '#3d5a73', belly: '#c8d8e2', fin: '#2a4156', mark: 'glow', markColor: '#ffd97a',
    minKg: 8.0, maxKg: 18.0, baseValue: 420, depth: [0.7, 1.0], spots: ['channel'], fight: 1.7,
    blurb: 'The lake legend. It has carried every dawn across.' },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['#b8c4cc', '#7fc97f', '#5aa7e8', '#b07fe8', '#f2c14e'];

export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', key: '1', depthMax: 0.62, tint: '#2e7d6b',
    note: 'Shallow and weedy. Perch, pike and carp cruise the stems.' },
  { id: 'open', name: 'Open Water', key: '2', depthMax: 0.85, tint: '#2a6f9e',
    note: 'Bright mid-water. Darters and crown trout run here.' },
  { id: 'channel', name: 'Deep Channel', key: '3', depthMax: 1.0, tint: '#1d4e73',
    note: 'The old river bed. Eels, catfish — and something older.' },
];

export const WEATHERS = [
  { id: 'calm', name: 'Calm dawn', bite: 1.0, rare: 1.0, icon: 'sun' },
  { id: 'breeze', name: 'Light breeze', bite: 1.25, rare: 1.0, icon: 'wind' },
  { id: 'rain', name: 'Soft rain', bite: 1.45, rare: 1.3, icon: 'rain' },
  { id: 'golden', name: 'Golden hour', bite: 1.15, rare: 1.8, icon: 'gold' },
];

export const GEAR = [
  { id: 'rod', name: 'Rod', icon: 'rod', max: 4,
    tiers: ['Bamboo Cane', 'Willow Rod', 'Carbon Dawn', 'Ferryman\u2019s Rod', 'First-Light Rod'],
    prices: [0, 60, 150, 320, 650],
    effect: (lvl) => `Cast +${lvl * 12}%, reel +${lvl * 10}%` },
  { id: 'line', name: 'Line', icon: 'line', max: 4,
    tiers: ['Cotton Twine', 'Braided Silk', 'Riverwire', 'Deepwater Braid', 'Moonthread'],
    prices: [0, 50, 130, 280, 560],
    effect: (lvl) => `Line strength +${lvl * 22}%` },
  { id: 'bait', name: 'Bait', icon: 'bait', max: 4,
    tiers: ['Bread Crumb', 'Worm Tin', 'Ember Grubs', 'Lantern Lure', 'Moon Moth'],
    prices: [0, 45, 120, 260, 520],
    effect: (lvl) => `Bites +${lvl * 18}%, rare +${lvl * 14}%` },
  { id: 'creel', name: 'Creel', icon: 'creel', max: 3,
    tiers: ['Cloth Sack', 'Wicker Creel', 'Iced Chest', 'Harbour Crate'],
    prices: [0, 80, 200, 420],
    effect: (lvl) => `Catch value +${lvl * 15}%` },
];

export const DAY_START = 5.5;   // 05:30
export const DAY_END = 19.5;    // 19:30
export const CAST_MINUTES = 22; // clock cost of one cast

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}
