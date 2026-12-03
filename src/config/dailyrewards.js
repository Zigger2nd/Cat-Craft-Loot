/*
  DAILY REWARDS — one entry per day of a 30-day cycle.
  Key = field in state, value = amount. After day 30 the cycle starts again.
  Every 7th day is a bigger "end of the week" gift, day 30 is the jackpot.
  Keep at most 2 rewards per day, otherwise the icons don't fit the card.
*/
export const DAILY_REWARDS = [
  // ---------- week 1 ----------
  { treats: 100 },
  { energy: 5 },
  { dust: 20 },
  { treats: 10000 },
  { energy: 10 },
  { dust: 30 },
  { prestige: 1, dust: 50 }, // day 7

  // ---------- week 2 ----------
  { treats: 1000000 },
  { energy: 10 },
  { dust: 30 },
  { treats: 5000000 },
  { energy: 15 },
  { dust: 40 },
  { prestige: 3, dust: 100 }, // day 14

  // ---------- week 3 ----------
  { treats: 100000000 },
  { energy: 10 },
  { dust: 50 },
  { treats: 500000000 },
  { energy: 20 },
  { dust: 60 },
  { prestige: 5, dust: 150 }, // day 21

  // ---------- week 4 ----------
  { treats: 5000000000 },
  { energy: 20 },
  { dust: 70 },
  { treats: 10000000000 },
  { energy: 20 },
  { dust: 100 },
  { prestige: 7, dust: 200 }, // day 28

  // ---------- finale ----------
  { energy: 40, dust: 150 },
  { dust: 500, prestige: 10 }, // day 30
];

// 1-based days that get the "big gift" look on the Daily page
export const MILESTONE_DAYS = [7, 14, 21, 28, 30];

export const REWARD_ICONS = {
  treats: "/skins/treats.png",
  dust: "/skins/dust.png",
  energy: "/skins/energy.png",
  prestige: "/skillTree/PP.png",
};
