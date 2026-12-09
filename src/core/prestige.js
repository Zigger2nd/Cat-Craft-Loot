import { state } from "./state.js";
import { PRESTIGE } from "../config/balance.js";
import { save } from "../storage/save.js";
import { GENERATORS } from "../config/generators.js";

export function getTotalPrestige() {
  return Math.floor(Math.sqrt(state.stats.totalTreats / PRESTIGE.divisor));
}

export function getPrestigeGain() {
  return Math.max(0, getTotalPrestige() - state.prestigeEarned);
}

export function getNextPrestigeAt() {
  return (getTotalPrestige() + 1) ** 2 * PRESTIGE.divisor;
}

export function getTreatsToNextPrestige() {
  return Math.max(0, getNextPrestigeAt() - state.stats.totalTreats);
}

export function rewind() {
  const gain = getPrestigeGain();
  if (gain <= 0) return 0;

  state.prestige += gain;
  state.prestigeEarned += gain;
  state.rewinds += 1;

  state.treats = 0;
  state.clickLevel = 0;
  // every generator from the config back to 0 (new ones are included automatically)
  state.generators = Object.fromEntries(
    Object.keys(GENERATORS).map((id) => [id, 0]),
  );
  state.rage = 0;
  state.ragePhase = "idle";

  save();
  return gain;
}
