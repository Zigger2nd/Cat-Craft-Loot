import { t } from "../../i18n/i18n.js";
import { formatNumber } from "../../utils/format.js";

export function showClickEffect(event, amount, isCrit, isStreak = false) {
  const container = document.querySelector(".cat-container");

  if (!container) {
    return;
  }

  const rect = container.getBoundingClientRect();
  const effect = document.createElement("span");

  effect.classList.add("floating-treat");

  // small click values keep 2 decimals (1.25), big ones are shortened (12.5K)
  const formattedAmount =
    typeof amount === "number"
      ? `${amount >= 0 ? "+" : ""}${
          Math.abs(amount) < 10_000 ? amount.toFixed(2) : formatNumber(amount)
        }`
      : amount;

  const label = [isStreak && t("STREAK!"), isCrit && t("CRIT!")].filter(Boolean);
  effect.textContent = [...label, formattedAmount].join(" ");
  effect.classList.toggle("crit", Boolean(isCrit || isStreak));

  effect.style.left = `${event.clientX - rect.left}px`;
  effect.style.top = `${event.clientY - rect.top}px`;

  container.appendChild(effect);

  effect.addEventListener("animationend", () => effect.remove(), {
    once: true,
  });
}
