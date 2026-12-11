import { state } from "../../core/state.js";
import { save } from "../../storage/save.js";
import { assetUrl } from "../../config/paths.js";
import { CONTAINER_SKINS } from "../../config/containerSkins.js";

/* =========================================
   CONFIGURATION
========================================= */

const ITEMS = {
  beds: {
    className: "container-bed",
    frameDuration: 0,
  },

  bowls: {
    className: "container-bowl",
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
    frameDuration: 100,
    speed: 70,
  },
};

/* =========================================
   STATE
========================================= */

let container = null;
let animationFrameId = null;
let previousTime = 0;
let resizeListenerAdded = false;

let containerResizeObserver = null;
let observedContainer = null;

// image -> function that starts dragging it (used to grab items behind the cat)
const dragStarters = new Map();
let catDragListenerAdded = false;
let suppressNextCatClick = false;

// How far (px) the pointer must move on the cat before it grabs the item below
const GRAB_THRESHOLD = 6;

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

/* =========================================
   CONTAINER
========================================= */

function getContainer() {
  const element = document.querySelector(".cat-container");

  if (!element) {
    console.warn("Container items: .cat-container not found.");
    return null;
  }

  return element;
}

/* =========================================
   POSITION STORAGE
========================================= */

function getPositionStorage() {
  if (!state.containerItemPositions) {
    state.containerItemPositions = {
      beds: null,
      bowls: null,
      toys: null,
      boxes: null,
      scratchers: null,
    };
  }

  return state.containerItemPositions;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getAvailableSpace(image) {
  if (!container || !image) {
    return { width: 0, height: 0 };
  }

  return {
    width: Math.max(0, container.clientWidth - image.offsetWidth),
    height: Math.max(0, container.clientHeight - image.offsetHeight),
  };
}

function getContainerCoordinates(event) {
  const rect = container.getBoundingClientRect();

  return {
    x: event.clientX - rect.left - container.clientLeft,
    y: event.clientY - rect.top - container.clientTop,
  };
}

/* =========================================
   SET POSITION
========================================= */

function setItemPosition(image, category, x, y, savePosition = true) {
  if (!container || !image) return;

  const available = getAvailableSpace(image);

  x = clamp(x, 0, available.width);
  y = clamp(y, 0, available.height);

  image.style.position = "absolute";
  image.style.left = `${x}px`;
  image.style.top = `${y}px`;
  image.style.right = "auto";
  image.style.bottom = "auto";

  if (category === "toys") {
    animations.toys.x = x;
  }

  if (savePosition) {
    const positions = getPositionStorage();

    positions[category] = {
      x: available.width > 0 ? x / available.width : 0,
      y: available.height > 0 ? y / available.height : 0,
    };
  }
}

/* =========================================
   INITIALIZE POSITION
========================================= */

function initializeItemPosition(image, category) {
  if (!container || !image) return;

  if (image.dataset.positionReady === "true") {
    return;
  }

  /*
   * Wait until the container has real dimensions.
   * ResizeObserver will initialize the item later.
   */
  if (container.clientWidth <= 0 || container.clientHeight <= 0) {
    return;
  }

  const available = getAvailableSpace(image);

  if (image.offsetWidth <= 0 || image.offsetHeight <= 0) {
    return;
  }

  const positions = getPositionStorage();
  const savedPosition = positions[category];

  let x = 0;
  let y = 0;

  if (
    savedPosition &&
    Number.isFinite(savedPosition.x) &&
    Number.isFinite(savedPosition.y)
  ) {
    x = savedPosition.x * available.width;
    y = savedPosition.y * available.height;
  } else {
    /*
     * Preserve the original CSS position
     * when no saved position exists.
     */
    const imageRect = image.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    x = imageRect.left - containerRect.left - container.clientLeft;
    y = imageRect.top - containerRect.top - container.clientTop;
  }

  image.dataset.positionReady = "true";

  setItemPosition(image, category, x, y);
}

/* =========================================
   SKIN HELPERS
========================================= */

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

/* =========================================
   IMAGE HELPERS
========================================= */

function getImage(className) {
  return container?.querySelector(`.${className}`);
}

function createImage(className, category) {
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

  initializeItemPosition(image, category);

  enableDragging(image, category);

  return image;
}

function preloadFrames(frames) {
  frames.slice(1).forEach((src) => {
    const image = new Image();
    image.src = src;
  });
}

/* =========================================
   DRAGGING
========================================= */

function enableDragging(image, category) {
  if (image.dataset.dragInitialized === "true") {
    return;
  }

  image.dataset.dragInitialized = "true";

  let isDragging = false;
  let pointerOffsetX = 0;
  let pointerOffsetY = 0;

  function startDragging(event, fromCat = false) {
    if (!fromCat && event.button !== undefined && event.button !== 0) {
      return;
    }

    if (!container || !image.isConnected) return;

    event.preventDefault();
    event.stopPropagation();

    initializeItemPosition(image, category);

    const imageRect = image.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    const pointer = getContainerCoordinates(event);

    pointerOffsetX =
      pointer.x - (imageRect.left - containerRect.left - container.clientLeft);

    pointerOffsetY =
      pointer.y - (imageRect.top - containerRect.top - container.clientTop);

    isDragging = true;

    image.dataset.dragging = "true";
    image.classList.add("is-dragging");

    image.setPointerCapture(event.pointerId);
  }

  function moveDragging(event) {
    if (!isDragging || !container) return;

    event.preventDefault();

    const pointer = getContainerCoordinates(event);

    const x = pointer.x - pointerOffsetX;
    const y = pointer.y - pointerOffsetY;

    setItemPosition(image, category, x, y);
  }

  function stopDragging() {
    if (!isDragging) return;

    isDragging = false;

    image.dataset.dragging = "false";
    image.classList.remove("is-dragging");

    const positions = getPositionStorage();
    const available = getAvailableSpace(image);

    const x = parseFloat(image.style.left) || 0;
    const y = parseFloat(image.style.top) || 0;

    positions[category] = {
      x: available.width > 0 ? x / available.width : 0,
      y: available.height > 0 ? y / available.height : 0,
    };

    if (category === "toys") {
      animations.toys.x = x;
    }

    save();
  }

  dragStarters.set(image, (event) => startDragging(event, true));

  image.addEventListener("pointerdown", (event) => startDragging(event));
  image.addEventListener("pointermove", moveDragging);
  image.addEventListener("pointerup", stopDragging);
  image.addEventListener("pointercancel", stopDragging);
  image.addEventListener("lostpointercapture", stopDragging);
}

/* =========================================
   GRAB ITEMS HIDDEN BEHIND THE CAT
   Bed / box / scratcher sit under the cat (z-index 0), so the cat
   receives the pointer. A short click still clicks the cat; pressing
   over an item and moving the pointer starts dragging that item.
========================================= */

function getItemBehindCat(x, y) {
  return document
    .elementsFromPoint(x, y)
    .find((element) => dragStarters.has(element) && element.isConnected);
}

function enableGrabBehindCat() {
  if (catDragListenerAdded || !container) return;

  const sprite = container.querySelector(".sprite");

  if (!sprite) return;

  catDragListenerAdded = true;

  sprite.addEventListener("pointerdown", (downEvent) => {
    suppressNextCatClick = false;

    if (downEvent.button !== 0) return;

    const item = getItemBehindCat(downEvent.clientX, downEvent.clientY);

    if (!item) return;

    const startX = downEvent.clientX;
    const startY = downEvent.clientY;

    function onMove(moveEvent) {
      if (moveEvent.pointerId !== downEvent.pointerId) return;

      const distance = Math.hypot(
        moveEvent.clientX - startX,
        moveEvent.clientY - startY,
      );

      if (distance < GRAB_THRESHOLD) return;

      cleanup();

      // This press became a drag, so it must not count as a cat click.
      suppressNextCatClick = true;

      dragStarters.get(item)?.(moveEvent);
    }

    function cleanup() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", cleanup);
      window.removeEventListener("pointercancel", cleanup);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", cleanup);
    window.addEventListener("pointercancel", cleanup);
  });

  // Capture on the container: runs before the cat click handler in clickCat.js.
  container.addEventListener(
    "click",
    (event) => {
      if (!suppressNextCatClick || !sprite.contains(event.target)) return;

      suppressNextCatClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );
}

/* =========================================
   BED
========================================= */

function updateBed() {
  if ((Number(state.generators?.bed) || 0) < 1) return;

  const skinId = getEquippedSkin("beds");
  const skin = CONTAINER_SKINS.beds[skinId];

  if (!skin) return;

  const bed = createImage(ITEMS.beds.className, "beds");

  if (bed.dataset.skinId === skinId) return;

  bed.dataset.skinId = skinId;

  // Change the image without resetting its position.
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

  const box = createImage(ITEMS.boxes.className, "boxes");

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

  const scratcher = createImage(ITEMS.scratchers.className, "scratchers");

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
  if ((Number(state.generators?.bowl) || 0) < 1) return;

  const skinId = getEquippedSkin("bowls");
  const skin = CONTAINER_SKINS.bowls[skinId];

  if (!skin) return;

  const bowl = createImage(ITEMS.bowls.className, "bowls");

  if (bowl.dataset.skinId === skinId) return;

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

/* =========================================
   TOY
========================================= */

function updateToy() {
  if ((Number(state.generators?.toy) || 0) < 1) return;

  const skinId = getEquippedSkin("toys");
  const skin = CONTAINER_SKINS.toys[skinId];

  if (!skin) return;

  const toy = createImage(ITEMS.toys.className, "toys");

  if (toy.dataset.skinId === skinId) return;

  const frames = getSkinFrames(skin);

  if (!frames.length) {
    console.error("No toy images found for:", skinId);
    return;
  }

  toy.dataset.skinId = skinId;

  animations.toys.frames = frames;
  animations.toys.frameIndex = 0;
  animations.toys.frameElapsed = 0;

  // Reuse the same image element and preserve its position.
  toy.src = frames[0];

  preloadFrames(frames);
}

/* =========================================
   FRAME ANIMATION
========================================= */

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

/* =========================================
   TOY MOVEMENT
========================================= */

function animateToy(toy, delta) {
  if (!toy || !toy.isConnected) return;

  // Pause only while the toy is being dragged.
  if (toy.dataset.dragging === "true") return;

  const available = getAvailableSpace(toy);
  const maxX = available.width;

  const toyAnimation = animations.toys;

  toyAnimation.x = clamp(toyAnimation.x, 0, maxX);

  toyAnimation.x += toyAnimation.velocity * delta;

  if (toyAnimation.x >= maxX) {
    toyAnimation.x = maxX;
    toyAnimation.velocity = -ITEMS.toys.speed;
  } else if (toyAnimation.x <= 0) {
    toyAnimation.x = 0;
    toyAnimation.velocity = ITEMS.toys.speed;
  }

  toy.style.left = `${toyAnimation.x}px`;
}

/* =========================================
   MAIN ANIMATION LOOP
========================================= */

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

  const bowl = getImage(ITEMS.bowls.className);

  animateFrames(animations.bowls, bowl, delta, ITEMS.bowls.frameDuration);

  const toy = getImage(ITEMS.toys.className);

  if (toy && toy.isConnected) {
    animateFrames(animations.toys, toy, delta, ITEMS.toys.frameDuration);

    animateToy(toy, delta);
  }

  animationFrameId = requestAnimationFrame(animate);
}

/* =========================================
   RESIZE POSITIONS
========================================= */

export function updateItemPositions() {
  if (!container) return;

  const positions = getPositionStorage();

  Object.entries(ITEMS).forEach(([category, config]) => {
    const image = getImage(config.className);

    if (!image || !image.isConnected) return;

    if (image.dataset.dragging === "true") return;

    /*
     * If the image was created before the container
     * finished laying out, initialize it now.
     */
    if (image.dataset.positionReady !== "true") {
      initializeItemPosition(image, category);
    }

    if (image.dataset.positionReady !== "true") return;

    const savedPosition = positions[category];

    if (!savedPosition) return;

    const available = getAvailableSpace(image);

    const x = savedPosition.x * available.width;
    const y = savedPosition.y * available.height;

    // Do not overwrite the saved normalized position.
    setItemPosition(image, category, x, y, false);
  });
}

/* =========================================
   CONTAINER RESIZE OBSERVER
========================================= */

function observeContainerSize() {
  if (!container || !("ResizeObserver" in window)) return;

  if (!containerResizeObserver) {
    containerResizeObserver = new ResizeObserver(() => {
      updateItemPositions();
    });
  }

  if (observedContainer === container) return;

  if (observedContainer) {
    containerResizeObserver.unobserve(observedContainer);
  }

  observedContainer = container;

  containerResizeObserver.observe(container);
}

/* =========================================
   PUBLIC FUNCTIONS
========================================= */

export function updateContainerItems() {
  container = getContainer();

  if (!container) return;

  updateBed();
  updateBox();
  updateScratcher();
  updateBowl();
  updateToy();

  enableGrabBehindCat();
  observeContainerSize();

  const hasAnimatedItems =
    (Number(state.generators?.bowl) || 0) >= 1 ||
    (Number(state.generators?.toy) || 0) >= 1;

  if (hasAnimatedItems && animationFrameId === null) {
    previousTime = 0;
    animationFrameId = requestAnimationFrame(animate);
  }

  // Recalculate after the browser has completed layout.
  requestAnimationFrame(() => {
    updateItemPositions();
  });
}

export function initContainerItems() {
  updateContainerItems();

  if (!resizeListenerAdded) {
    window.addEventListener("resize", updateItemPositions);
    resizeListenerAdded = true;
  }
}
