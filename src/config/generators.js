export const GENERATORS = {
  toy: {
    name: "Toy",
    image: "/skins/balls/frame1.png",
    baseCost: 150,
    growth: 1.15,
    cps: 0.1,
  },

  bowl: {
    name: "Bowl",
    image: "/skins/containerBowl/frame3.png",
    baseCost: 1500,
    growth: 1.15,
    cps: 1,
  },

  bed: {
    name: "Bed",
    image: "/skins/containerBed/bed.png",
    baseCost: 15000,
    growth: 1.15,
    cps: 100,
  },
  scratcher: {
    name: "Scratcher",
    image: "/skins/scratcher/scratcher32_1_kraft.png",
    baseCost: 150000,
    growth: 1.15,
    cps: 1000,
  },
  box: {
    name: "Box",
    image: "/skins/box/box32_1_kraft.png",
    baseCost: 1500000,
    growth: 1.15,
    cps: 10000,
    unlockSkill: "newGenerator", // hidden until "Cardboard Box" is learned in the skill tree
  },
};
