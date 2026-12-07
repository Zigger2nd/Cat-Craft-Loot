// src/ui/router.js
// One page, several "views". Only one <section data-view="..."> is visible.
// Nav buttons: <button data-nav="skins">. The current view lives in the URL hash (#skins).

import { createSound } from "../core/audio.js";

const DEFAULT_VIEW = "home";

const playNavSound = createSound("/sounds/sidebar.mp3", 0.4);

const hooks = {}; // viewId -> [functions to run when the view opens]
let current = null;
let leaveGuard = () => true;

/** Run fn every time the view is opened (render lists, refresh counters...). */
export function onViewShow(id, fn) {
  (hooks[id] ??= []).push(fn);
}

/** fn(from, to) returns false to block leaving (e.g. while the loot box is spinning). */
export function setLeaveGuard(fn) {
  leaveGuard = fn;
}

export function getCurrentView() {
  return current;
}

export function showView(id) {
  const sections = [...document.querySelectorAll("[data-view]")];
  const next = sections.some((s) => s.dataset.view === id) ? id : DEFAULT_VIEW;

  if (next === current) return;

  if (current !== null && leaveGuard(current, next) === false) {
    if (location.hash.slice(1) !== current) location.hash = current;
    return;
  }

  for (const section of sections) {
    section.hidden = section.dataset.view !== next;
  }

  for (const btn of document.querySelectorAll("[data-nav]")) {
    const active = btn.dataset.nav === next;
    btn.classList.toggle("active", active);
    if (active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  }

  current = next;
  if (location.hash.slice(1) !== next) location.hash = next;

  for (const fn of hooks[next] ?? []) fn();
}

/** Call LAST in main.js, after every onViewShow() is registered. */
export function initRouter() {
  for (const btn of document.querySelectorAll("[data-nav]")) {
    btn.addEventListener("click", () => {
      // sound only when the page really changes (not on the already open one)
      if (btn.dataset.nav !== current) playNavSound();
      showView(btn.dataset.nav);
    });
  }

  // plain links to a view (<a href="#home">: the logo, "Back to my cozy corner")
  // change the page through the hash, so they need the sound here too
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    link.addEventListener("click", () => {
      if (link.getAttribute("href").slice(1) !== current) playNavSound();
    });
  }

  window.addEventListener("hashchange", () => {
    showView(location.hash.slice(1));
  });

  showView(location.hash.slice(1) || DEFAULT_VIEW);
}
