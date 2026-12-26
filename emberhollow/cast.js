// How the fifty champions of roster.js look: one line each, read by the figure builder in models.js.
// beast: the kind of head · hair: [style, color, second color] · top: robe | coat | tunic | plate | fur | shell · hold: what is in the hands
const fur = (beast, skin, o) => ({ beast, skin, top: 'fur', ...o });
export const LOOKS = {
  aldric: { skin: 0xe8b890, hair: ['short', 0x5a3a22], beard: 0x5a3a22, top: 'plate', c: 0xb8c0cc, c2: 0xe3bf57, cape: 1, hold: 'great' },
  brakka: fur('ram', 0xb8a890, { fur2: 0x8a7a68, horns: 'ram', snout: .05, ears: 'none', fat: 1.22, hold: 'fists', belly: 0xd8ccb8, strap: 0x6a4a30 }),
  ysra: { skin: 0xeae2f2, hair: ['long', 0xdfefff, 0xb8d8f0], iris: 0x7ac8ff, top: 'plate', c: 0x8fc8f0, c2: 0xf4faff, hat: 'circlet', hold: 'mace', off: 'shield', glow: 0x9fe8ff, fat: 1.05 },
  dorn: { skin: 0xc88a5a, hair: ['bald'], beard: 0xc8502a, top: 'tunic', cloth: 'leather', c: 0x5a3a28, c2: 0xff8a3a, bare: 1, hold: 'hammer', glow: 0xff7a2a, fat: 1.15 },
  kessa: { skin: 0xd8a070, hair: ['braid', 0x2a4a3a, 0x3a6a4a], top: 'tunic', c: 0x4a7a4a, c2: 0xd8c070, hat: 'band', hc: 0x8ad06a, hold: 'spear' },
  torvald: { skin: 0xe0b090, hair: ['short', 0xe8e8e8], beard: 0xf0f0f0, top: 'coat', c: 0xe8c040, c2: 0x3a3a3a, hat: 'straw', hc: 0xe8c040, hold: 'lantern', glow: 0xffd76a, fat: 1.08 },
  mogg: { skin: 0x7aa060, hair: ['bald'], tusks: 1, top: 'fur', bare: 1, fat: 1.28, hold: 'club', legs: 0x5a4a34, iris: 0xffd040 },
  sable: { skin: 0xf0d0b8, hair: ['bob', 0x1c1822], top: 'coat', c: 0x6a3a8a, c2: 0xe8d8f8, hat: 'mask', hc: 0xf4f0fa, hold: 'sword', cape: 0x3a2050 },
  hilde: { skin: 0xf0c8a8, hair: ['braid', 0xf0d070, 0xd8b050], top: 'plate', c: 0xf0e8d0, c2: 0xe3bf57, cape: 0xfaf4e6, hat: 'circlet', hold: 'sword', off: 'shield', glow: 0xffe9a8 },
  ferrox: { bot: 1, top: 'plate', c: 0xb06a3a, c2: 0x5a5048, glow: 0x5ff2e4, fat: 1.32, hold: 'fists', legs: 0x6a4a34 },
  raska: fur('cat', 0xe0c088, { fur2: 0xb89058, ears: 'point', snout: .02, tail: 1, iris: 0x6ad0a0, strap: 0x8a5a3a, hat: 'band', hc: 0xc85a3a, hold: 'claws', belly: 0xf4e4c0 }),
  ulf: fur('wolf', 0x8a90a0, { fur2: 0x5a6070, ears: 'point', snout: .14, tail: 1, iris: 0xffd040, strap: 0x5a3a28, hold: 'claws', belly: 0xc8ccd8, fat: 1.12 }),
  nettle: { skin: 0xe0b898, hair: ['short', 0x8a4a2a], top: 'tunic', cloth: 'leather', c: 0x3a5a3a, c2: 0x8a6a40, hat: 'hood', hc: 0x2f4a30, cape: 0x2f4a30, hold: 'bow' },
  grub: fur('mole', 0x6a4a3a, { fur2: 0x4a3428, ears: 'none', snout: .16, muzzle: .7, nose: 0xf0a0a8, eye: .03, fat: 1.25, tall: .86, hat: 'helm', hc: 0xc8a040, hold: 'claws', strap: 0x8a6a40, glow: 0xffe08a }),
  vespa: fur('wasp', 0xf0c030, { fur2: 0x1a1a1a, scale: 1, ears: 'none', snout: .02, feel: 1, eye: .09, iris: 0x1a1a1a, wings: ['bug', 0xcfeaff], hat: 'crown', hold: 'spear', stripes: 0x1a1a1a, tall: .95 }),
  korr: fur('boar', 0x7a4a34, { fur2: 0x4a2a1c, ears: 'point', snout: .12, muzzle: 1.3, horns: 'tusk', nose: 0xd89a90, fat: 1.2, top: 'plate', c: 0x5a5048, c2: 0xb05a3a, hold: 'axe' }),
  ignar: fur('drake', 0xc8402a, { fur2: 0x8a2418, scale: 1, ears: 'none', snout: .14, horns: 'up', wings: ['bat', 0x8a2418], tail: 1, belly: 0xf0c070, iris: 0xffe040, hold: 'claws', tall: .92 }),
  moss: fur('turtle', 0x6a9a5a, { fur2: 0x4a7a44, scale: 1, ears: 'none', snout: .03, wide: 1.1, top: 'shell', c: 0x5a7a4a, c2: 0x8ab06a, belly: 0xe0d8a0, fat: 1.2, hold: 'fists', iris: 0x3a2a18 }),
  vael: { skin: 0xd0a888, hair: ['short', 0x1a1a20], top: 'coat', c: 0x1a4a4a, c2: 0x4ad0c0, hat: 'hood', hc: 0x123838, hold: 'daggers', veil: 0x123838, glow: 0x7ff5e0 },
  tarn: { skin: 0x9a6a4a, hair: ['braid', 0xf0f0f0, 0xd8d8e0], beard: 0xf0f0f0, top: 'tunic', cloth: 'fur', c: 0x3a5a8a, c2: 0xd8e8ff, bare: 1, hat: 'feathers', hc: 0x6ab0ff, hold: 'hammer', glow: 0x8fd0ff, fat: 1.1 },
  calla: { skin: 0xf0c0a0, hair: ['long', 0xe85a20, 0xffa040], iris: 0xff8a20, top: 'robe', c: 0x8a2a1a, c2: 0xe3bf57, hold: 'staff', glow: 0xff7a2a },
  aeris: { skin: 0xf0d8c8, hair: ['long', 0xcff0e8, 0xa0e0d0], iris: 0x4ac0b0, top: 'robe', c: 0x7ad0c0, c2: 0xf4fffc, hat: 'circlet', hold: 'fan', glow: 0xbff8ec },
  morwen: { skin: 0xd8d0d8, hair: ['long', 0x1a1820], iris: 0x9a6ad8, top: 'robe', c: 0x3a2a5a, c2: 0xd8d0c0, hat: 'hood', hc: 0x2a1c44, hold: 'staff', glow: 0xb48aff, skull: 1 },
  tock: { bot: 2, top: 'coat', c: 0xd0a040, c2: 0x6a4a20, glow: 0xfff0b0, hat: 'tophat', hc: 0x3a2a20, hold: 'staff', tall: .9, legs: 0x8a6a30, face: 1 },
  nihil: { void: 1, skin: 0x2a1a4a, top: 'robe', c: 0x1a1030, c2: 0x7a5aff, hat: 'halo', hold: 'orb', glow: 0xb48aff, legs: 0x120a24 },
  sirocco: { skin: 0x4a9ac8, hair: ['bald'], beard: 0x1a1a20, top: 'tunic', c: 0xe8c040, c2: 0xfff0c0, bare: 1, hat: 'turban', hc: 0xf8f4e8, hold: 'sword', legs: 0xf0e0c0, glow: 0xffd76a },
  iola: { skin: 0xe8c8b0, hair: ['bun', 0xb8d8f0, 0xdfefff], iris: 0x4ac8e8, top: 'robe', c: 0xd8f0f8, c2: 0x7ae8ff, hat: 'circlet', hold: 'staff', glow: 0x7ae8ff },
  drusk: { skin: 0xd8c8b0, hair: ['short', 0x1a1a1a], top: 'coat', c: 0x2a2a2a, c2: 0x5a4a34, hat: 'beak', hc: 0x3a3028, hold: 'vial', glow: 0x8aff5a },
  kiri: { skin: 0xf0d0b0, hair: ['braid', 0x1a1a20], top: 'robe', c: 0xe8f0f0, c2: 0x3aa890, hat: 'straw', hc: 0xd8c080, hold: 'sword' },
  velvet: { skin: 0xc89878, hair: ['bob', 0x3a1a2a, 0xd04a8a], top: 'coat', c: 0x2a1a2a, c2: 0xd04a8a, hat: 'mask', hc: 0x141018, hold: 'daggers', cape: 0xd04a8a },
  tamsin: { skin: 0xe8b890, hair: ['braid', 0x7a4a2a, 0x9a6a3a], top: 'tunic', c: 0x5a8a4a, c2: 0xd8c070, hat: 'plume', hc: 0x4a7a3a, cape: 0x3a5a30, hold: 'bow' },
  jasper: { skin: 0xd8a880, hair: ['short', 0x1a1a1a], beard: 0x1a1a1a, top: 'coat', c: 0x8a3a2a, c2: 0xe3bf57, hat: 'tricorn', hc: 0x2a2020, hold: 'gun' },
  wren: { skin: 0xf0c8a0, hair: ['short', 0xe8c860, 0xf8e080], top: 'tunic', c: 0xa8c868, c2: 0x8a5a3a, hat: 'cap', hc: 0x5a8a4a, hold: 'sling', tall: .82 },
  calyx: { skin: 0xc8e8a8, hair: ['long', 0xff8ab8, 0xffc0d8], iris: 0xe04a8a, top: 'robe', c: 0x6aa04a, c2: 0xff9ac4, hat: 'flowers', hold: 'bow', glow: 0xff9ac4 },
  rhett: { skin: 0xc89068, hair: ['short', 0x2a1c14], top: 'coat', c: 0x3a5a7a, c2: 0xd8a040, hat: 'goggles', hold: 'gun', glow: 0x5ac8ff },
  sunniva: { skin: 0xd8a070, hair: ['long', 0xf8d870, 0xffe9a0], top: 'plate', c: 0xf0c860, c2: 0xfff4c8, cape: 0xe8782a, hat: 'circlet', hold: 'spear', off: 'shield', glow: 0xffd76a },
  marrow: { skin: 0xe8e0c8, hair: ['bald'], sockets: 1, top: 'coat', c: 0x4a4a50, c2: 0x8a8a90, hat: 'hood', hc: 0x3a3a42, cape: 0x3a3a42, hold: 'bow', glow: 0x7fd8ff, bare: 1 },
  pippa: { skin: 0xf0c8b0, hair: ['bun', 0xff7ab0, 0xffa8cc], top: 'coat', c: 0xe8402a, c2: 0xffd040, hat: 'goggles', hold: 'gun', tall: .9, glow: 0xff5aa8 },
  halvard: { skin: 0xd09a78, hair: ['short', 0x9a9aa0], beard: 0xb0b0b8, top: 'coat', c: 0x2a4060, c2: 0xc8b890, hat: 'cap', hc: 0x1c2c44, hold: 'harpoon', fat: 1.18 },
  kestrel: { skin: 0xe8c0a0, hair: ['short', 0x7a5030], top: 'tunic', c: 0x4a78c8, c2: 0xe8d8b0, hat: 'goggles', wings: ['feather', 0x8a6040], hold: 'daggers' },
  bryony: { skin: 0xe0c0a0, hair: ['long', 0x2a5a3a, 0x3a7a4a], iris: 0x5aa03a, top: 'robe', c: 0x5a6a3a, c2: 0x8a5a3a, hat: 'wizard', hc: 0x4a5a2a, hold: 'staff', glow: 0x9ae05a },
  reverie: { skin: 0xf0d8d0, hair: ['long', 0xd0a8ff, 0xe8d0ff], iris: 0x9a6ad8, top: 'robe', c: 0xe0d0ff, c2: 0xe3bf57, hat: 'circlet', hold: 'harp', glow: 0xe8c8ff },
  alder: { skin: 0xd8a070, hair: ['bald'], top: 'robe', c: 0xe88a3a, c2: 0x8a3a1a, bare: 1, hold: 'staff', beads: 1 },
  tilly: { skin: 0xf0c8a8, hair: ['short', 0x3ac0a8, 0x6ae0c8], top: 'tunic', c: 0x6a7a8a, c2: 0xd8a040, hat: 'goggles', hold: 'wrench', tall: .88, pack: 0x5a4a3a, glow: 0x5ad0b0 },
  vey: { skin: 0xe8c0a0, hair: ['bald'], top: 'robe', c: 0x2a2a30, c2: 0xf4f0e8, hat: 'hood', hc: 0x1c1c22, hold: 'bell', fat: 1.1, glow: 0xffd76a },
  oriel: { skin: 0xd8f0ff, hair: ['long', 0xfff0c8, 0xffffff], iris: 0x7ac8ff, top: 'robe', c: 0xffffff, c2: 0xe3bf57, hat: 'halo', wings: ['feather', 0xdff4ff], hold: 'staff', glow: 0xfff3b8 },
  gribble: fur('frog', 0x6ac04a, { fur2: 0x4a9a34, scale: 1, ears: 'none', snout: .0, wide: 1.25, eye: .1, iris: 0xffd040, belly: 0xf0e890, tall: .85, hold: 'staff', glow: 0x9aff6a, skull: 1 }),
  yara: { skin: 0xb07850, hair: ['long', 0x1a1a20], top: 'robe', c: 0xe0c890, c2: 0x3a6a9a, hat: 'hood', hc: 0xe8c070, hold: 'orb', glow: 0x8ad0ff },
  otto: { skin: 0xf0c0a0, hair: ['bald'], beard: 0x8a5a3a, top: 'tunic', c: 0xf0f0e8, c2: 0x8a8a90, hat: 'pot', hold: 'ladle', off: 'shield', fat: 1.32 },
  maris: { skin: 0xc89870, hair: ['long', 0x2a7ab0, 0x5ab0d8], iris: 0x3ab0c8, top: 'tunic', c: 0x3ab0b0, c2: 0xfff4e0, bare: 1, hat: 'circlet', hold: 'trident', glow: 0x9ff0f0 }
};
// Colors of effects, the glyphs that fly around, and the pitch and pace of the voice
const SIGNS = ['✦✧', '◆◇', '★☆', '●○', '▲◆', '❀✿', '✚✦', '☾★'];
export const THEMES = {}, TONES = {};
const TINT = { aldric: [0xc8d0dc, 0x9cc4ff], brakka: [0xb8a890, 0xffe0b0], ysra: [0x8fd4ff, 0xf0faff], dorn: [0xff7a2a, 0xffd878], kessa: [0x6fbf7a, 0xe4ff9a], torvald: [0xffd76a, 0xfff6d8], mogg: [0x7aa85a, 0xd8f0a0], sable: [0xb04ad0, 0xf0c8ff], hilde: [0xffe9a8, 0xffffff], ferrox: [0xc87a4a, 0x5ff2e4],
  raska: [0xe0b060, 0xfff0c0], ulf: [0x9aa4b8, 0xff5a5a], nettle: [0x5a8a5a, 0xd8f0a0], grub: [0x8a6a4a, 0xffe08a], vespa: [0xffc83a, 0xfff6c0], korr: [0xb05a3a, 0xffc890], ignar: [0xff5a2a, 0xffd27a], moss: [0x5a9a6a, 0xc8f0a8], vael: [0x4ad0c0, 0xb48aff], tarn: [0x6ab0ff, 0xf0f8ff],
  calla: [0xff6a2a, 0xffe08a], aeris: [0x9af0e0, 0xffffff], morwen: [0x9a7ad8, 0xe8e0c8], tock: [0xe8c060, 0xfff6d8], nihil: [0x7a5aff, 0xff7ad8], sirocco: [0xe8c078, 0xfff4d0], iola: [0x7ae8ff, 0xffffff], drusk: [0x8ad04a, 0xe4ff9a], kiri: [0x8ae0c8, 0xffffff], velvet: [0xd04a8a, 0xffc0dc],
  tamsin: [0x7ab05a, 0xf0ffc0], jasper: [0xd08a3a, 0xffe0a0], wren: [0xa8d06a, 0xfff0c0], calyx: [0xff9ac4, 0xc8f0a0], rhett: [0x5ac8ff, 0xffffff], sunniva: [0xffc85a, 0xfff6d8], marrow: [0xc8c0a8, 0x7fd8ff], pippa: [0xff5aa8, 0xffe45c], halvard: [0x5a8ab0, 0xd8f0ff], kestrel: [0x8ab8ff, 0xffffff],
  bryony: [0x6ab04a, 0xe4ff9a], reverie: [0xc88aff, 0xffe9a8], alder: [0xe8a05a, 0xfff0c8], tilly: [0x5ad0b0, 0xffe08a], vey: [0xd8b060, 0xfff6d8], oriel: [0xfff0c8, 0xbfe8ff], gribble: [0x7ad04a, 0xfff08a], yara: [0xe8b85a, 0x8ad0ff], otto: [0xe86a4a, 0xfff0c8], maris: [0x5ad8e8, 0xffffff] };
