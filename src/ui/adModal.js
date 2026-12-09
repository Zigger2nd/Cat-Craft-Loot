import { t } from "../i18n/i18n.js";
import { state } from "../core/state.js";
import { addEnergy } from "../loot/energy.js";
import { AD_REWARD_ENERGY, AD_COOLDOWN_SECONDS } from "../config/balance.js";
import { createSound } from "../core/audio.js";
import { pauseMusic, resumeMusic } from "./music.js";

// plays while the ad video runs (the video itself is muted);
// the file is cut to the video length (~7 s) and is stopped when the ad ends
const playAdSound = createSound("/sounds/rick.mp3", 0.5);

// 14:05 / 1:02:30
function formatTime(ms) {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export function initAdModal(onChange) {
  const btn = document.getElementById("watchAddBtn");
  const timer = document.getElementById("adTimer");
  const dialog = document.getElementById("adDialog");
  const video = document.getElementById("adVideo");

  let isWatching = false;

  // button + "Next ad in 14:05" under it; runs every second
  function renderAdTimer() {
    const left = (Number(state.adReadyAt) || 0) - Date.now();
    const ready = left <= 0;

    btn.disabled = !ready;
    if (timer) {
      timer.textContent = ready
        ? t("Ad is ready")
        : t("Next ad in {time}", { time: formatTime(left) });
    }
  }

  btn.addEventListener("click", () => {
    if (Date.now() < state.adReadyAt) {
      return;
    }
    isWatching = true;
    dialog.showModal();
    video.currentTime = 0;
    video.play();
    pauseMusic();
    playAdSound();
  });

  video.addEventListener("ended", () => {
    if (!isWatching) {
      return;
    }
    isWatching = false;
    playAdSound.stop();
    resumeMusic();
    addEnergy(AD_REWARD_ENERGY);
    state.stats.adsWatched += 1;
    state.adReadyAt = Date.now() + AD_COOLDOWN_SECONDS * 1000;
    dialog.close();
    renderAdTimer();
    onChange();
  });
  dialog.addEventListener("cancel", (e) => {
    if (isWatching) e.preventDefault();
  });

  renderAdTimer();
  setInterval(renderAdTimer, 1000);
}
