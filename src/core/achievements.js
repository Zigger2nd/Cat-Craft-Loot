import { state } from "./state.js";
import { ACHIEVEMENTS } from "../config/achievements.js";
import { SKINS } from "../config/skins.js";
import { showToast } from "../ui/toast.js";
import { save } from "../storage/save.js";
import { assetUrl } from "../config/paths.js";

const countSkins = (rarity) =>
  state.ownedSkins.filter((id) => SKINS[id]?.rarity === rarity).length;

// stat name (used in config/achievements.js) → current value
const STATS = {
  // counters in state.stats
  totalClicks: () => state.stats.totalClicks,
  boxesOpened: () => state.stats.boxesOpened,
  totalTreats: () => state.stats.totalTreats,
  totalDust: () => state.stats.totalDust,
  crits: () => state.stats.crits,
  rageActivations: () => state.stats.rageActivations,
  duplicates: () => state.stats.duplicates,
  bubblesCaught: () => state.stats.bubblesCaught,
  goldenCoins: () => state.stats.goldenCoins,
  adsWatched: () => state.stats.adsWatched,
  offlineMaxed: () => state.stats.offlineMaxed,

  // read straight from the rest of the state
  // only ids that exist in SKINS, so a stale id from an old save can't fake "all skins"
  skinsOwned: () => state.ownedSkins.filter((id) => SKINS[id]).length,
  legendaryOwned: () => countSkins("legendary"),
  secretOwned: () => countSkins("secret"),
  dailyStreak: () => state.dailyStreak,
  rewinds: () => state.rewinds,
  prestigeEarned: () => state.prestigeEarned,
  skillsLearned: () => state.skillTree.length,
  generatorTypes: () =>
    Object.values(state.generators).filter((level) => level > 0).length,
  backgroundsOwned: () => state.ownedBackgrounds.length,
  clickLevel: () => state.clickLevel,
  codesRedeemed: () => state.redeemedCodes.length,
};

export function getStat(name) {
  return STATS[name]?.() ?? 0;
}

function checkAchievements() {
  const unlocked = [];

  for (const a of ACHIEVEMENTS) {
    if (state.achievements.includes(a.id)) {
      continue;
    }
    if (getStat(a.stat) < a.target) {
      continue;
    }
    state.achievements.push(a.id);
    if (a.reward) {
      for (const [key, amount] of Object.entries(a.reward)) {
        state[key] += amount;
        if (key === "dust") state.stats.totalDust += amount;
      }
    }
    unlocked.push(a);
  }

  return unlocked;
}

const achievementSound = new Audio(assetUrl("/sounds/achievement.mp3"));
achievementSound.volume = 1;

export function notifyAchievements() {
  const unlocked = checkAchievements();

  for (const a of unlocked) {
    showToast("Achievement unlocked!", a.name);
    achievementSound.currentTime = 0;
    achievementSound.play().catch((error) => {
      console.warn("Could not play achievement sound:", error);
    });
  }

  if (unlocked.length > 0) {
    save();
  }
}
