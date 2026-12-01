import { state } from "../../core/state.js";
import { formatNumber } from "../../utils/format.js";

export function renderHeader() {
  document.querySelector(".treats-count").textContent = formatNumber(
    Math.floor(state.treats),
  );
  document.querySelector(".dust-count").textContent = formatNumber(
    Math.floor(state.dust),
  );
  document.querySelector(".prestige-count").textContent = formatNumber(
    state.prestige,
  );
}
