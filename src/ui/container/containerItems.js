import { state } from "../../core/state.js";
import { assetUrl } from "../../config/paths.js";
import { CONTAINER_SKINS } from "../../config/containerSkins.js";

const ITEMS = {
  beds: {
    className: "container-bed",
    generator: "bed",
  },

  bowls: {
    className: "container-bowl",
    generator: "bowl",
    frameDuration: 500,
  },

  boxes: {
    className: "container-box",
    generator: "box",
  },

  scratchers: {
    className: "container-scratcher",
    generator: "scratcher",
  },

  toys: {
    className: "container-toy",
    generator: "toy",
    frameDuration: 100,
    speed: 70,
  },
};

let container = null;
let animationFrameId = null;

const animations = {
  bowls: {
    frames: [],
    frameIndex: 0,
    frameElapsed: 0,
  },

  toys: {
    frames: [],
    frameIndex: 0,
    frameElapsed: 0,
    x: 0,
    velocity: ITEMS.toys.speed,
  },
};

let previousTime = 0;

/* -------------------------------------------------------
CONTAINER
------------------------------------------------------- */

function getContainer() {
  const element = document.querySelector(".cat-container");

  if (!element) {
    console.warn("Container items: .cat-container not found.");
    return null;
  }

  return element;
}

/* -------------------------------------------------------
SKIN HELPERS
------------------------------------------------------- */

function getDefaultSkin(category) {
  const skins = CONTAINER_SKINS[category];

  return (
    Object.entries(skins).find(([, skin]) => skin.default)?.[0] ??
    Object.keys(skins)[0]
  );
}

function getEquippedSkin(category) {
  const skins = CONTAINER_SKINS[category];
  const equippedId = state.containerSkins?.[category];

  if (equippedId && skins[equippedId]) {
    return equippedId;
  }

  return getDefaultSkin(category);
}

function getSkinFrames(skin) {
  if (Array.isArray(skin.frames) && skin.frames.length > 0) {
    return skin.frames.map((frame) => assetUrl(frame));
  }

  if (skin.image) {
    return [assetUrl(skin.image)];
  }

  return [];
}

/* -------------------------------------------------------
IMAGE HELPERS
------------------------------------------------------- */

function getImage(className) {
  return container.querySelector(`.${className}`);
}

function createImage(className) {
  let image = getImage(className);

  if (image) {
    return image;
  }

  image = document.createElement("img");

  image.className = className;
  image.alt = "";
  image.draggable = false;
  image.setAttribute("aria-hidden", "true");

  image.addEventListener("error", () => {
    console.error("Container item image failed to load:", image.src);
  });

  container.appendChild(image);

  return image;
}

function preloadFrames(frames) {
  frames.slice(1).forEach((src) => {
    const image = new Image();
    image.src = src;
  });
}

/* -------------------------------------------------------
BED
------------------------------------------------------- */

function updateBed() {
  if ((Number(state.generators?.bed) || 0) < 1) {
    return;
  }

  const skinId = getEquippedSkin("beds");
  const skin = CONTAINER_SKINS.beds[skinId];

  if (!skin) return;

  const bed = createImage(ITEMS.beds.className);

  if (bed.dataset.skinId === skinId) {
    return;
  }

  bed.dataset.skinId = skinId;
  bed.src = assetUrl(skin.image);
}

/* -------------------------------------------------------
BOX (static image, like the bed)
------------------------------------------------------- */

function updateBox() {
  if ((Number(state.generators?.box) || 0) < 1) {
    return;
  }

  const skinId = getEquippedSkin("boxes");
  const skin = CONTAINER_SKINS.boxes[skinId];

  if (!skin) return;

  const box = createImage(ITEMS.boxes.className);

  if (box.dataset.skinId === skinId) {
    return;
  }

  box.dataset.skinId = skinId;
  box.src = assetUrl(skin.image);
}

/* -------------------------------------------------------
SCRATCHER (static image, like the bed)
------------------------------------------------------- */

function updateScratcher() {
  if ((Number(state.generators?.scratcher) || 0) < 1) {
    return;
  }

  const skinId = getEquippedSkin("scratchers");
  const skin = CONTAINER_SKINS.scratchers[skinId];

  if (!skin) return;

  const scratcher = createImage(ITEMS.scratchers.className);

  if (scratcher.dataset.skinId === skinId) {
    return;
  }

  scratcher.dataset.skinId = skinId;
  scratcher.src = assetUrl(skin.image);
}

