// Relics are offered at the shrine every five waves. Each modifies the player.
// unique: can only be taken once. Others stack.
V.RELICS = [
  { id: 'whetstone', name: 'Whetstone of Kings', icon: '🗡️', color: '#ff9a4d', desc: '+25% damage', apply: (P) => { P.mods.dmg += 0.25; } },
  { id: 'boots', name: 'Windstep Boots', icon: '👢', color: '#7dff9a', desc: '+15% move speed', apply: (P) => { P.mods.speed += 0.15; } },
  { id: 'locket', name: 'Heart Locket', icon: '❤️', color: '#ff4d6d', desc: '+30 max health and heal fully', apply: (P) => { P.maxHp += 30; P.hp = P.maxHp; } },
  { id: 'hourglass', name: 'Gilded Hourglass', icon: '⏳', color: '#ffe066', desc: 'Weapons last 4 seconds longer', apply: (P) => { P.mods.weaponTime += 4; } },
  { id: 'gloves', name: "Juggler's Gauntlets", icon: '🧤', color: '#ffb547', desc: 'Thrown weapons deal +70% damage', apply: (P) => { P.mods.throwMult += 0.7; } },
  { id: 'cloak', name: 'Feather Cloak', icon: '🪶', color: '#bfe3ff', desc: 'Dash cooldown -30%', apply: (P) => { P.mods.dashCd *= 0.7; } },
  { id: 'coin', name: 'Lucky Sovereign', icon: '🪙', color: '#ffe066', desc: '+10% critical hit chance', apply: (P) => { P.mods.crit += 0.1; } },
  { id: 'band', name: 'Berserker Band', icon: '💢', color: '#ff4d5e', desc: '+20% attack speed', apply: (P) => { P.mods.atkSpd += 0.2; } },
  { id: 'belt', name: "Giant's Girdle", icon: '🥋', color: '#c9a27a', desc: '+25% weapon size and reach', apply: (P) => { P.mods.size += 0.25; } },
  { id: 'arrowhead', name: 'Split Arrowhead', icon: '🏹', color: '#7dff9a', desc: 'Ranged weapons fire +1 projectile', apply: (P) => { P.mods.extraProj += 1; } },
  { id: 'fang', name: 'Vampire Fang', icon: '🦷', color: '#ff4d6d', desc: 'Heal 2 health per kill', apply: (P) => { P.mods.lifeOnKill += 2; } },
  { id: 'thorns', name: 'Thorn Mail', icon: '🌵', color: '#7dff9a', desc: 'Enemies that touch you take 25 damage', apply: (P) => { P.mods.thorns += 25; } },
  { id: 'iron', name: 'Ironheart Plate', icon: '🛡️', color: '#9fb0c4', desc: 'Take 20% less damage', apply: (P) => { P.mods.armor = 1 - (1 - P.mods.armor) * 0.8; } },
  { id: 'keg', name: 'Powder Keg', icon: '🧨', color: '#ff6a2b', desc: 'Kills have a 20% chance to explode', apply: (P) => { P.mods.explodeChance += 0.2; } },
  { id: 'oath', name: "Squire's Oath", icon: '📜', color: '#e8e2d0', desc: 'Picking up a weapon shields you briefly', apply: (P) => { P.mods.swapShield += 0.8; } },
  { id: 'wings', name: 'Seraph Wings', icon: '🕊️', color: '#ffffff', desc: 'Falling no longer hurts you', unique: true, apply: (P) => { P.mods.featherfall = true; } },
  { id: 'phoenix', name: 'Phoenix Feather', icon: '🔥', color: '#ff6a2b', desc: 'Revive once at half health', unique: true, apply: (P) => { P.revive = true; } },
  { id: 'echo', name: 'Echo Hilt', icon: '✨', color: '#c58cff', desc: 'Thrown weapons split into three', unique: true, apply: (P) => { P.mods.throwSplit = 1; } },
  { id: 'crest', name: 'Ancestral Crest', icon: '👑', color: '#ffb547', desc: 'Rare and legendary weapons rise more often', unique: true, apply: (P) => { P.mods.luck += 1; } },
];
