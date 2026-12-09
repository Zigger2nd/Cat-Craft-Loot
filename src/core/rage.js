import { state } from "../core/state.js";
import { RAGE } from "../config/balance.js";
import { getSkillMultiplier } from "./skillTree.js";
import { getSkinBonuses } from "./skinBonuses.js";
let lastRage = Date.now();

export function isRageActive() {
  return state.ragePhase === "active";
}

export function getRageCooldownLeft() {
  return Math.max(0, Math.ceil((state.rageCooldownUntil - Date.now()) / 1000));
}

export function addRage() {
  if (state.ragePhase !== "idle") return;

  const gain = RAGE.perClick * (getSkinBonuses().rageGainMultiplier ?? 1); // oxyCat
  state.rage = Math.min(RAGE.max, state.rage + gain);

  if (state.rage >= RAGE.max) {
    state.ragePhase = "active";
    state.stats.rageActivations += 1;
  }
}

export function updateRage() {
  const now = Date.now();
  const dt = Math.max((now - lastRage) / 1000, 0);
  lastRage = now;
  if (state.ragePhase === "cooldown") {
    if (now >= state.rageCooldownUntil) state.ragePhase = "idle";
    return;
  }
  // devilCat: active Rage drains slower, so it lasts longer
  const perSecond =
    state.ragePhase === "active"
      ? RAGE.activeDecayPerSecond /
        (getSkinBonuses().rageDurationMultiplier ?? 1)
      : RAGE.decayPerSecond;

  state.rage = Math.max(0, state.rage - perSecond * dt);
  if (state.ragePhase === "active" && state.rage === 0) {
    state.ragePhase = "cooldown";
    const cooldownMultiplier = getSkillMultiplier("rageCooldown");
    state.rageCooldownUntil =
      now + RAGE.cooldownSeconds * 1000 * cooldownMultiplier;
  }
}
