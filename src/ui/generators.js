import { t } from "../i18n/i18n.js";
import { state } from "../core/state.js";
import { GENERATORS } from "../config/generators.js";
import {
  getGeneratorCost,
  buyGenerator,
  getGeneratorTotalCps,
  buyClick,
  getClickCost,
  getClickPower,
  isGeneratorUnlocked,
} from "../core/economy.js";
import { assetUrl } from "../config/paths.js";
import { createSound } from "../core/audio.js";
import { save } from "../storage/save.js";
import { initContainerItems } from "./container/containerItems.js";
import { formatNumber } from "../utils/format.js";

const list = document.getElementById("generatorList");
const tpl = document.getElementById("generatorCardTpl");

// One sound for every upgrade on the Home page (Clicker and all generators)
const playUpgradeSound = createSound("/sounds/upgrade.mp3", 0.5);

function createCard(id, name, image, onBuy) {
  const card = tpl.content.firstElementChild.cloneNode(true);
  card.dataset.id = id;

  card.querySelector(".gen-img").src = assetUrl(image);
  card.querySelector(".gen-name").textContent = name;
  card.querySelector(".gen-buy").addEventListener("click", onBuy);
  list.appendChild(card);
}

export function initGenerators(onChange) {
  if (!list) {
    console.error("Generator list not found!");
    return;
  }

  list.innerHTML = "";

  createCard("click", t("Clicker"), "/skins/cursor/cursor3.png", () => {
    if (!buyClick()) return;
    playUpgradeSound();
    save();
    onChange();
    renderGenerators();
  });

  for (const [id, generator] of Object.entries(GENERATORS)) {
    createCard(id, t(generator.name), generator.image, () => {
      const purchased = buyGenerator(id);

      if (!purchased) {
        return;
      }

      playUpgradeSound();

      initContainerItems();

      if (typeof onChange === "function") {
        onChange();
      }

      renderGenerators();
    });
  }

  renderGenerators();
}

export function renderGenerators() {
  if (!list) {
    return;
  }

  for (const card of list.querySelectorAll(".gen-card")) {
    const id = card.dataset.id;

    let level, cost, effectText;

    if (id === "click") {
      level = state.clickLevel;
      cost = getClickCost();
      effectText = t("+{n} treats / click", { n: formatNumber(getClickPower()) });
    } else {
      // locked generators (e.g. Box before its skill) are not shown at all
      card.hidden = !isGeneratorUnlocked(id);

      level = state.generators[id] ?? 0;
      cost = getGeneratorCost(id);
      const totalCps = getGeneratorTotalCps(id);
      effectText = t("+{n} treats / sec", { n: formatNumber(totalCps) });
    }

    card.querySelector(".gen-level").textContent = `LV. ${level}`;
    card.querySelector(".gen-cost").textContent = formatNumber(cost);
    card.querySelector(".gen-cps").textContent = effectText;
    card.querySelector(".gen-buy").disabled = state.treats < cost;
  }
}
