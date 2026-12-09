import { createSound } from "../core/audio.js";

const playNotificationSound = createSound("/sounds/notification.mp3", 0.5);

/**
 * @param {{ sound?: boolean }} options  sound: false when the caller plays
 *   its own sound (achievements have their own jingle)
 */
export function showToast(titleText, message, { sound = true } = {}) {
  const container = document.getElementById("toastContainer");
  if (!container) {
    return;
  }

  if (sound) playNotificationSound();
  if (container.matches(":popover-open")) container.hidePopover();
  container.showPopover();
  const toast = document.createElement("div");
  toast.classList.add("toast");

  const titleEl = document.createElement("span");
  titleEl.classList.add("toast-title");

  const messageEl = document.createElement("span");
  messageEl.classList.add("toast-text");

  container.appendChild(toast);
  toast.appendChild(titleEl);
  toast.appendChild(messageEl);

  titleEl.textContent = titleText;
  messageEl.textContent = message;

  setTimeout(() => {
    toast.classList.add("hide");
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}
