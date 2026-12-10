import { state } from "../core/state.js";
import { ENERGY } from "../config/balance.js";
import { getSkillBonus } from "../core/skillTree.js";
import { getSkinBonuses } from "../core/skinBonuses.js";

function getMaxEnergy() {
  const baseMax = ENERGY.max ?? 10;
  const bonusMax = getSkillBonus("maxEnergy");
  return baseMax + bonusMax;
}

export function updateEnergy() {
  const now = Date.now();
  // pinkBear: energy comes back faster
  const stepMs =
    (ENERGY.regenSeconds * 1000) /
    (getSkinBonuses().energyRegenMultiplier ?? 1);
  const currentMax = getMaxEnergy();

  if (!state.energyUpdatedAt) {
    state.energyUpdatedAt = now;
  }

  // Passive regen stops at the max. Energy from rewards (daily, ad, bubbles,
  // promo codes) may go above it (15 / 10) and is kept until it is spent
  if (state.energy >= currentMax) {
    state.energyUpdatedAt = now; // the regen timer starts once energy drops below max
  } else {
    const gained = Math.floor((now - state.energyUpdatedAt) / stepMs);

    if (gained > 0) {
      state.energy = Math.min(currentMax, state.energy + gained);

      state.energyUpdatedAt += gained * stepMs;
    }
  }

  renderEnergyBar();
}

function renderEnergyBar() {
  const bar = document.querySelector(".progress-fill--energy");
  const counters = document.querySelectorAll(".energy-count");

  const currentMax = getMaxEnergy();
  const currentEnergy = Math.max(0, state.energy); // can be above max (rewards)

  const ratio = currentMax > 0 ? Math.min(1, currentEnergy / currentMax) : 0;

  counters.forEach((el) => {
    el.textContent = `${currentEnergy} / ${currentMax}`;
  });

  if (bar) {
    bar.style.width = `${ratio * 100}%`;
  }
}

// Rewards: not capped by the max, only passive regen is
export function addEnergy(amount) {
  state.energy += amount;
  updateEnergy();
}
