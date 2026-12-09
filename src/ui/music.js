import { assetUrl } from "../config/paths.js";
import { volume, setVolume, onVolumeChange } from "../core/audio.js";

const TRACKS = [
  "/sounds/back1.mp3",
  "/sounds/back2.mp3",
  "/sounds/back3.mp3",
  "/sounds/back4.mp3",
  "/sounds/back5.mp3",
];

const BASE = 0.25; // background music is quieter than the effects

const music = new Audio();
music.volume = BASE * volume.music;
let index = 0;

function playTrack(i) {
  index = i % TRACKS.length; // after the last track back to the first
  music.src = assetUrl(TRACKS[index]);
  music.play().catch((error) => {
    console.warn("Could not play music:", error);
  });
}

music.addEventListener("ended", () => playTrack(index + 1));

// Ads have their own sound: the music waits and then goes on from the same place
let pausedForAd = false;

export function pauseMusic() {
  if (!music.src || music.paused) return; // not started yet / already paused
  music.pause();
  pausedForAd = true;
}

export function resumeMusic() {
  if (!pausedForAd) return; // only resume what pauseMusic() stopped
  pausedForAd = false;
  music.play().catch((error) => {
    console.warn("Could not resume music:", error);
  });
}

onVolumeChange(() => {
  music.volume = BASE * volume.music;
});

function initVolumeSliders() {
  for (const [id, kind] of [
    ["musicVolume", "music"],
    ["sfxVolume", "sfx"],
  ]) {
    const slider = document.getElementById(id);
    if (!slider) continue;
    slider.value = volume[kind];
    slider.addEventListener("input", () => {
      setVolume(kind, Number(slider.value));
    });
  }
}

export function initMusic() {
  initVolumeSliders();

  // browsers block audio until the first click / key press
  const start = () => {
    if (music.src) return; // pointerdown and keydown can both fire
    playTrack(Math.floor(Math.random() * TRACKS.length));
  };
  window.addEventListener("pointerdown", start, { once: true });
  window.addEventListener("keydown", start, { once: true });
}
