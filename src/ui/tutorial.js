import { t } from "../i18n/i18n.js";
import { TUTORIAL_STEPS } from "../config/tutorial.js";
import { state } from "../core/state.js";
import { save } from "../storage/save.js";
import { showView } from "./router.js";
import { setMenuOpen, isMobileLayout } from "./mobileMenu.js";

const root = document.getElementById("tutorial");
const spotlight = root?.querySelector(".tutorial-spotlight");
const card = root?.querySelector(".tutorial-card");

const PADDING = 8; // space between the element and the highlight
const GAP = 16; // space between the highlight and the card

let index = 0;

export function initTutorial() {
  if (!root) return;

  root.querySelector(".tutorial-next").addEventListener("click", next);
  root.querySelector(".tutorial-back").addEventListener("click", back);
  root.querySelector(".tutorial-skip").addEventListener("click", finish);

  // "Replay guide" on the Instructions page
  document
    .querySelector(".intro-replay-btn")
    ?.addEventListener("click", startTutorial);

  // the highlight must follow the element when the window is resized or
  // anything scrolls (capture = true also catches scrolling inside .view-host)
  const follow = () => !root.hidden && placeStep();
  window.addEventListener("resize", follow);
  document.addEventListener("scroll", follow, true);

  if (!state.tutorialDone) startTutorial();
}

export function startTutorial() {
  index = 0;
  root.hidden = false;
  showStep();
}

function next() {
  if (index === TUTORIAL_STEPS.length - 1) return finish();
  index++;
  showStep();
}

function back() {
  if (index === 0) return;
  index--;
  showStep();
}

function finish() {
  root.hidden = true;
  setMenuOpen(false);
  state.tutorialDone = true;
  save();
}

function showStep() {
  const step = TUTORIAL_STEPS[index];

  if (step.view) showView(step.view);

  root.querySelector(".tutorial-step").textContent =
    `${index + 1} / ${TUTORIAL_STEPS.length}`;
  root.querySelector(".tutorial-title").textContent = t(step.title);
  root.querySelector(".tutorial-text").textContent = t(step.text);
  root.querySelector(".tutorial-back").hidden = index === 0;
  root.querySelector(".tutorial-next").textContent =
    index === TUTORIAL_STEPS.length - 1 ? t("Let's play!") : t("Next");

  const target = step.target && document.querySelector(step.target);

  // phones: menu items live in the slide-in menu, open it for those steps
  let menuMoved = false;
  if (isMobileLayout()) {
    const needMenu = Boolean(target?.closest(".sidebar"));
    menuMoved = needMenu !== document.body.classList.contains("menu-open");
    setMenuOpen(needMenu);
  }

  // instant, not smooth: we measure the element right after scrolling
  target?.scrollIntoView({ block: "center", behavior: "instant" });

  // wait one frame: showView / scroll must finish before we measure;
  // if the menu is sliding in or out, wait for its animation (0.25s in mobile.css)
  if (menuMoved) setTimeout(placeStep, 300);
  else requestAnimationFrame(placeStep);
}

function placeStep() {
  const step = TUTORIAL_STEPS[index];
  const target = step.target && document.querySelector(step.target);
  const rect = target?.getBoundingClientRect();

  // no target, or it's hidden (e.g. sidebar on mobile) → centered card
  if (!rect || rect.width === 0) {
    root.classList.add("is-centered");
    card.style.top = `${(innerHeight - card.offsetHeight) / 2}px`;
    card.style.left = `${(innerWidth - card.offsetWidth) / 2}px`;
    return;
  }

  root.classList.remove("is-centered");

  Object.assign(spotlight.style, {
    top: `${rect.top - PADDING}px`,
    left: `${rect.left - PADDING}px`,
    width: `${rect.width + PADDING * 2}px`,
    height: `${rect.height + PADDING * 2}px`,
  });

  const cardH = card.offsetHeight;
  const cardW = card.offsetWidth;

  // card on the side of the element that has more free space…
  const spaceBelow = innerHeight - rect.bottom;
  const spaceAbove = rect.top;
  let top =
    spaceBelow >= spaceAbove ? rect.bottom + GAP : rect.top - GAP - cardH;

  // …and never outside the screen (16px margin on every side)
  top = Math.min(Math.max(16, top), innerHeight - cardH - 16);
  const left = Math.min(Math.max(16, rect.left), innerWidth - cardW - 16);

  card.style.top = `${top}px`;
  card.style.left = `${left}px`;
}
