import { t } from "../../i18n/i18n.js";
import { canClaimDaily, checkDailyCount } from "../../core/offline.js";

// Home banner "Your Day N reward is ready!" + the dot on the Daily menu item.
// The day number comes from checkDailyCount(), the same as on the Daily page
export function renderDailyBanner() {
  const canClaim = canClaimDaily();

  const banner = document.querySelector(".daily-banner");

  if (banner) {
    banner.hidden = !canClaim;

    const text = banner.querySelector(".banner-text");
    if (text && canClaim) {
      const { todayIndex } = checkDailyCount();
      text.textContent = t(
        "A little something is waiting. Your Day {n} reward is ready!",
        { n: todayIndex + 1 },
      );
    }
  }

  const navDaily = document.querySelector('[data-nav="daily"]');
  if (navDaily) {
    navDaily.classList.toggle("has-badge", canClaim);
  }
}
