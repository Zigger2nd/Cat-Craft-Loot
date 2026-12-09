import { t } from "../i18n/i18n.js";
import { state } from "../core/state.js";
import { save } from "../storage/save.js";
import { BACKGROUNDS } from "../config/backgrounds.js";
import { updateContainerItems } from "./container/containerItems.js";
import { CONTAINER_SKINS } from "../config/containerSkins.js";
import { assetUrl } from "../config/paths.js";
import { triggerUfoEvent } from "../events/ufoEvent.js";
import { formatNumber } from "../utils/format.js";
import { createSound } from "../core/audio.js";

// same click as the sidebar, for switching tabs
const playTabSound = createSound("/sounds/sidebar.mp3", 0.4);
// buying / equipping a background or a bed, bowl, toy
const playChangeSound = createSound("/sounds/change.mp3", 0.5);

export function initShop(onChange) {
  const shopPage = document.querySelector('[data-view="shop"]');

  const backgroundList = document.getElementById("backgroundList");
  const bedList = document.getElementById("bedList");
  const bowlList = document.getElementById("bowlList");
  const toyList = document.getElementById("toyList");
  const boxList = document.getElementById("boxList");
  const scratcherList = document.getElementById("scratcherList");

  const shopDustCount = document.getElementById("shopDustCount");

  const catContainer = document.querySelector(".cat-container");

  if (
    !shopPage ||
    !backgroundList ||
    !bedList ||
    !bowlList ||
    !toyList ||
    !boxList ||
    !scratcherList ||
    !shopDustCount
  ) {
    console.error("Shop elements are missing from index.html.", {
      shopPage,
      backgroundList,
      bedList,
      bowlList,
      toyList,
      boxList,
      scratcherList,
      shopDustCount,
    });

    return;
  }

  /* -------------------------------------------------------
     Normalize background state
  ------------------------------------------------------- */

  if (!Array.isArray(state.ownedBackgrounds)) {
    state.ownedBackgrounds = ["cozy_room"];
  }

  state.ownedBackgrounds = [
    ...new Set(
      state.ownedBackgrounds.filter((id) => Object.hasOwn(BACKGROUNDS, id)),
    ),
  ];

  if (!state.ownedBackgrounds.includes("cozy_room")) {
    state.ownedBackgrounds.unshift("cozy_room");
  }

  if (
    !Object.hasOwn(BACKGROUNDS, state.equippedBackground) ||
    !state.ownedBackgrounds.includes(state.equippedBackground)
  ) {
    state.equippedBackground = "cozy_room";
  }

  /* -------------------------------------------------------
     Normalize container skin state
  ------------------------------------------------------- */

  if (!state.containerSkins || typeof state.containerSkins !== "object") {
    state.containerSkins = {};
  }

  if (
    !state.ownedContainerSkins ||
    typeof state.ownedContainerSkins !== "object"
  ) {
    state.ownedContainerSkins = {};
  }

  for (const [category, skins] of Object.entries(CONTAINER_SKINS)) {
    const defaultEntry = Object.entries(skins).find(([, skin]) => skin.default);

    const defaultId = defaultEntry?.[0] ?? Object.keys(skins)[0];

    if (!Array.isArray(state.ownedContainerSkins[category])) {
      state.ownedContainerSkins[category] = [defaultId];
    }

    state.ownedContainerSkins[category] = [
      ...new Set(
        state.ownedContainerSkins[category].filter((id) =>
          Object.hasOwn(skins, id),
        ),
      ),
    ];

    if (!state.ownedContainerSkins[category].includes(defaultId)) {
      state.ownedContainerSkins[category].unshift(defaultId);
    }

    const equippedId = state.containerSkins[category];

    if (
      !Object.hasOwn(skins, equippedId) ||
      !state.ownedContainerSkins[category].includes(equippedId)
    ) {
      state.containerSkins[category] = defaultId;
    }
  }

  /* -------------------------------------------------------
     Shop tabs
  ------------------------------------------------------- */

  const tabs = shopPage.querySelectorAll("[data-shop-tab]");
  const categories = shopPage.querySelectorAll("[data-shop-category]");

  function selectShopTab(selectedTab) {
    tabs.forEach((tab) => {
      const active = tab.dataset.shopTab === selectedTab;

      tab.classList.toggle("active", active);
      tab.setAttribute("aria-pressed", String(active));
    });

    categories.forEach((category) => {
      category.hidden = category.dataset.shopCategory !== selectedTab;
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      // no sound on the tab that is already open
      if (!tab.classList.contains("active")) playTabSound();
      selectShopTab(tab.dataset.shopTab);
    });
  });

  /* -------------------------------------------------------
     Apply equipped background
  ------------------------------------------------------- */

  function applyShopBackground() {
    if (!catContainer) return;

    const background = BACKGROUNDS[state.equippedBackground];

    if (!background) {
      console.error("Background not found:", state.equippedBackground);
      return;
    }

    catContainer.style.backgroundImage = `url("${assetUrl(background.image)}")`;
    catContainer.style.backgroundSize = "cover";
    catContainer.style.backgroundPosition = "center";
    catContainer.style.backgroundRepeat = "no-repeat";
  }

  /* -------------------------------------------------------
     Create a Shop card
  ------------------------------------------------------- */

  function createShopCard({
    name,
    image,
    price,
    owned,
    equipped,
    onAction,
    compact = false,
  }) {
    const card = document.createElement("article");
    card.classList.add("background-card");

    const preview = document.createElement("img");
    preview.classList.add("background-preview");

    if (compact) {
      preview.classList.add("shop-item-preview");
    }

    preview.src = assetUrl(image);
    preview.alt = name;
    preview.loading = "lazy";

    preview.addEventListener("error", () => {
      console.error(
        "Shop image failed to load:",
        image,
        "Resolved URL:",
        preview.src,
      );
    });

    const itemName = document.createElement("h3");
    itemName.classList.add("background-name");
    itemName.textContent = t(name);

    const itemPrice = document.createElement("p");
    itemPrice.classList.add("background-price");
    itemPrice.textContent = price === 0 ? t("Free") : t("{n} dust", { n: price });

    const button = document.createElement("button");
    button.type = "button";
    button.classList.add("btn", "btn-primary", "background-action");

    if (equipped) {
      button.textContent = t("Equipped");
      button.disabled = true;
    } else if (owned) {
      button.textContent = t("Equip");
    } else {
      button.textContent = t("Buy");
      button.disabled = state.dust < price;
    }

    button.addEventListener("click", onAction);

    card.append(preview, itemName, itemPrice, button);

    return card;
  }

  /* -------------------------------------------------------
     Render backgrounds
  ------------------------------------------------------- */

  function renderBackgrounds() {
    backgroundList.replaceChildren();

    for (const [id, background] of Object.entries(BACKGROUNDS)) {
      const owned = state.ownedBackgrounds.includes(id);
      const equipped = state.equippedBackground === id;

      const card = createShopCard({
        name: background.name,
        image: background.image,
        price: background.price,
        owned,
        equipped,

        onAction() {
          const alreadyOwned = state.ownedBackgrounds.includes(id);

          if (!alreadyOwned) {
            if (state.dust < background.price) return;

            state.dust -= background.price;
            state.ownedBackgrounds.push(id);
          }

          state.equippedBackground = id;

          playChangeSound();
          applyShopBackground();
          triggerUfoEvent();

          save();
          renderShop();

          if (typeof onChange === "function") {
            onChange();
          }
        },
      });

      backgroundList.appendChild(card);
    }
  }

  /* -------------------------------------------------------
     Render container skin categories
  ------------------------------------------------------- */

  function renderContainerSkins(category, list) {
    list.replaceChildren();

    const skins = CONTAINER_SKINS[category];
    const ownedSkins = state.ownedContainerSkins[category];

    for (const [id, skin] of Object.entries(skins)) {
      const owned = ownedSkins.includes(id);
      const equipped = state.containerSkins[category] === id;

      // Use the first animation frame as the card preview.
      const image = skin.image ?? skin.frames?.[0];

      if (!image) {
        console.warn("No preview image configured for Shop item:", id);
        continue;
      }

      const card = createShopCard({
        name: skin.name,
        image,
        price: skin.price,
        owned,
        equipped,
        compact: true,

        onAction() {
          const alreadyOwned = ownedSkins.includes(id);

          if (!alreadyOwned) {
            if (state.dust < skin.price) return;

            state.dust -= skin.price;
            ownedSkins.push(id);
          }

          state.containerSkins[category] = id;

          playChangeSound();
          updateContainerItems();

          save();
          renderShop();

          window.dispatchEvent(
            new CustomEvent("container-skin-change", {
              detail: {
                category,
                skinId: id,
                skin,
              },
            }),
          );

          if (typeof onChange === "function") {
            onChange();
          }
        },
      });

      list.appendChild(card);
    }
  }

  /* -------------------------------------------------------
     Render all Shop content
  ------------------------------------------------------- */

  function renderShop() {
    shopDustCount.textContent = formatNumber(Math.floor(state.dust));

    renderBackgrounds();

    renderContainerSkins("beds", bedList);
    renderContainerSkins("bowls", bowlList);
    renderContainerSkins("toys", toyList);
    renderContainerSkins("boxes", boxList);
    renderContainerSkins("scratchers", scratcherList);
  }

  /* -------------------------------------------------------
     Initial setup
  ------------------------------------------------------- */

  applyShopBackground();

  selectShopTab("backgrounds");

  renderShop();

  return {
    render: renderShop,
    applyBackground: applyShopBackground,
  };
}