const DEEP = new Set(['brakka', 'mogg', 'ferrox', 'torvald', 'korr', 'moss', 'grub', 'halvard', 'otto', 'tarn', 'dorn', 'ulf', 'aldric', 'nihil', 'drusk', 'sirocco']), HIGH = new Set(['wren', 'pippa', 'tilly', 'vespa', 'gribble', 'kestrel', 'tock', 'ignar']);
Object.keys(LOOKS).forEach((id, i) => { THEMES[id] = [...TINT[id], SIGNS[i % SIGNS.length]]; TONES[id] = DEEP.has(id) ? [.55 + i % 3 * .06, .9 + i % 4 * .04] : HIGH.has(id) ? [1.4 + i % 3 * .08, 1.08 + i % 4 * .04] : [.9 + i % 5 * .08, .95 + i % 4 * .04]; });
// Two more looks for each: a palette from dark to light, something for the head, the color of the glow
const PAINT = [['Ember', [0x4a1206, 0xd8501a, 0xffd890], 'horns', 0xff8a3a], ['Frost', [0x1c3a5c, 0x7ab8e8, 0xf0faff], 'none', 0xbfe8ff], ['Jade', [0x0e3a2a, 0x3aa878, 0xd8ffe8], 'flower', 0x7dffb0], ['Royal Gold', [0x4a3008, 0xc8922e, 0xffe9a8], 'crown', 0xffd76a], ['Shadow', [0x0a0a14, 0x3a2a5a, 0xb48aff], 'none', 0xb48aff], ['Blossom', [0x7a2a52, 0xf08ab8, 0xfff0f6], 'flower', 0xffa8d0], ['Ocean', [0x06283c, 0x1a8ab0, 0xa8f0f0], 'none', 0x5ff2e4], ['Moonlight', [0x1a1c3a, 0x8a90c8, 0xf4f4ff], 'halo', 0xd8dcff]];
export const DRESS = {}; Object.keys(LOOKS).forEach((id, i) => { DRESS[id] = [PAINT[i % 8], PAINT[((i * 3 + 4) % 8 === i % 8 ? i + 3 : i * 3 + 4) % 8]].map(([name, colors, wear, glow]) => [name, colors, LOOKS[id].hat && wear !== 'none' ? 'none' : wear, {}, {}, glow]); });
