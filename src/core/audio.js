// src/core/audio.js
// Every sound in the game goes through here, so the volume sliders control all of them.
import { assetUrl } from "../config/paths.js";

// Volume settings are kept apart from the game save: a Rewind or a save reset must not touch them
const KEY = "ccl-volume";
export const volume = { music: 0.5, sfx: 1 };

try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  for (const kind of Object.keys(volume)) {
    const value = Number(saved?.[kind]);
    if (Number.isFinite(value)) volume[kind] = Math.min(1, Math.max(0, value));
  }
} catch {
  // no storage (private window, blocked site data): defaults are used
}

const listeners = [];

/** fn() runs every time a slider moves (music.js uses it to update the track volume). */
export function onVolumeChange(fn) {
  listeners.push(fn);
}

export function setVolume(kind, value) {
  volume[kind] = value;
  try {
    localStorage.setItem(KEY, JSON.stringify(volume));
  } catch {
    // the setting still works until the page is reloaded
  }
  for (const fn of listeners) fn();
}

/**
 * A sound effect. `base` is its own loudness (achievement louder than the sidebar),
 * the "Sounds" slider scales it. Returns a function that plays the sound.
 */
export function createSound(path, base = 0.5) {
  const audio = new Audio(assetUrl(path));
  audio.preload = "auto";

  function play() {
    if (volume.sfx === 0) return;
    audio.volume = base * volume.sfx;
    audio.currentTime = 0;
    audio.play().catch((error) => {
      console.warn(`Could not play ${path}:`, error);
    });
  }

  // for long sounds that must end together with their event: playUfoSound.stop()
  play.stop = () => {
    audio.pause();
    audio.currentTime = 0;
  };

  return play;
}
