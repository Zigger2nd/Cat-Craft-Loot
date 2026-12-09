// src/i18n/i18n.js
// Translations. English is written right in the code and in index.html;
// ru.js / lv.js map that English text to its translation:
//   "Shop": "Магазин"
//   "Lost {n} treats!": "Потеряно {n} лакомств!"
// A text that is missing from the dictionary simply stays in English.
//
// In JS:   t("Lost {n} treats!", { n: amount })
// In HTML: nothing to do, translatePage() swaps every text it finds in the dictionary.

import ru from "./ru.js";
import lv from "./lv.js";

export const LANGUAGES = { en: "EN", ru: "RU", lv: "LV" };
const DICTIONARIES = { en: {}, ru, lv };

const KEY = "ccl-lang";

function detectLanguage() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved in DICTIONARIES) return saved;
  } catch {
    // no storage: fall back to the browser language
  }
  const browser = (navigator.language || "en").slice(0, 2).toLowerCase();
  return browser in DICTIONARIES ? browser : "en";
}

export const lang = detectLanguage();
const dict = DICTIONARIES[lang];

/** Translate one English text; {name} placeholders are filled from vars. */
export function t(text, vars = {}) {
  const template = dict[text] ?? text;
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    name in vars ? String(vars[name]) : match,
  );
}

// texts in index.html have line breaks and indentation: compare them squashed
const squash = (text) => text.replace(/\s+/g, " ").trim();

const ATTRIBUTES = ["aria-label", "title", "placeholder", "alt"];

/** Swap every known English text inside root (text nodes, a few attributes, <template>s). */
export function translatePage(root = document.body) {
  if (lang === "en") return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const key = squash(node.nodeValue);
    if (!key || !(key in dict)) continue;
    // keep the spaces around the text (they separate it from <span>s next to it)
    const [, before, , after] = node.nodeValue.match(/^(\s*)([\s\S]*?)(\s*)$/);
    node.nodeValue = before + dict[key] + after;
  }

  for (const el of root.querySelectorAll("*")) {
    for (const attr of ATTRIBUTES) {
      const value = el.getAttribute(attr);
      if (value && squash(value) in dict) el.setAttribute(attr, dict[squash(value)]);
    }
  }

  // cards are cloned from <template>, their content is not in the normal DOM tree
  for (const template of root.querySelectorAll("template")) {
    translatePage(template.content);
  }
}

/** EN / RU / LV buttons; a change reloads the page so every list is rebuilt in the new language. */
export function initLanguageSwitcher() {
  document.documentElement.lang = lang;

  for (const btn of document.querySelectorAll("[data-lang]")) {
    const active = btn.dataset.lang === lang;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));

    btn.addEventListener("click", () => {
      if (btn.dataset.lang === lang) return;
      try {
        localStorage.setItem(KEY, btn.dataset.lang);
      } catch {
        return; // can't remember the choice, so a reload would undo it
      }
      location.reload();
    });
  }
}
