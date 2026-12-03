import { save } from "../storage/save.js";
import { openBox, claimReward } from "./lootBox.js";
import {
  renderReel,
  buildReelIds,
  spinReel,
} from "../ui/lootbox/lootboxreel.js";
import { SKINS } from "../config/skins.js";
import { showSkinReward } from "../ui/skins/skinReward.js";
import { assetUrl } from "../config/paths.js";
import { notifyAchievements } from "../core/achievements.js";
import { state } from "../core/state.js";
import { LOOTBOX } from "../config/balance.js";

// Sound played when the lootbox reel starts spinning.
const lootboxSound = new Audio(assetUrl("/sounds/lootbox.mp3"));
lootboxSound.preload = "auto";
lootboxSound.volume = 0.5;

// Sound played when the player receives a new skin.
const rewardSound = new Audio(assetUrl("/sounds/reward.mp3"));
rewardSound.preload = "auto";
rewardSound.volume = 0.5;

export function initLootboxFlow(render) {
  const dialog = document.getElementById("lootboxDialog");
  const openBoxBtn = document.getElementById("openBoxBtn");
  const closeBtn = document.getElementById("lootboxCloseBtn");
  const lootResult = document.getElementById("lootResult");
  const againBtn = document.getElementById("lootboxAgainBtn");

  if (!dialog || !openBoxBtn || !closeBtn || !lootResult || !againBtn) {
    return;
  }

  let isSpinning = false;
  let spinTimer = null;

  // Both "Open box" and "One more time" start a spin.
  openBoxBtn.addEventListener("click", startSpin);
  againBtn.addEventListener("click", startSpin);

  function playLootboxSound() {
    lootboxSound.currentTime = 0;

    lootboxSound.play().catch((error) => {
      console.warn("Could not play lootbox sound:", error);
    });
  }

  function playRewardSound() {
    rewardSound.currentTime = 0;

    rewardSound.play().catch((error) => {
      console.warn("Could not play reward sound:", error);
    });
  }

  function startSpin() {
    if (isSpinning) {
      return;
    }

    const res = openBox();

    if (!res || !res.ok) {
      return;
    }

    save();
    render();

    lootResult.textContent = "";
    againBtn.hidden = true;

    // Avoid calling showModal() when the dialog is already open.
    if (!dialog.open) {
      dialog.showModal();
    }

    renderReel(buildReelIds(res.id));

    isSpinning = true;
    dialog.dataset.spinning = "true";

    const ribbon = document.querySelector(".lootbox-ribbon");

    if (ribbon) {
      ribbon.addEventListener("transitionend", finishSpin, {
        once: true,
      });
    }

    // Play the reel sound when the button is pressed.
    playLootboxSound();

    // Start the reel animation.
    spinReel();

    spinTimer = setTimeout(finishSpin, 5200);
  }

  function finishSpin() {
    if (!isSpinning) {
      return;
    }

    clearTimeout(spinTimer);

    isSpinning = false;
    dialog.dataset.spinning = "false";

    const result = claimReward();

    if (!result || !result.ok) {
      save();
      render();
      return;
    }

    const skin = SKINS[result.id];

    if (skin) {
      lootResult.textContent = result.duplicate
        ? `${skin.name} (${skin.rarity}): duplicate, +${result.dust} dust`
        : `New skin: ${skin.name} (${skin.rarity})!`;

      if (result.duplicate) {
        const canAfford = state.energy >= LOOTBOX.energyCost;

        againBtn.hidden = false;
        againBtn.disabled = !canAfford;

        againBtn.textContent = canAfford
          ? `One more time · ${LOOTBOX.energyCost} energy`
          : "Not enough energy";
      } else {
        // Play the reward sound for a newly obtained skin.
        playRewardSound();

        dialog.close();

        showSkinReward({
          ...skin,
          image: assetUrl(skin.img),
        });
      }
    }

    save();
    render();
    notifyAchievements();
  }

  dialog.addEventListener("cancel", (event) => {
    if (dialog.dataset.spinning === "true") {
      event.preventDefault();
    }
  });

  closeBtn.addEventListener("click", () => {
    if (dialog.dataset.spinning === "true") {
      return;
    }

    dialog.close();
  });
}
