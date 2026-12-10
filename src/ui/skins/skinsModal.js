import { t } from "../../i18n/i18n.js";
import { state } from "../../core/state.js";
import { SKINS } from "../../config/skins.js";
import { assetUrl, skinBackgroundSize } from "../../config/paths.js";
import { createSound } from "../../core/audio.js";

// same click as the sidebar, for switching tabs
const playTabSound = createSound("/sounds/sidebar.mp3", 0.4);

const rarities = ["all", "common", "rare", "epic", "legendary"];

let selectedRarity = "all";

/* -------------------------------------------------------
   Bonus descriptions
------------------------------------------------------- */

export function getBonusDescriptions(bonuses = {}) {
  const descriptions = [];

  // English templates; {v} is the number. Translated through t()
  const bonusLabels = {
    cpsMultiplier: ["+{v}% CPS", "percentOver1"],
    negativeBubbleReduction: ["{v}% reduced chance of negative bubbles", "percent"],
    clickDiscount: ["{v}% click upgrade discount", "percent"],
    goldenCatSpawnChanceBonus: ["+{v}% golden cat spawn chance", "percent"],
    duplicateDustMultiplier: ["+{v}% dust from duplicate skins", "percentOver1"],
    generatorDiscount: ["{v}% generator discount", "percent"],
    positiveBubbleChanceBonus: ["+{v}% positive bubble chance", "percent"],
    bowlCpsMultiplier: ["+{v}% bowl CPS", "percentOver1"],
    toyCpsMultiplier: ["+{v}% toy CPS", "percentOver1"],
    bedCpsMultiplier: ["+{v}% bed CPS", "percentOver1"],
    boxCpsMultiplier: ["×{v} box CPS", "raw"],
    scratcherCpsMultiplier: ["×{v} scratcher CPS", "raw"],
    offlineMultiplier: ["+{v}% offline earnings", "percentOver1"],
    critChanceBonus: ["+{v}% crit chance", "percent"],
    critDamageBonus: ["+{v}% crit damage", "percent"],
    clickPowerMultiplier: ["+{v}% click power", "percentOver1"],
    bubbleRewardMultiplier: ["+{v}% bubble rewards", "percentOver1"],
    bubbleSpawnMultiplier: ["Bubbles appear {v}% more often", "percentOver1"],
    rageDurationMultiplier: ["Rage lasts ×{v} longer", "raw"],
    rageGainMultiplier: ["Rage fills ×{v} faster", "raw"],
    energyRegenMultiplier: ["Energy refills ×{v} faster", "raw"],
    streakClickEvery: ["Every {v}th click gives ×10 treats", "raw"],
  };

  // how the stored value becomes the number in the text
  const toNumber = {
    percent: (value) => Math.round(value * 100), // 0.2 → 20
    percentOver1: (value) => Math.round((value - 1) * 100), // 1.25 → 25
    raw: (value) => value, // 2 → 2
  };

  for (const [key, value] of Object.entries(bonuses)) {
    const label = bonusLabels[key];

    if (label) {
      const [template, kind] = label;
      descriptions.push(t(template, { v: toNumber[kind](value) }));
    }
  }

  return descriptions;
}

/* -------------------------------------------------------
   Flip to bonuses: shared by the Skins page and the Secret cats page
------------------------------------------------------- */

// "i" button on the front: turns the card over.
// locked = the player doesn't have this skin yet: the button is greyed out
export function createBonusButton(card, skinName, locked = false) {
  const bonusButton = document.createElement("button");

  bonusButton.type = "button";
  bonusButton.classList.add("skin-bonus-button");
  bonusButton.textContent = "i";
  bonusButton.setAttribute("aria-label", t("Show {name} bonuses", { name: skinName }));
  bonusButton.setAttribute("aria-expanded", "false");

  if (locked) {
    bonusButton.disabled = true;
    bonusButton.title = t("Get this skin to see its bonuses");
    return bonusButton;
  }

  bonusButton.addEventListener("click", (event) => {
    event.stopPropagation();

    const isFlipped = card.classList.toggle("is-flipped");

    bonusButton.setAttribute("aria-expanded", String(isFlipped));
  });

  return bonusButton;
}

// Back side: "Skin Bonuses", ↩ button, skin name and the list of bonuses
export function createBonusBack(card, skinName, descriptions, colorClass) {
  const back = document.createElement("div");
  back.classList.add("owned-skin-back", colorClass);

  const backHeader = document.createElement("div");
  backHeader.classList.add("owned-skin-back-header");

  const backTitle = document.createElement("h3");
  backTitle.classList.add("owned-skin-back-title");
  backTitle.textContent = t("Skin Bonuses");

  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.classList.add("skin-bonus-return");
  backButton.textContent = "↩";
  backButton.setAttribute("aria-label", t("Return to skin preview"));

  backButton.addEventListener("click", () => {
    card.classList.remove("is-flipped");
  });

  backHeader.append(backTitle, backButton);

  const bonusSkinName = document.createElement("p");
  bonusSkinName.classList.add("owned-skin-back-name");
  bonusSkinName.textContent = skinName;

  const bonusList = document.createElement("ul");
  bonusList.classList.add("owned-skin-bonus-list");

  descriptions.forEach((description) => {
    const bonusItem = document.createElement("li");
    bonusItem.textContent = description;
    bonusList.appendChild(bonusItem);
  });

  back.append(backHeader, bonusSkinName, bonusList);

  return back;
}

/* -------------------------------------------------------
   Initialize Skins
------------------------------------------------------- */

