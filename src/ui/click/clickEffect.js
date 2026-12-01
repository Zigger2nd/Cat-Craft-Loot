import { formatNumber } from "../../utils/format.js";

export function showClickEffect(event, amount, isCrit) {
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

  effect.textContent = isCrit ? `CRIT! ${formattedAmount}` : formattedAmount;
  effect.classList.toggle("crit", isCrit);

  effect.style.left = `${event.clientX - rect.left}px`;
  effect.style.top = `${event.clientY - rect.top}px`;

  container.appendChild(effect);

  effect.addEventListener("animationend", () => effect.remove(), {
    once: true,
  });
}
