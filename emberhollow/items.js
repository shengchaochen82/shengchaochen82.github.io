// Equipment in tiers: 0 consumables, 1 parts, 2 combinations of parts, 3 finished pieces with an effect of their own.
// from: what it is made of. Owned parts reduce the price. icon: place on art/items.webp.
export const ITEMS = {
  coffee: { name: 'Healing Potion', tier: 0, icon: 36, cost: 50, use: true, text: 'Restores 150 health over 8 s. Drink one with the key 1.' },
  elixir: { name: 'Ember Elixir', tier: 0, icon: 107, cost: 500, use: true, text: 'Takes effect at once: for three minutes +25 attack damage, +40 ability power, and +200 health.' },
  // The vision game (sight.js), only where there is fog. A watchfire is carried, one at a time, and set with the key 2; the two trinkets cost nothing and take each other's place on the key 4.
  // art: a cell of the ability sheets (art/icons*.webp) to show instead of the item picture
  hooded: { name: 'Hooded Lantern', tier: 0, sight: true, art: 242, icon: 76, cost: 0, use: true, text: 'Your trinket, on the key 4, free of charge. Sets a lantern at the pointer, up to 6 meters away, that only your team can see. It lights the ground around it for 90 seconds, not through walls, and looks into tall grass only when it stands in it. You carry two; a new one comes about every 90 seconds, sooner late in the match. Three of yours stand at once.' },
  spyglass: { name: "Seeker's Glass", tier: 0, sight: true, art: 241, icon: 6, cost: 0, use: true, text: 'The other trinket, on the key 4, free of charge. For 8 seconds it finds enemy lanterns and traps within 8 meters of you and puts them out, and shows hidden champions as outlines. Ready again after about 75 seconds, sooner late in the match.' },
  watchfire: { name: 'Watchfire', tier: 0, sight: true, art: 298, icon: 52, cost: 75, use: true, text: 'Carry one and set it with the key 2. Everybody can see it and it never burns out. It shows hidden champions, lanterns, and traps around it and puts enemy lanterns out. One of yours stands at a time.' },

  ring: { name: 'Silver Ring', tier: 1, start: 1, icon: 48, cost: 400, ap: 14, hp: 70, mana: 100 },
  militia: { name: 'Militia Blade', tier: 1, start: 1, icon: 49, cost: 450, ad: 9, hp: 80, steal: .03 },
  oak: { name: 'Oak Shield', tier: 1, start: 1, icon: 50, cost: 450, hp: 110, armor: 5, regen: 4 },
  knife: { name: "Hunter's Knife", tier: 1, start: 1, icon: 47, cost: 400, ad: 8, as: .08, beast: .2, text: 'You deal 20% more damage to beasts.' },
  charm: { name: 'Moss Ring', tier: 1, start: 1, icon: 46, cost: 400, hp: 60, ap: 8, regen: 2, purse: 1.2, text: 'Earns a little extra gold all the time.' },
  ember: { name: 'Ember Shard', tier: 1, icon: 37, cost: 400, ap: 20 },
  sword: { name: 'Shortsword', tier: 1, icon: 38, cost: 350, ad: 10 },
  ruby: { name: 'Ruby Heart', tier: 1, icon: 39, cost: 400, hp: 150 },
  chain: { name: 'Chain Shirt', tier: 1, icon: 40, cost: 300, armor: 17 },
  cloth: { name: 'Ward Cloth', tier: 1, icon: 41, cost: 400, mr: 20 },
  gloves: { name: 'Quick Gloves', tier: 1, icon: 42, cost: 300, as: .12 },
  feather: { name: 'Keen Feather', tier: 1, icon: 43, cost: 550, crit: .12 },
  dew: { name: 'Dewdrop', tier: 1, icon: 44, cost: 300, mana: 220 },
  socks: { name: 'Leather Boots', tier: 1, icon: 45, cost: 300, ms: .4, shoes: 1 },
  orb: { name: 'Sunstone Orb', tier: 1, icon: 51, cost: 850, ap: 42 },
  hatchet: { name: 'War Hatchet', tier: 1, icon: 53, cost: 875, ad: 25 },

  rod: { name: 'Flame Rod', tier: 2, icon: 52, cost: 1250, from: ['ember', 'ember'], ap: 60 },
  fang: { name: 'Vampire Fang', tier: 2, icon: 54, cost: 950, from: ['sword'], ad: 18, steal: .08 },
  daggers: { name: 'Twin Daggers', tier: 2, icon: 55, cost: 850, from: ['gloves', 'gloves'], as: .28 },
  breast: { name: 'Iron Breastplate', tier: 2, icon: 56, cost: 800, from: ['chain'], armor: 40 },
  mantle: { name: 'Night Mantle', tier: 2, icon: 57, cost: 900, from: ['cloth'], mr: 42 },
  belt: { name: 'Troll Girdle', tier: 2, icon: 58, cost: 900, from: ['ruby'], hp: 350 },
  hilt: { name: 'Rune Hilt', tier: 2, icon: 59, cost: 1000, from: ['dew'], mana: 200, haste: 10, blade: .6, text: 'After an ability, your next attack deals 60% extra damage.' },
  pick: { name: "Miner's Pick", tier: 2, icon: 60, cost: 1250, from: ['sword', 'sword'], ad: 24, drill: .18, text: 'Your physical damage ignores 18% of armor.' },
  prism: { name: 'Void Prism', tier: 2, icon: 61, cost: 1250, from: ['ember', 'ember'], ap: 32, pierce: .15, text: 'Your magic damage ignores 15% of resistance.' },
  chalice: { name: "Healer's Chalice", tier: 2, icon: 62, cost: 950, from: ['cloth', 'dew'], mr: 20, mana: 240, nurse: .1, text: 'Your heals and shields are 10% stronger.' },
  frost: { name: 'Frost Gem', tier: 2, icon: 63, cost: 1000, from: ['ember', 'ruby'], ap: 24, hp: 180 },
  spurs: { name: 'Golden Spurs', tier: 2, icon: 64, cost: 1050, from: ['sword', 'ruby'], ad: 14, hp: 180, ms: .15 },
  lens: { name: "Seer's Glass", tier: 2, icon: 6, cost: 900, from: ['ember', 'dew'], ap: 24, mana: 260, haste: 10 },
  quiver: { name: 'Gilded Arrows', tier: 2, icon: 28, cost: 1150, from: ['feather', 'gloves'], crit: .18, as: .15 },
  hooked: { name: 'Hooked Dagger', tier: 2, icon: 27, cost: 850, from: ['sword'], ad: 18, rend: .4, text: 'Whoever you hurt is healed 40% less for three seconds.' },
  vest: { name: 'Quilted Vest', tier: 2, icon: 15, cost: 1000, from: ['ruby', 'chain'], hp: 240, armor: 28 },
  veil: { name: 'Twilight Veil', tier: 2, icon: 16, cost: 1100, from: ['ruby', 'cloth'], hp: 220, mr: 32 },
  crest: { name: "Wayfarer's Watch", tier: 2, icon: 14, cost: 900, from: ['ruby'], hp: 200, haste: 12 },

  boots: { name: 'Swift Boots', tier: 2, icon: 70, cost: 900, from: ['socks'], ms: 1.05, shoes: 1 },
  greaves: { name: 'Iron Greaves', tier: 3, icon: 65, cost: 1200, from: ['socks', 'chain'], ms: .9, armor: 28, shoes: 1, dull: .08, text: 'Attacks hurt 8% less.' },
  sandals: { name: 'Monk Sandals', tier: 3, icon: 66, cost: 1250, from: ['socks', 'cloth'], ms: .9, mr: 30, shoes: 1, tough: .25, text: 'Stuns and slows end 25% sooner.' },
  wings: { name: 'Winged Sandals', tier: 3, icon: 67, cost: 1150, from: ['socks', 'gloves'], ms: .9, as: .3, shoes: 1 },
  storm: { name: 'Storm Boots', tier: 3, icon: 68, cost: 1200, from: ['socks', 'ember'], ms: .9, ap: 18, pierce: .1, shoes: 1, text: 'Your magic damage ignores 10% of resistance.' },
  star: { name: 'Stargazer Slippers', tier: 3, icon: 69, cost: 1000, from: ['socks', 'dew'], ms: .9, haste: 20, shoes: 1 },

  orrery: { name: "Archmage's Orrery", tier: 3, icon: 23, cost: 3300, from: ['rod', 'orb'], ap: 115, power: .25, text: 'Ability power rises by another 25%.' },
  tempest: { name: 'Tempest Staff', tier: 3, icon: 72, cost: 2900, from: ['lens', 'rod'], ap: 95, mana: 400, haste: 10, echo: 10, text: 'Every 10 seconds an ability sets off a shock that hurts the target and everyone around it.' },
  mask: { name: 'Mask of Cinders', tier: 3, icon: 73, cost: 2700, from: ['rod', 'ruby'], ap: 75, hp: 250, burn: .035, text: 'Abilities set enemies on fire: 3.5% of their health over three seconds.' },
  hollow: { name: 'Hollow Scepter', tier: 3, icon: 74, cost: 2800, from: ['prism', 'orb'], ap: 80, pierce: .35, text: 'Your magic damage ignores 35% of resistance.' },
  hourglass: { name: 'Frozen Hourglass', tier: 3, icon: 75, cost: 3000, from: ['rod', 'breast'], ap: 95, armor: 45, stasis: 120, text: 'Once every two minutes, close to death, you turn to ice: untouchable for two seconds.' },
  lantern: { name: 'Thunder Lantern', tier: 3, icon: 76, cost: 2800, from: ['prism', 'frost'], ap: 90, hp: 150, cruel: .2, text: 'Your damage to enemies below 40% health is 20% higher.' },
  winter: { name: 'Winter Scepter', tier: 3, icon: 77, cost: 2700, from: ['frost', 'belt'], ap: 70, hp: 420, rime: .25, text: 'Abilities slow by 25% for a second.' },
  reliquary: { name: 'Soul Reliquary', tier: 3, icon: 80, cost: 2800, from: ['frost', 'crest'], ap: 75, hp: 320, haste: 12, drain: .12, text: 'Heals you for 12% of the damage of your abilities.' },
  crown: { name: 'Crystal Crown', tier: 3, icon: 71, cost: 2800, from: ['rod', 'veil'], ap: 85, hp: 200, mr: 30, veil: 40, text: 'Swallows one enemy ability completely every 40 seconds.' },
  candle: { name: 'Hexed Candle', tier: 3, icon: 24, cost: 2400, from: ['rod', 'lens'], ap: 80, haste: 15, rend: .4, text: 'Whoever you hurt is healed 40% less for three seconds.' },
  moon: { name: 'Moon Blade', tier: 3, icon: 81, cost: 2900, from: ['daggers', 'rod'], ap: 75, as: .5, hit: 18, hitap: .18, text: 'Every attack deals extra magic damage that grows with ability power.' },
  lich: { name: 'Witchblade', tier: 3, icon: 12, cost: 2900, from: ['hilt', 'orb'], ap: 85, haste: 12, ms: .3, blade: .75, bladeap: .45, text: 'After an ability, your next attack deals 75% extra damage plus part of your ability power.' },
  goblet: { name: 'Golden Goblet', tier: 3, icon: 78, cost: 2300, from: ['chalice', 'lens'], ap: 45, mana: 450, mr: 25, haste: 20, nurse: .2, text: 'Your heals and shields are 20% stronger.' },
  wreath: { name: 'Silver Wreath', tier: 3, icon: 79, cost: 2300, from: ['chalice', 'ember'], ap: 50, haste: 15, nurse: .1, bless: .25, text: 'Teammates you heal or shield attack 25% faster for four seconds.' },

  king: { name: "Giant's Bane", tier: 3, icon: 82, cost: 3000, from: ['fang', 'daggers'], ad: 40, as: .28, steal: .09, giant: .05, text: 'Attacks also deal 5% of the current health of the target.' },
  crimson: { name: 'Crimson Blade', tier: 3, icon: 83, cost: 3100, from: ['fang', 'hatchet'], ad: 65, crit: .2, steal: .18, text: 'Attacks heal you.' },
  windbow: { name: 'Windsong Bow', tier: 3, icon: 84, cost: 2600, from: ['quiver', 'daggers'], as: .48, crit: .25, ghost: .08, text: 'Attacks may strike much harder, and you walk 8% faster.' },
  javelin: { name: 'Lightning Javelin', tier: 3, icon: 85, cost: 2900, from: ['quiver', 'hatchet'], ad: 42, crit: .25, as: .2, bolt: 90, text: 'Every fourth attack fires a bolt that jumps to three more enemies.' },
  mace: { name: 'Shieldcrusher', tier: 3, icon: 86, cost: 2900, from: ['spurs', 'crest'], ad: 48, hp: 380, haste: 15, shred: .05, text: 'Every hit cuts 5% of the armor of the target, up to 30%.' },
  edge: { name: "Executioner's Edge", tier: 3, icon: 87, cost: 3300, from: ['hatchet', 'quiver'], ad: 70, crit: .25, critx: .4, text: 'Critical strikes deal another 40% damage.' },
  scythe: { name: 'Reaper Scythe', tier: 3, icon: 88, cost: 2900, from: ['fang', 'crest'], ad: 60, hp: 150, haste: 20, drain: .1, text: 'Heals you for 10% of the damage of your abilities.' },
  rage: { name: 'Raging Blades', tier: 3, icon: 89, cost: 2800, from: ['daggers', 'sword'], ad: 30, as: .42, hit: 28, text: 'Every attack deals 28 extra magic damage.' },
  serrated: { name: 'Serrated Knife', tier: 3, icon: 90, cost: 2700, from: ['pick', 'sword'], ad: 58, haste: 10, drill: .22, sprint: .2, text: 'Ignores 22% of armor, and out of a fight you run 20% faster.' },
  axe: { name: 'Half-Moon Axe', tier: 3, icon: 91, cost: 3000, from: ['hatchet', 'spurs'], ad: 58, hp: 300, cleave: .4, text: 'Attacks also hit everyone around the target for 40% of the damage.' },
  trinity: { name: 'Threefold Crest', tier: 3, icon: 92, cost: 3300, from: ['hilt', 'spurs'], ad: 36, hp: 320, as: .3, haste: 15, blade: 1, text: 'After an ability, your next attack deals double damage.' },
  dusk: { name: 'Cloak of Dusk', tier: 3, icon: 93, cost: 2800, from: ['pick', 'ruby'], ad: 52, hp: 250, drill: .15, veil: 40, text: 'Ignores 15% of armor and swallows one enemy ability every 40 seconds.' },
  phoenix: { name: 'Phoenix Feather', tier: 3, icon: 94, cost: 3100, from: ['hatchet', 'breast'], ad: 45, armor: 42, revive: 240, text: 'Once every four minutes you rise from the ashes with 45% health.' },
  maw: { name: 'Spellguard', tier: 3, icon: 95, cost: 2900, from: ['hatchet', 'mantle'], ad: 52, mr: 45, haste: 10, lifeline: .25, text: 'When you fall below 30% health, a shield catches you. Ready again after 90 seconds.' },
  hammer: { name: 'Titan Hammer', tier: 3, icon: 26, cost: 3000, from: ['hatchet', 'belt'], ad: 45, hp: 450, lifeline: .3, text: 'When you fall below 30% health, a shield catches you. Ready again after 90 seconds.' },
  warlord: { name: 'Warlord Pauldrons', tier: 3, icon: 105, cost: 3000, from: ['belt', 'hatchet'], ad: 30, hp: 600, titan: .022, text: 'Gains attack damage equal to 2.2% of maximum health.' },
  saber: { name: 'Duskfall Saber', tier: 3, icon: 96, cost: 2800, from: ['daggers', 'mantle'], as: .42, mr: 45, hit: 30, tough: .2, text: 'Every attack deals 30 extra magic damage. Stuns and slows end 20% sooner.' },
  breaker: { name: 'Armor Breaker', tier: 3, icon: 30, cost: 2900, from: ['pick', 'feather'], ad: 45, crit: .2, drill: .35, text: 'Your physical damage ignores 35% of armor.' },
  siege: { name: 'Siege Cannon', tier: 3, icon: 29, cost: 2800, from: ['quiver', 'sword'], ad: 32, crit: .25, as: .25, reach: .9, text: 'Your attacks reach almost a meter farther.' },
  wound: { name: 'Bloodletter', tier: 3, icon: 13, cost: 2600, from: ['hooked', 'quiver'], ad: 40, crit: .2, as: .15, rend: .4, text: 'Whoever you hurt is healed 40% less for three seconds.' },

  thorn: { name: 'Bramble Plate', tier: 3, icon: 97, cost: 2600, from: ['vest', 'breast'], hp: 320, armor: 62, thorns: .2, rend: .4, text: 'Whoever attacks you gets 20% of the damage back and is healed 40% less.' },
  runed: { name: 'Runed Cloak', tier: 3, icon: 98, cost: 2700, from: ['veil', 'crest'], hp: 380, mr: 58, haste: 10, vigor: .25, text: 'All healing on you is 25% stronger.' },
  heart: { name: "Titan's Heart", tier: 3, icon: 99, cost: 3000, from: ['belt', 'belt'], hp: 850, stack: 12, text: 'Every few seconds, hitting a champion makes you grow: 12 more maximum health, for good.' },
  glacier: { name: 'Glacier Plate', tier: 3, icon: 100, cost: 2600, from: ['breast', 'dew'], armor: 68, mana: 350, haste: 18, chill: .15, text: 'Enemies nearby are 15% slower.' },
  sun: { name: 'Sunfire Armor', tier: 3, icon: 101, cost: 2700, from: ['vest', 'crest'], hp: 420, armor: 48, sun: 1, text: 'Burns every enemy close to you.' },
  forest: { name: 'Forest Mantle', tier: 3, icon: 102, cost: 3000, from: ['belt', 'crest'], hp: 750, regen: 10, last: .014, text: 'Out of a fight you recover very fast.' },
  banner: { name: 'War Banner', tier: 3, icon: 103, cost: 2300, from: ['crest', 'chain'], hp: 250, armor: 28, mr: 28, haste: 10, aura: 14, text: 'Teammates nearby gain 14 armor and resistance.' },
  colossus: { name: 'Colossus Core', tier: 3, icon: 104, cost: 3000, from: ['breast', 'mantle'], armor: 52, mr: 52, hp: 200, lifeline: .3, text: 'When you fall below 30% health, a shield catches you. Ready again after 90 seconds.' },
  totem: { name: 'Beast Totem', tier: 3, icon: 106, cost: 2600, from: ['belt', 'socks'], hp: 480, haste: 15, ghost: .1, beast: .25, text: 'You walk 10% faster and deal 25% more damage to beasts.' },
  bulwark: { name: 'Icebound Bulwark', tier: 3, icon: 34, cost: 2700, from: ['vest', 'chain'], hp: 380, armor: 55, calm: .3, text: 'Critical strikes against you deal 30% less damage.' },
  mist: { name: 'Nightmist Cloak', tier: 3, icon: 32, cost: 2700, from: ['veil', 'mantle'], hp: 320, mr: 62, veil: 30, text: 'Swallows one enemy ability completely every 30 seconds.' },
  dawn: { name: 'Dawn Phoenix', tier: 3, icon: 35, cost: 2500, from: ['crest', 'chalice'], hp: 320, ap: 35, haste: 15, nurse: .15, regen: 6, text: 'Your heals and shields are 15% stronger.' }
};
// The jungle line, for those who bring Smite the Beast (spells.js): one piece of it at a time. Either starter grows into either blade, and a blade takes one of three finishes.
// like: stands in for that part in a recipe. says: the sentences the text is made of; of: the two halves of the name. lang.js puts the Chinese together from the same parts.
const HUNT = { jungle: true, skin: 30, feast: 10, tinder: 60, lore: .2 }, BOTH = 'Does everything the Skinning Knife and the Kindling Charm do.';
const BLADES = {
  frostbite: { name: 'Frostbite Blade', icon: 2, ends: [4, 5, 7], smite: 1, says: 'Smite the Beast also strikes enemy champions: 30 true damage plus 10 per level and a 25% slow for two seconds, without healing you.' },
  brawler: { name: "Brawler's Brand", icon: 3, ends: [8, 9, 10], smite: 2, says: 'Smite the Beast also marks enemy champions for four seconds: they deal 20% less damage to you, and your attacks burn them for 40 true damage plus 4 per level over two seconds.' }
}, ENDS = {
  Fang: { part: 'hatchet', ad: 55, haste: 10 },
  Embers: { part: 'vest', hp: 400, armor: 25, pyre: 14, says: 'Enemies within 3.5 meters burn every second, beasts and troops twice as much.' },
  Echoes: { part: 'orb', ap: 70, haste: 10, echo: 6, says: 'Every six seconds an ability sends an echo that hurts the target and everyone around it.' }
};
ITEMS.skinner = { name: 'Skinning Knife', tier: 1, jungle: true, icon: 0, cost: 350, skin: 30, feast: 10, lore: .2, text: 'Your attacks deal 30 more damage to beasts and heal you by 10 each. Beasts give 20% more experience.' };
ITEMS.kindling = { name: 'Kindling Charm', tier: 1, jungle: true, like: 'skinner', icon: 1, cost: 350, tinder: 60, lore: .2, text: 'Hurting a beast burns it for 60 magic damage over three seconds, and for those three seconds your mana returns three times as fast. Beasts give 20% more experience.' };
for (const [id, { name, icon, ends, smite, says }] of Object.entries(BLADES)) {
  ITEMS[id] = { name, tier: 2, icon, cost: 1000, from: ['skinner'], ad: 8, ap: 12, hp: 80, ...HUNT, smite, says: [says, BOTH], text: `${says} ${BOTH}` };
  Object.entries(ENDS).forEach(([end, { part, says: more, ...stats }], n) => { const all = more ? [says, BOTH, more] : [says, BOTH]; ITEMS[id + end] = { name: `${name}: ${end}`, of: [name, end], tier: 3, icon: ends[n], cost: 2500, from: [id, part], ...stats, ...HUNT, smite, says: all, text: all.join(' ') }; });
}
export const SLOTS = 6;
// Where in the bag a part is, or something that stands in for it
export const holds = (bag, part) => bag.findIndex(x => x === part || ITEMS[x].like === part);
// What is still missing for id, given what is already in the bag. Returns the price and the owned parts it uses up.
export function quote(bag, id) {
  const left = bag.slice(), uses = [];
  const need = part => { const n = holds(left, part); if (n >= 0) { uses.push(left.splice(n, 1)[0]); return 0; } return cost(part); };
  const cost = x => { const item = ITEMS[x]; let sum = item.cost; for (const part of item.from || []) sum += need(part) - ITEMS[part].cost; return sum; };
  return { cost: cost(id), uses };
}
// The best thing to buy next on the way to id with this much money
export function nextBuy(bag, id, gold) {
  if (quote(bag, id).cost <= gold) return id; const left = bag.slice(); let best = null;
  for (const part of ITEMS[id].from || []) { const n = holds(left, part); if (n >= 0) { left.splice(n, 1); continue; } const b = nextBuy(left, part, gold); if (b && (!best || ITEMS[b].cost > ITEMS[best].cost)) best = b; }
  return best;
}
// What the champions like to wear. The first entry is where they start; styles beat roles.
export const BUILDS = {
  Mage: ['ring', 'storm', 'tempest', 'mask', 'orrery', 'hollow', 'hourglass'], Artillery: ['ring', 'star', 'tempest', 'mask', 'hollow', 'orrery', 'lantern'], Support: ['charm', 'star', 'goblet', 'wreath', 'dawn', 'banner', 'mist'],
  Tank: ['oak', 'greaves', 'sun', 'mist', 'thorn', 'forest', 'colossus'], Fighter: ['militia', 'greaves', 'mace', 'axe', 'hammer', 'mist', 'thorn'], Jungler: ['knife', 'sandals', 'mace', 'king', 'thorn', 'mist', 'hammer'],
  Assassin: ['militia', 'sandals', 'serrated', 'dusk', 'scythe', 'breaker', 'phoenix'], Marksman: ['militia', 'wings', 'edge', 'windbow', 'crimson', 'breaker', 'javelin'],
  // Styles
  warden: ['charm', 'greaves', 'banner', 'glacier', 'mist', 'thorn', 'forest'], onhit: ['militia', 'wings', 'king', 'rage', 'saber', 'windbow', 'hammer'], spellblade: ['militia', 'sandals', 'trinity', 'mace', 'hammer', 'mist', 'phoenix'],
  battlemage: ['ring', 'sandals', 'reliquary', 'mask', 'winter', 'hollow', 'hourglass'], witch: ['ring', 'storm', 'lich', 'lantern', 'orrery', 'hollow', 'hourglass'], moon: ['ring', 'wings', 'moon', 'lich', 'orrery', 'hollow', 'hourglass'],
  hunter: ['knife', 'sandals', 'serrated', 'scythe', 'dusk', 'breaker', 'phoenix'], hexer: ['knife', 'storm', 'reliquary', 'mask', 'hollow', 'orrery', 'hourglass'], bruiser: ['knife', 'greaves', 'sun', 'warlord', 'mist', 'thorn', 'heart'], colossus: ['oak', 'greaves', 'heart', 'sun', 'warlord', 'mist', 'thorn'],
  sniper: ['militia', 'star', 'serrated', 'javelin', 'edge', 'breaker', 'crimson'], blades: ['militia', 'wings', 'king', 'windbow', 'edge', 'crimson', 'phoenix']
};
