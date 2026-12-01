import { state } from "./state.js";
import { PROMO_CODES } from "../config/promoCodes.js";
import { hasSkill } from "./skillTree.js";
import { SKINS } from "../config/skins.js";

// Case, spaces and punctuation don't matter, Ё = Е:
// "Hello, world!" → "HELLOWORLD"
function normalize(text) {
  return String(text)
    .toUpperCase()
    .replace(/Ё/g, "Е")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

// Same codes as in the config, but with normalized keys (built once)
const CODES = Object.fromEntries(
  Object.entries(PROMO_CODES).map(([code, skinId]) => [normalize(code), skinId]),
);

export function redeemCode(input) {
  if (!hasSkill("secretEvent")) return { ok: false, reason: "invalid" };
  const code = normalize(input);
  if (!code) return { ok: false, reason: "invalid" };
  const skinId = CODES[code];

  if (!skinId || !SKINS[skinId]) return { ok: false, reason: "invalid" };
  if (state.redeemedCodes.includes(code)) return { ok: false, reason: "used" };

  state.redeemedCodes.push(code);
  if (!state.ownedSkins.includes(skinId)) state.ownedSkins.push(skinId);

  return { ok: true, skinId };
}