export function initSkinsModal() {
  const skinsView = document.querySelector('[data-view="skins"]');
  const skinsList = document.getElementById("ownedSkinsList");

  if (!skinsView || !skinsList) {
    console.error("Skins view elements not found!");
    return;
  }

  const rarityButtons = skinsView.querySelectorAll(".rarity-button");

  function updateRarityButtons() {
    rarityButtons.forEach((button) => {
      const isActive = button.dataset.rarity === selectedRarity;

      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  }

  rarityButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const rarity = button.dataset.rarity;

      if (!rarities.includes(rarity)) return;
      if (rarity !== selectedRarity) playTabSound();

      selectedRarity = rarity;

      updateRarityButtons();
      renderSkins(skinsList);
    });
  });

  document.querySelectorAll('[data-nav="skins"]').forEach((button) => {
    button.addEventListener("click", () => {
      renderSkins(skinsList);
    });
  });

  updateRarityButtons();
  renderSkins(skinsList);
}

/* -------------------------------------------------------
   Render Skins
------------------------------------------------------- */

function renderSkins(container) {
  container.replaceChildren();

  const entries = Object.entries(SKINS).filter(([, skin]) => {
    if (skin.rarity === "secret") return false;

    return selectedRarity === "all" || skin.rarity === selectedRarity;
  });

  if (entries.length === 0) {
    const message = document.createElement("p");
    message.classList.add("no-owned-skins");

    message.textContent =
      selectedRarity === "all"
        ? t("No skins found.")
        : t("No {rarity} skins found.", { rarity: t(selectedRarity) });

    container.appendChild(message);
    return;
  }

  const ownedSkins = state.ownedSkins ?? [];
  const equippedSkin = state.equippedSkin ?? "default";

  for (const [skinId, skin] of entries) {
    const imageUrl = assetUrl(skin.img);

    const skinName = t(
      skin.name.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " "),
    );

    const isOwned = ownedSkins.includes(skinId);
    const isEquipped = equippedSkin === skinId;

    const bonusDescriptions = getBonusDescriptions(skin.bonuses);
    const hasBonuses = bonusDescriptions.length > 0;

    /* Card */

    const card = document.createElement("div");
    card.classList.add("owned-skin-card");
    card.classList.toggle("equipped", isEquipped);

    const cardInner = document.createElement("div");
    cardInner.classList.add("owned-skin-card-inner");

    /* ---------------------------------------------------
       FRONT OF CARD
    --------------------------------------------------- */

    const front = document.createElement("div");
    front.classList.add("owned-skin-front");

    const previewSection = document.createElement("div");
    previewSection.classList.add(
      "owned-skin-preview-section",
      `rarity-${skin.rarity}`,
    );

    const preview = document.createElement("div");
    preview.classList.add("owned-skin-preview");

    preview.style.backgroundImage = `url("${imageUrl}")`;
    preview.style.backgroundPosition = "0 0";
    preview.style.backgroundSize = skinBackgroundSize(skin);
    preview.style.backgroundRepeat = "no-repeat";

    if (!isOwned) {
      preview.classList.add("skin-locked");
    }

    const rarity = document.createElement("span");
    rarity.classList.add("owned-skin-rarity");
    rarity.textContent =
      t(skin.rarity.charAt(0).toUpperCase() + skin.rarity.slice(1));

    previewSection.append(preview, rarity);

    /* Bonus information button */

    if (hasBonuses) {
      previewSection.appendChild(createBonusButton(card, skinName, !isOwned));
    }

    /* Skin information */

    const infoSection = document.createElement("div");
    infoSection.classList.add("owned-skin-info");

    const infoTop = document.createElement("div");
    infoTop.classList.add("owned-skin-info-top");

    const name = document.createElement("p");
    name.classList.add("owned-skin-name");
    name.textContent = isOwned ? skinName : "???";

    const status = document.createElement("span");
    status.classList.add("owned-skin-status");

    if (isOwned) {
      status.textContent = t("OWNED");
    } else {
      status.textContent = t("NOT OWNED");
      status.classList.add("locked-status");
    }

    infoTop.append(name, status);

    /* Equip button */

    const equipButton = document.createElement("button");

    equipButton.type = "button";
    equipButton.classList.add(
      "btn",
      "btn-block",
      "btn-status",
      "equip-skin-btn",
    );

    if (!isOwned) {
      equipButton.textContent = t("Locked");
      equipButton.disabled = true;
      equipButton.classList.add("btn-muted");
    } else if (isEquipped) {
      equipButton.textContent = t("Equipped");
      equipButton.disabled = true;
      equipButton.classList.add("btn-primary");
    } else {
      equipButton.textContent = t("Equip");
      equipButton.classList.add("btn-secondary");
    }

    infoSection.append(infoTop, equipButton);

    front.append(previewSection, infoSection);

    /* ---------------------------------------------------
       BACK OF CARD
    --------------------------------------------------- */

    const back = hasBonuses && isOwned
      ? createBonusBack(card, skinName, bonusDescriptions, `rarity-${skin.rarity}`)
      : null;

    /* ---------------------------------------------------
       Assemble Card
    --------------------------------------------------- */

    cardInner.appendChild(front);

    if (back) {
      cardInner.appendChild(back);
    }

    card.appendChild(cardInner);

    /* Equip event */

    equipButton.addEventListener("click", (event) => {
      event.stopPropagation();

      if (!isOwned || isEquipped) return;

      state.equippedSkin = skinId;

      window.dispatchEvent(
        new CustomEvent("skinSelected", {
          detail: { skinId, imageUrl },
        }),
      );

      renderSkins(container);
    });

    container.appendChild(card);
  }
}
