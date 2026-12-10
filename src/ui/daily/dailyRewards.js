import { t } from "../../i18n/i18n.js";
import {
  DAILY_REWARDS,
  REWARD_ICONS,
  MILESTONE_DAYS,
} from "../../config/dailyrewards.js";

import { checkDailyCount, claimDaily } from "../../core/offline.js";

import { assetUrl } from "../../config/paths.js";
import { save } from "../../storage/save.js";
import { formatNumber } from "../../utils/format.js";

const list = document.getElementById("dailyRewardList");
const claimButton = document.getElementById("dailyClaimButton");

const totalDays = Object.keys(DAILY_REWARDS).length;

let isInitialized = false;
let onChangeCallback = () => {};

function createRewardRow(key, value, preview = false) {
  const row = document.createElement("div");
  row.classList.add(preview ? "daily-preview-reward" : "daily-reward-row");

  const icon = document.createElement("img");
  icon.classList.add("daily-reward-icon");
  icon.src = assetUrl(REWARD_ICONS[key]);
  icon.alt = "";

  const amount = document.createElement("span");
  amount.classList.add("daily-reward-amount");
  amount.textContent = `+${formatNumber(Number(value))}`;

  const label = document.createElement("span");
  label.classList.add("daily-reward-type");
  label.textContent = t(key.charAt(0).toUpperCase() + key.slice(1));

  row.append(icon, label, amount);

  return row;
}

function createRewardCard(id, reward) {
  const card = document.createElement("article");
  card.classList.add("daily-reward-card");
  card.classList.toggle(
    "is-milestone",
    MILESTONE_DAYS.includes(Number(id) + 1),
  );
  card.dataset.id = id;

  const header = document.createElement("div");
  header.classList.add("daily-card-header");

  const day = document.createElement("span");
  day.classList.add("daily-card-day");
  day.textContent = t("DAY {n}", { n: Number(id) + 1 });

  const status = document.createElement("span");
  status.classList.add("daily-card-status");

  header.append(day, status);

  const rewards = document.createElement("div");
  rewards.classList.add("daily-card-rewards");

  for (const [key, value] of Object.entries(reward)) {
    rewards.appendChild(createRewardRow(key, value));
  }

  card.append(header, rewards);

  return card;
}

function renderCurrentReward(todayIndex, canClaim) {
  const badge = document.getElementById("dailyCurrentDayBadge");
  const readyBadge = document.getElementById("dailyReadyBadge");
  const preview = document.getElementById("dailyRewardPreview");

  if (!badge || !readyBadge || !preview) return;

  const rewardEntries = Object.entries(DAILY_REWARDS);

  if (!rewardEntries.length) return;

  const safeIndex = Math.max(0, Math.min(todayIndex, rewardEntries.length - 1));

  const [id, reward] = rewardEntries[safeIndex];
  const dayNumber = Number(id) + 1;

  badge.textContent = t("TODAY'S LITTLE GIFT · DAY {n}", { n: dayNumber });

  readyBadge.textContent = canClaim
    ? t("DAY {n} IS READY", { n: dayNumber })
    : t("DAY {n} COLLECTED", { n: dayNumber });

  preview.replaceChildren();

  for (const [key, value] of Object.entries(reward)) {
    preview.appendChild(createRewardRow(key, value, true));
  }

  const previewDay = document.getElementById("dailyPreviewDay");

  if (previewDay) {
    previewDay.textContent = t("DAY {n}", { n: dayNumber });
  }
}

function renderProgress(claimedCount) {
  const count = document.getElementById("dailyProgressCount");
  const fill = document.getElementById("dailyProgressFill");

  const safeCount = Math.min(claimedCount, totalDays);

  if (count) {
    count.textContent = t("{n} of {total} rewards collected", { n: safeCount, total: totalDays });
  }

  if (fill) {
    fill.style.width = `${(safeCount / totalDays) * 100}%`;
  }
}

export function initDailyPage(onChange = () => {}) {
  if (!list || !claimButton) {
    console.error("Daily rewards page elements not found!");
    return;
  }

  onChangeCallback = onChange;

  if (isInitialized) {
    renderDailyList();
    return;
  }

  list.replaceChildren();

  for (const [id, reward] of Object.entries(DAILY_REWARDS)) {
    list.appendChild(createRewardCard(id, reward));
  }

  claimButton.addEventListener("click", handleClaim);

  isInitialized = true;

  renderDailyList();
}

function handleClaim() {
  const result = claimDaily();

  if (!result.ok) return;

  save();

  renderDailyList();
  onChangeCallback();
}

export function renderDailyList() {
  if (!list) return;

  const { claimedCount, todayIndex, canClaim } = checkDailyCount();

  for (const card of list.children) {
    const index = Number(card.dataset.id);

    const claimed = index < claimedCount;
    const today = index === todayIndex && !claimed;
    const future = !claimed && !today;

    card.classList.toggle("is-claimed", claimed);
    card.classList.toggle("is-today", today);
    card.classList.toggle("is-future", future);

    const status = card.querySelector(".daily-card-status");

    if (status) {
      status.textContent = claimed
        ? t("Collected")
        : today
          ? t("Today")
          : t("Coming up");
    }
  }

  renderProgress(claimedCount);
  // after claiming todayIndex is -1: show the day that was just collected
  // (claimedCount - 1), not day 1
  renderCurrentReward(canClaim ? todayIndex : claimedCount - 1, canClaim);

  claimButton.disabled = !canClaim;

  if (canClaim) {
    claimButton.textContent = t("Claim my reward");
  } else if (claimedCount >= totalDays) {
    claimButton.textContent = t("All rewards collected!");
  } else {
    claimButton.textContent = t("Already collected");
  }
}
