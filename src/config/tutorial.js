/*
  TUTORIAL STEPS
  target  CSS selector to highlight (null = centered card, no highlight)
  view    page to open before the step (router name), optional
*/
export const TUTORIAL_STEPS = [
  {
    target: null,
    title: "Welcome to Cat Craft & Loot!",
    text: "Pet your cat, earn treats, open loot boxes and collect every cat in this cozy little world. Let me show you around!",
  },
  {
    view: "home",
    target: ".scene",
    title: "Your cat",
    text: "Click the cat to earn treats. Every click counts, and sometimes it lands a critical hit!",
  },
  {
    target: ".resource--treats",
    title: "Treats",
    text: "Your main currency. Spend treats on stronger clicks and on generators.",
  },
  {
    target: ".stats-card",
    title: "Click power",
    text: "How many treats a single click gives. Upgrade it to earn faster.",
  },
  {
    target: ".home-generators",
    title: "Generators",
    text: "Toys, bowls and beds earn treats for you every second, even while you're away.",
  },
  {
    target: ".engine-card",
    title: "Energy & Rage",
    text: "Energy opens loot boxes and refills over time. Click fast to fill the rage bar: rage makes clicks 10× stronger for a short time!",
  },
  {
    target: '[data-nav="box"]',
    title: "Loot boxes",
    text: "Spend energy to open boxes and win new cat skins. Every skin has its own bonus!",
  },
  {
    target: ".resource--dust",
    title: "Dust",
    text: "Duplicate skins turn into dust. Use it in the shop and to buy hints.",
  },
  {
    target: '[data-nav="shop"]',
    title: "Shop",
    text: "New backgrounds and skins for your cat's bed, bowl and toy.",
  },
  {
    target: '[data-nav="skilltree"]',
    title: "Skill tree & Rewind",
    text: "Earn lots of treats, then Rewind: you start over but get Prestige Points (PP) for powerful permanent skills.",
  },
  {
    target: '[data-nav="achievements"]',
    title: "Achievements & Daily rewards",
    text: "Complete goals for rewards, and come back every day: the gifts get bigger all month long.",
  },
  {
    target: '[data-nav="secrets"]',
    title: "Secrets",
    text: "Some cats can't be won in boxes. Look closely, there are hidden things everywhere…",
  },
  {
    target: null,
    title: "That's it!",
    text: "Have fun, and you can replay this guide any time from the Instructions page.",
  },
];
