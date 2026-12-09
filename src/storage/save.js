import { state } from "../core/state.js";
import { BACKGROUNDS } from "../config/backgrounds.js";
import { GENERATORS } from "../config/generators.js";

// Every counter in state.stats (achievements read them)
const STAT_FIELDS = [
  "totalClicks",
  "boxesOpened",
  "totalTreats",
  "totalDust",
  "crits",
  "rageActivations",
  "duplicates",
  "bubblesCaught",
  "goldenCoins",
  "adsWatched",
  "offlineMaxed",
];

const NUMBER_FIELDS = [
  "treats",
  "dust",
  "energy",
  "clickLevel",
  "prestige",
  "prestigeEarned",
];

export function save() {
  if (
    NUMBER_FIELDS.some(
      (field) => !Number.isFinite(state[field]) || state[field] < 0,
    )
  ) {
    console.error("Game was not saved because a number is invalid.");
    return;
  }

  try {
    state.lastSeen = Date.now();

    localStorage.setItem("save", JSON.stringify(state));
  } catch (error) {
    console.error("Could not save game:", error);
  }
}

export function load() {
  try {
    const saved = localStorage.getItem("save");

    if (saved) {
      const savedData = JSON.parse(saved);

      if (
        savedData &&
        typeof savedData === "object" &&
        !Array.isArray(savedData)
      ) {
        if (savedData.version === state.version) {
          Object.assign(state, savedData);
        } else {
          // save from an older version of the game: progress is reset,
          // the player starts a new game (the checks below still run)
          console.info(
            `Old save (version ${savedData.version}) was reset to version ${state.version}.`,
          );
          localStorage.removeItem("save");
        }
      }
    }
  } catch (error) {
    console.error("Could not load saved game:", error);
  }

  for (const field of NUMBER_FIELDS) {
    const value = Number(state[field]);

    state[field] = Number.isFinite(value) && value >= 0 ? value : 0;
  }

  if (
    !state.generators ||
    typeof state.generators !== "object" ||
    Array.isArray(state.generators)
  ) {
    state.generators = {};
  }

  // Old saves have no newer stat counters: every missing/broken one starts at 0
  if (
    !state.stats ||
    typeof state.stats !== "object" ||
    Array.isArray(state.stats)
  ) {
    state.stats = {};
  }

  for (const key of STAT_FIELDS) {
    const value = Number(state.stats[key]);

    state.stats[key] = Number.isFinite(value) && value >= 0 ? value : 0;
  }

  // drop generators that are no longer in the config (e.g. an old "Box" key)
  for (const id of Object.keys(state.generators)) {
    if (!Object.hasOwn(GENERATORS, id)) delete state.generators[id];
  }

  for (const id of Object.keys(GENERATORS)) {
    const level = Number(state.generators[id] ?? 0);

    state.generators[id] = Number.isInteger(level) && level >= 0 ? level : 0;
  }

  if (!Array.isArray(state.ownedBackgrounds)) {
    state.ownedBackgrounds = ["cozy_room"];
  }

  state.ownedBackgrounds = [
    ...new Set(
      state.ownedBackgrounds.filter(
        (id) => typeof id === "string" && Object.hasOwn(BACKGROUNDS, id),
      ),
    ),
  ];

  if (!state.ownedBackgrounds.includes("cozy_room")) {
    state.ownedBackgrounds.unshift("cozy_room");
  }

  if (
    typeof state.equippedBackground !== "string" ||
    !Object.hasOwn(BACKGROUNDS, state.equippedBackground) ||
    !state.ownedBackgrounds.includes(state.equippedBackground)
  ) {
    state.equippedBackground = "cozy_room";
  }
  if (!Array.isArray(state.redeemedCodes)) state.redeemedCodes = [];
}
