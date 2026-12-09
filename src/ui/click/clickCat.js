import { save } from "../../storage/save.js";
import { showClickEffect } from "./clickEffect.js";
import { clickCat, buyClick } from "../../core/economy.js";
import { notifyAchievements } from "../../core/achievements.js";
import { createSound } from "../../core/audio.js";
import { state } from "../../core/state.js";

const playMeow = createSound("/sounds/cat_meow.mp3", 0.2);
// while the Golden Cat event is on, a click sounds like a coin instead of a meow
const playCoinClick = createSound("/sounds/coinClick.wav", 0.5);

let lastMeowTime = 0;

export function initClick(render) {
  const clickBtn = document.getElementById("clickBtn");

  if (clickBtn) {
    clickBtn.addEventListener("click", (event) => {
      window.setGameCursor?.("pointer");

      const now = Date.now();

      if (now - lastMeowTime >= 300) {
        lastMeowTime = now;
        if (state.goldenCatActive) playCoinClick();
        else playMeow();
      }

      const { amount, isCrit, isStreak } = clickCat();
      showClickEffect(event, amount, isCrit, isStreak);
      notifyAchievements();
      render();
    });
  }

  const buyClickBtn = document.getElementById("buyClickBtn");

  if (buyClickBtn) {
    buyClickBtn.addEventListener("click", () => {
      if (buyClick()) {
        save();
        render();
      }
    });
  }
}
