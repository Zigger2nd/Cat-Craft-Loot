import { t } from "../../i18n/i18n.js";
import { assetUrl } from "../../config/paths.js";
import { SKILL_TREE } from "../../config/skilltree.js";
import { hasSkill, canBuySkill, buySkill } from "../../core/skillTree.js";
import { state } from "../../core/state.js";
import { save } from "../../storage/save.js";
import { onViewShow } from "../router.js";
import {
  getPrestigeGain,
  getNextPrestigeAt,
  rewind,
  getTreatsToNextPrestige,
} from "../../core/prestige.js";
import { formatNumber } from "../../utils/format.js";
import { getPrestigeMultiplier } from "../../core/economy.js";
import { createSound } from "../../core/audio.js";

// Played when a skill is learned with the Buy button
const playSkillSound = createSound("/sounds/skill.mp3", 0.5);
// played after the player confirms a Rewind
const playRewindSound = createSound("/sounds/rewind.mp3", 0.5);

const CELL_X = 140; // horizontal step between columns (node + 20px gap)
const CELL_Y = 132; // vertical step between rows (node + 12px gap)
const NODE = 120; // node size, same as .skill-tree-card in the CSS
const half = NODE / 2; // centre of a node, the lines start there

const nodes = Object.values(SKILL_TREE);
const minCol = Math.min(...nodes.map((n) => n.pos.col));
const maxCol = Math.max(...nodes.map((n) => n.pos.col));
const tiers = Math.max(...nodes.map((n) => n.pos.row));

// pixel position of a column / row; the leftmost column of the config is 0px
const x = (col) => (col - minCol) * CELL_X;
const y = (row) => (row - 1) * CELL_Y;

// Right panel
const buyBtn = document.getElementById("skillBuyBtn");
const detailStatus = document.getElementById("skillDetailStatus");
const detailImg = document.getElementById("skillDetailImg");
const detailName = document.getElementById("skillDetailName");
const detailDesc = document.getElementById("skillDetailDesc");
const detailCost = document.getElementById("skillDetailCost");
const learned = document.getElementById("skillLearned");
const detail = document.getElementById("skillDetail");

const rewindBtn = document.getElementById("rewindBtn");
const prestigeGain = document.getElementById("prestigeGain");

// Which skill is shown on the right; clicking a node changes it
let selectedId = "happyCat";

export function initSkillTree(onChange) {
  const tree = document.getElementById("skillTree");
  if (!tree) {
    console.error("Skill tree element not found!");
    return;
  }

  tree.replaceChildren();

  tree.style.width = `${x(maxCol) + NODE}px`;
  tree.style.height = `${y(tiers) + NODE}px`;

  document.getElementById("skillSummary").textContent =
    t("{n} skills · {tiers} tiers", { n: nodes.length, tiers });

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "skill-tree-lines");

  for (const [id, node] of Object.entries(SKILL_TREE)) {
    if (!node.parent) continue;
    const a = SKILL_TREE[node.parent].pos;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.dataset.id = id; // which skill the line leads to: its colour depends on it
    line.setAttribute("x1", x(a.col) + half);
    line.setAttribute("y1", y(a.row) + half);
    line.setAttribute("x2", x(node.pos.col) + half);
    line.setAttribute("y2", y(node.pos.row) + half);
    svg.appendChild(line);
  }

  tree.prepend(svg);

  for (const [id, node] of Object.entries(SKILL_TREE)) {
    const card = document.createElement("button");
    card.type = "button";
    card.dataset.id = id;
    card.classList.add("skill-tree-card");
    card.style.left = `${x(node.pos.col)}px`;
    card.style.top = `${y(node.pos.row)}px`;
    card.title = `${t(node.name)}: ${t(node.desc)}`;
    card.setAttribute("aria-label", `${t(node.name)}. ${t(node.desc)}`);

    if (node.img) {
      const image = document.createElement("img");
      image.src = assetUrl(node.img);
      image.alt = "";
      image.classList.add("skill-tree-img");
      card.appendChild(image);
    }
    const name = document.createElement("span");
    name.classList.add("skill-node-name");
    name.textContent = t(node.name);

    const cost = document.createElement("span");
    cost.classList.add("skill-node-cost");
    cost.textContent = Object.values(node.cost)[0];

    card.append(name, cost);

    if (node.wip) {
      const wip = document.createElement("span");
      wip.classList.add("skill-node-wip");
      wip.textContent = "WIP";
      card.appendChild(wip);
    }

    card.addEventListener("click", () => {
      selectedId = id;
      renderSkillTree();
      // tablets/phones: the details panel is under the tree, bring the Buy button into view
      if (PANEL_UNDER_TREE.matches) {
        detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });

    tree.appendChild(card);
  }

  rewindBtn.addEventListener("click", () => {
    const gain = getPrestigeGain();
    if (!confirm(t("Reset treats, click level and generators for {n} PP?", { n: gain })))
      return;
    rewind();
    playRewindSound();
    onChange();
  });

  buyBtn.addEventListener("click", () => {
    if (!buySkill(selectedId)) return;
    playSkillSound();
    save();
    onChange();
    renderSkillTree();
  });
  onViewShow("skilltree", renderSkillTree);
  onViewShow("skilltree", fitTree);
  window.addEventListener("resize", fitTree);
  renderSkillTree();
  fitTree(); // when the game opens right on #skilltree
}

