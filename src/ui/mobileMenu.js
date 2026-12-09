import { t } from "../i18n/i18n.js";
// src/ui/mobileMenu.js
// Phones: the sidebar is hidden off-screen and slides in with the ☰ button.
// On a wide screen the button and the backdrop are hidden by CSS, so none of this is visible.

const toggle = document.querySelector(".menu-toggle");
const backdrop = document.querySelector(".sidebar-backdrop");

// same width as the @media in styles2/base/mobile.css
const mobileQuery = matchMedia("(max-width: 900px)");

export function setMenuOpen(open) {
  if (!toggle) return;
  document.body.classList.toggle("menu-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? t("Close menu") : t("Open menu"));
}

export function isMobileLayout() {
  return mobileQuery.matches;
}

export function initMobileMenu() {
  if (!toggle) return;

  toggle.addEventListener("click", () => {
    setMenuOpen(!document.body.classList.contains("menu-open"));
  });

  backdrop?.addEventListener("click", () => setMenuOpen(false));

  // picking a page closes the menu
  for (const btn of document.querySelectorAll(".sidebar [data-nav]")) {
    btn.addEventListener("click", () => setMenuOpen(false));
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenuOpen(false);
  });

  // phone turned to landscape / window made wider: no menu state left behind
  mobileQuery.addEventListener("change", () => setMenuOpen(false));
}
