import { t } from "../i18n/i18n.js";
import { redeemCode } from "../core/promo.js";
import { SKINS } from "../config/skins.js";
import { assetUrl } from "../config/paths.js";
import { showSkinReward } from "./skins/skinReward.js";
import { save } from "../storage/save.js";
import { hasSkill } from "../core/skillTree.js";

const promoBox = document.querySelector(".promo-box");

export function initPromo(onChange) {
  const form = document.getElementById("promoForm");
  const input = document.getElementById("promoInput");
  const message = document.getElementById("promoMessage");
  if (!form || !input || !message) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const result = redeemCode(input.value);

    if (!result.ok) {
      message.textContent =
        result.reason === "used" ? t("Code already used") : t("Wrong code");
      return;
    }

    input.value = "";
    message.textContent = "";
    save();
    onChange();

    const skin = SKINS[result.skinId];
    showSkinReward({ ...skin, image: assetUrl(skin.img) });
  });
}

export function renderPromo() {
  if (promoBox) promoBox.hidden = !hasSkill("secretEvent");
}