// same breakpoints as skill-tree.css
const PANEL_UNDER_TREE = window.matchMedia("(max-width: 1200px)");
const PHONE = window.matchMedia("(max-width: 600px)");

// Phones: the tree (~680px) is much wider than the screen, so it is zoomed out
// to fit the box exactly (node names are hidden there, see skill-tree.css).
// Wider screens: normal size, the tree scrolls sideways if it has to.
// Runs when the page is shown: while it is hidden it can't be measured.
function fitTree() {
  const tree = document.getElementById("skillTree");
  const scroller = document.querySelector(".skill-tree-scroll");
  if (!tree || !scroller || scroller.clientWidth === 0) return;

  const fullWidth = x(maxCol) + NODE;
  tree.style.zoom = PHONE.matches
    ? String(Math.min(1, scroller.clientWidth / fullWidth))
    : "";

  // if it still scrolls sideways, start from the middle (the root skill)
  scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
}

export function renderSkillTree() {
  for (const card of document.querySelectorAll(".skill-tree-card")) {
    const id = card.dataset.id;
    const owned = hasSkill(id);
    const available = canBuySkill(id);

    card.classList.toggle("owned", owned);
    card.classList.toggle("available", available);
    card.classList.toggle("locked", !owned && !available);
    card.classList.toggle("selected", id === selectedId);
  }
  for (const line of document.querySelectorAll(".skill-tree-lines line")) {
    line.classList.toggle("owned", hasSkill(line.dataset.id));
    line.classList.toggle("available", canBuySkill(line.dataset.id));
  }
  renderSkillDetail();
}

function renderSkillDetail() {
  const skill = SKILL_TREE[selectedId];

  detailImg.src = assetUrl(skill.img);
  detailName.textContent = t(skill.name);
  detailDesc.textContent = t(skill.desc);
  detailCost.textContent = `${Object.values(skill.cost)[0]} PP`;

  if (hasSkill(selectedId)) {
    detail.dataset.state = "owned";
    detailStatus.textContent = t("Learned");
    buyBtn.textContent = t("Learned");
    buyBtn.disabled = true;
  } else if (canBuySkill(selectedId)) {
    detail.dataset.state = "available";
    detailStatus.textContent = t("Available to learn");
    buyBtn.textContent = t("Buy");
    buyBtn.disabled = false;
  } else if (skill.parent && !hasSkill(skill.parent)) {
    detail.dataset.state = "locked";
    detailStatus.textContent = t("Locked");
    buyBtn.textContent = t("Learn {name} first", {
      name: t(SKILL_TREE[skill.parent].name),
    });
    buyBtn.disabled = true;
  } else {
    detail.dataset.state = "locked";
    detailStatus.textContent = t("Locked");
    buyBtn.textContent = t("Not enough PP");
    buyBtn.disabled = true;
  }

  document.getElementById("prestigeNext").textContent = formatNumber(
    getTreatsToNextPrestige(),
  );

  document.getElementById("prestigeBonus").textContent = formatNumber(
    Math.round((getPrestigeMultiplier() - 1) * 100),
  );

  const gain = getPrestigeGain();
  prestigeGain.textContent = gain;
  rewindBtn.disabled = gain === 0;
  rewindBtn.title =
    gain === 0
      ? t("Next PP at {n} total treats", { n: formatNumber(getNextPrestigeAt()) })
      : "";

  learned.textContent = t("{n} / {total} skills learned", {
    n: state.skillTree.length,
    total: Object.keys(SKILL_TREE).length,
  });
}
