import { state } from "../core/state.js";
import { ENERGY } from "../config/balance.js";
import { getSkillBonus } from "../core/skillTree.js";
import { getSkinBonuses } from "../core/skinBonuses.js";

function getMaxEnergy() {
  const baseMax = ENERGY.max ?? 10;
  const bonusMax = getSkillBonus("maxEnergy");
  return baseMax + bonusMax;
}

function getRegenStepMs() {
  // pinkBear: energy comes back faster
  return (
    (ENERGY.regenSeconds * 1000) / (getSkinBonuses().energyRegenMultiplier ?? 1)
  );
}

export function updateEnergy() {
  const now = Date.now();
  const stepMs = getRegenStepMs();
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

  const countText = `${currentEnergy} / ${currentMax}`;

  // Time until the next passive energy (only while below the max)
  const nextText =
    currentEnergy < currentMax ? formatTime(getNextEnergyMs()) : "";

  counters.forEach((el) => {
    el.textContent = countText;
  });

  // Home card: timer right after the "Energy" label
  document.querySelectorAll(".energy-timer").forEach((el) => {
    el.textContent = nextText;
  });

  if (bar) {
    bar.style.width = `${ratio * 100}%`;
  }
}

function getNextEnergyMs() {
  const left = getRegenStepMs() - (Date.now() - state.energyUpdatedAt);
  return Math.max(0, left);
}

function formatTime(ms) {
  const sec = Math.ceil(ms / 1000);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

// Rewards: not capped by the max, only passive regen is
export function addEnergy(amount) {
  state.energy += amount;
  updateEnergy();
}