/* -------------------------------------------------------
BOWL
------------------------------------------------------- */

function updateBowl() {
  if ((Number(state.generators?.bowl) || 0) < 1) {
    return;
  }

  const skinId = getEquippedSkin("bowls");
  const skin = CONTAINER_SKINS.bowls[skinId];

  if (!skin) return;

  const bowl = createImage(ITEMS.bowls.className);

  if (bowl.dataset.skinId === skinId) {
    return;
  }

  const frames = getSkinFrames(skin);

  if (!frames.length) {
    console.error("No bowl images found for:", skinId);
    return;
  }

  bowl.dataset.skinId = skinId;

  animations.bowls.frames = frames;
  animations.bowls.frameIndex = 0;
  animations.bowls.frameElapsed = 0;

  bowl.src = frames[0];

  preloadFrames(frames);
}

/* -------------------------------------------------------
TOY
------------------------------------------------------- */

function updateToy() {
  if ((Number(state.generators?.toy) || 0) < 1) {
    return;
  }

  const skinId = getEquippedSkin("toys");
  const skin = CONTAINER_SKINS.toys[skinId];

  if (!skin) return;

  const toy = createImage(ITEMS.toys.className);

  if (toy.dataset.skinId === skinId) {
    return;
  }

  const frames = getSkinFrames(skin);

  if (!frames.length) {
    console.error("No toy images found for:", skinId);
    return;
  }

  toy.dataset.skinId = skinId;

  animations.toys.frames = frames;
  animations.toys.frameIndex = 0;
  animations.toys.frameElapsed = 0;

  toy.src = frames[0];

  preloadFrames(frames);
}

/* -------------------------------------------------------
ANIMATION
------------------------------------------------------- */

function animateFrames(animation, image, delta, frameDuration) {
  if (!image || !image.isConnected || animation.frames.length <= 1) {
    return;
  }

  animation.frameElapsed += delta * 1000;

  if (animation.frameElapsed >= frameDuration) {
    animation.frameElapsed %= frameDuration;

    animation.frameIndex = (animation.frameIndex + 1) % animation.frames.length;

    image.src = animation.frames[animation.frameIndex];
  }
}

function animate(time) {
  if (!container || !container.isConnected) {
    animationFrameId = null;
    return;
  }

  if (previousTime === 0) {
    previousTime = time;
  }

  const delta = Math.min((time - previousTime) / 1000, 0.05);

  previousTime = time;

  /* Bowl animation */

  const bowl = getImage(ITEMS.bowls.className);

  animateFrames(animations.bowls, bowl, delta, ITEMS.bowls.frameDuration);

  /* Toy animation */

  const toy = getImage(ITEMS.toys.className);

  if (toy && toy.isConnected) {
    animateFrames(animations.toys, toy, delta, ITEMS.toys.frameDuration);

    const maxX = Math.max(0, container.clientWidth - toy.offsetWidth);

    const toyAnimation = animations.toys;

    toyAnimation.x = Math.min(toyAnimation.x, maxX);

    toyAnimation.x += toyAnimation.velocity * delta;

    if (toyAnimation.x >= maxX) {
      toyAnimation.x = maxX;
      toyAnimation.velocity = -ITEMS.toys.speed;
    } else if (toyAnimation.x <= 0) {
      toyAnimation.x = 0;
      toyAnimation.velocity = ITEMS.toys.speed;
    }

    toy.style.left = `${toyAnimation.x}px`;

    toy.style.top = `${Math.max(
      0,
      container.clientHeight - toy.offsetHeight,
    )}px`;
  }

  animationFrameId = requestAnimationFrame(animate);
}

/* -------------------------------------------------------
PUBLIC FUNCTIONS
------------------------------------------------------- */

export function updateContainerItems() {
  container = getContainer();

  if (!container) return;

  updateBed();
  updateBox();
  updateScratcher();
  updateBowl();
  updateToy();

  const hasAnimatedItems =
    (Number(state.generators?.bowl) || 0) >= 1 ||
    (Number(state.generators?.toy) || 0) >= 1;

  if (hasAnimatedItems && animationFrameId === null) {
    previousTime = 0;
    animationFrameId = requestAnimationFrame(animate);
  }
}

export function initContainerItems() {
  updateContainerItems();
}
