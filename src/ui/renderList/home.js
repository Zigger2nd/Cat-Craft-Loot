import { t } from "../../i18n/i18n.js";
import { state } from "../../core/state.js";
import { getClickPower, getCps } from "../../core/economy.js";
import { LOOTBOX } from "../../config/balance.js";
import { formatNumber } from "../../utils/format.js";

export function renderHome() {
  document.querySelectorAll(".click-power").forEach((el) => {
    el.textContent = formatNumber(getClickPower());
  });
  const totalCpsElement = document.getElementById("totalCps");

  if (totalCpsElement) {
    totalCpsElement.textContent = formatNumber(getCps());
  }

  document.querySelector(".lifetime-clicks").textContent = formatNumber(
    Math.floor(state.stats.totalClicks),
  );

  document.querySelector(".energy-cost").textContent =
    t("· {n} energy", { n: LOOTBOX.energyCost });

  // Open box is disabled until there is enough energy for one spin
  const canOpen = state.energy >= LOOTBOX.energyCost;
  const openBtn = document.getElementById("openBoxBtn");
  if (openBtn) {
    openBtn.disabled = !canOpen;
    openBtn.title = canOpen ? "" : t("Not enough energy");
  }
}
