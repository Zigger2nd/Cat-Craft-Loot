import { state } from "./state.js";
import { CLICK_UPGRADE } from "../config/upgrades.js";
import { GENERATORS } from "../config/generators.js";
import { addRage, isRageActive } from "./rage.js";
import { getSkinBonuses } from "./skinBonuses.js";
import { RAGE, CRIT, GOLDEN_CAT_MULTIPLIER } from "../config/balance.js";
import { getSkillBonus, getSkillMultiplier, hasSkill } from "./skillTree.js";

// A generator with `unlockSkill` in its config can be bought only after that skill
export function isGeneratorUnlocked(id) {
  const skill = GENERATORS[id]?.unlockSkill;
  return !skill || hasSkill(skill);
}

export function getCritChance() {
  return Math.min(
    CRIT.maxChance,
    CRIT.baseChance +
      getSkillBonus("critChance") +
      (getSkinBonuses().critChanceBonus ?? 0),
  );
}
export function getCritMultiplier() {
  return (
    CRIT.baseMultiplier +
    getSkillBonus("critDamage") +
    (getSkinBonuses().critDamageBonus ?? 0)
  );
}

const STREAK_MULTIPLIER = 10; // winnerCat: every Nth click is worth ×10

export function clickCat(multiplier = 1) {
  const isCrit = Math.random() < getCritChance();

  // winnerCat: every 10th click (by the lifetime counter) is a "streak" click
  state.stats.totalClicks += 1;
  const every = getSkinBonuses().streakClickEvery ?? 0;
  const isStreak = every > 0 && state.stats.totalClicks % every === 0;

  const amount =
    getClickPower() *
    multiplier *
    (isCrit ? getCritMultiplier() : 1) *
    (isStreak ? STREAK_MULTIPLIER : 1);

  state.treats += amount;
  state.stats.totalTreats += amount;
  if (isCrit) state.stats.crits += 1;

  addRage();

  return { amount, isCrit, isStreak };
}

export function getClickPower() {
  const base = 1 + state.clickLevel * CLICK_UPGRADE.powerPerLevel;

  const hasExponentialClick = getSkillBonus("exponentialClick") > 0;

  let totalTreatsBonus = 0;
  if (hasExponentialClick && state.stats?.totalTreats > 0) {
    totalTreatsBonus = Math.floor(Math.log10(state.stats.totalTreats + 1) * 15);
  }

  return (
    (base + totalTreatsBonus) *
    (1 + getSkillBonus("clickBonus")) *
    (getSkinBonuses().clickPowerMultiplier ?? 1) *
    (isRageActive()
      ? RAGE.clickMultiplier * getSkillMultiplier("rageEffect")
      : 1) *
    (state.goldenCatActive ? GOLDEN_CAT_MULTIPLIER : 1)
  );
}

export function getClickCost() {
  const bonuses = getSkinBonuses();
  const discount = bonuses.clickDiscount ?? 0;

  const baseCost =
    CLICK_UPGRADE.baseCost * CLICK_UPGRADE.growth ** state.clickLevel;

  return Math.floor(baseCost * (1 - discount));
}

export function buyClick() {
  const cost = getClickCost();

  if (state.treats < cost) return false;

  state.treats -= cost;
  state.clickLevel += 1;

  return true;
}

export function getGeneratorCost(id) {
  const generator = GENERATORS[id];

  if (!generator) return Infinity;

  const level = state.generators[id] ?? 0;
  const bonuses = getSkinBonuses();
  const discount = bonuses.generatorDiscount ?? 0;

  const baseCost = generator.baseCost * generator.growth ** level;

  return Math.floor(baseCost * (1 - discount));
}

export function buyGenerator(id) {
  if (!isGeneratorUnlocked(id)) return false;

  const cost = getGeneratorCost(id);

  if (state.treats < cost) return false;

  state.treats -= cost;
  state.generators[id] = (state.generators[id] ?? 0) + 1;

  return true;
}

export function getGeneratorCps(id) {
  const generator = GENERATORS[id];
  if (!generator) return 0;

  const bonuses = getSkinBonuses();
  let multiplier = 1;

  // skills that boost one generator
  if (id === "toy") multiplier *= 1 + getSkillBonus("ballCpsBonus");
  if (id === "bowl") multiplier *= 1 + getSkillBonus("bowlCpsBonus");
  if (id === "bed") multiplier *= 1 + getSkillBonus("bedCpsBonus");

  // skin bonus for this generator: toyCpsMultiplier, boxCpsMultiplier, …
  multiplier *= bonuses[`${id}CpsMultiplier`] ?? 1;

  return generator.cps * multiplier;
}

export function getCps() {
  let totalCps = 0;
  const bonuses = getSkinBonuses();

  for (const id of Object.keys(GENERATORS)) {
    totalCps += (state.generators[id] ?? 0) * getGeneratorCps(id);
  }

  return (
    totalCps * (1 + getSkillBonus("cpsBonus")) * (bonuses.cpsMultiplier ?? 1)
  );
}
