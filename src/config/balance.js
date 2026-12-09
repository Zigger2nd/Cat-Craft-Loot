export const ENERGY = { max: 10, regenSeconds: 1800 }; // 1 energy every 30 min
export const LOOTBOX = { energyCost: 5 };
export const LOOT_WEIGHTS = { common: 60, rare: 34, epic: 5, legendary: 1 };
export const DUST_FOR_DUPLICATE = {
  common: 5,
  rare: 15,
  epic: 50,
  legendary: 200,
};
export const RARITIES = {
  common: "white",
  rare: "blue",
  epic: "purple",
  legendary: "orange",
};

export const MAXOFFLINETIME = 8 * 3600;

export const AD_REWARD_ENERGY = 5;
export const AD_COOLDOWN_SECONDS = 15 * 60; // 15 min between ads

export const RAGE = {
  max: 100,
  cooldownSeconds: 900,
  perClick: 1,
  decayPerSecond: 1,
  activeDecayPerSecond: 10,
  clickMultiplier: 10,
};

export const CRIT = { baseChance: 0, baseMultiplier: 2, maxChance: 1 };

export const GOLDEN_CAT_MULTIPLIER = 10;

export const PRESTIGE = {
  divisor: 2_000_000, // PP = floor(sqrt(total treats / divisor)): bigger = slower prestige
  // every PP earned by Rewind (even if spent in the skill tree): +10% CPS and click
  bonusPerPoint: 0.1,
};
