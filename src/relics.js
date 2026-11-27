// Relics: picked from statues and elites. Each modifies the player's stats.
// unique: can only be taken once. Others stack.
V.RELICS = [
  { id: 'whetstone', name: 'Whetstone', icon: '🗡️', desc: '+20% damage', apply: (P) => { P.mods.dmg += 0.2; } },
  { id: 'boots', name: 'Swift Boots', icon: '👢', desc: '+12% move speed', apply: (P) => { P.mods.speed += 0.12; } },
  { id: 'locket', name: 'Heart Locket', icon: '❤️', desc: '+25 max HP and heal 25', apply: (P) => { P.maxHp += 25; P.hp = Math.min(P.maxHp, P.hp + 25); } },
  { id: 'hourglass', name: 'Hourglass', icon: '⏳', desc: '+2s with each weapon', apply: (P) => { P.mods.weaponTime += 2; } },
  { id: 'gloves', name: "Juggler's Gloves", icon: '🧤', desc: 'Thrown weapons deal +60% damage', apply: (P) => { P.mods.throwMult += 0.6; } },
  { id: 'cloak', name: 'Feather Cloak', icon: '🪶', desc: 'Dash cooldown -25%', apply: (P) => { P.mods.dashCd *= 0.75; } },
  { id: 'coin', name: 'Lucky Coin', icon: '🪙', desc: '+8% critical hit chance', apply: (P) => { P.mods.crit += 0.08; } },
  { id: 'band', name: 'Berserker Band', icon: '💢', desc: '+15% attack speed', apply: (P) => { P.mods.atkSpd += 0.15; } },
  { id: 'belt', name: "Giant's Belt", icon: '🥋', desc: '+20% weapon size and reach', apply: (P) => { P.mods.size += 0.2; } },
  { id: 'arrowhead', name: 'Split Arrowhead', icon: '🏹', desc: 'Ranged weapons fire +1 projectile', apply: (P) => { P.mods.extraProj += 1; } },
  { id: 'fang', name: 'Vampire Fang', icon: '🦷', desc: 'Heal 1 HP per kill', apply: (P) => { P.mods.lifeOnKill += 1; } },
  { id: 'thorns', name: 'Thorn Mail', icon: '🌵', desc: 'Enemies that touch you take 20 damage', apply: (P) => { P.mods.thorns += 20; } },
  { id: 'iron', name: 'Iron Skin', icon: '🛡️', desc: 'Take 15% less damage', apply: (P) => { P.mods.armor = 1 - (1 - P.mods.armor) * 0.85; } },
  { id: 'keg', name: 'Powder Keg', icon: '🧨', desc: 'Kills have a 15% chance to explode', apply: (P) => { P.mods.explodeChance += 0.15; } },
  { id: 'oath', name: "Squire's Oath", icon: '📜', desc: 'Brief invulnerability on each weapon swap', apply: (P) => { P.mods.swapShield += 0.5; } },
  { id: 'magnet', name: 'Lodestone', icon: '🧲', desc: 'Pick up hearts from much further away', apply: (P) => { P.mods.pickup += 1.2; } },
  { id: 'phoenix', name: 'Phoenix Feather', icon: '🔥', desc: 'Revive once at half health', unique: true, apply: (P) => { P.revive = true; } },
  { id: 'echo', name: 'Echo Hilt', icon: '✨', desc: 'Thrown weapons split into three', unique: true, apply: (P) => { P.mods.throwSplit = 1; } },
  { id: 'crown', name: 'Ancestral Crest', icon: '👑', desc: 'Rare and epic weapons appear more often', unique: true, apply: (P) => { P.mods.luck += 1; } },
];
