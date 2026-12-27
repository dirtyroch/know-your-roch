'use strict';

/**
 * The game's display name. Change it here and nowhere else —
 * the server, manifest, and pages all read this constant.
 */
const GAME_NAME = 'Know Your Roch';

const GAME_TAGLINE = 'Guess what your friends would say. Prove you know your people.';

const THEME_COLOR = '#ff7a3c';
const BACKGROUND_COLOR = '#fff4e8';

const CATEGORIES = [
  { id: 'favorites', label: 'Favorites', blurb: 'The hills they will cheerfully die on.' },
  { id: 'food', label: 'Food', blurb: 'Snacks, breakfasts, and strongly held condiments.' },
  { id: 'childhood', label: 'Childhood', blurb: 'Recess, lost teeth, and stories that get retold.' },
  { id: 'rather', label: 'Would They Rather', blurb: 'Two doors. One very confident answer.' },
  { id: 'habits', label: 'Habits & Quirks', blurb: 'The little things they do without noticing.' },
  { id: 'faith', label: 'Faith & Family', blurb: 'Traditions, kindness, and who feels like home.' },
  { id: 'embarrassing', label: 'Embarrassing', blurb: 'Silly slips only. Still family-friendly.' },
  { id: 'dreams', label: 'Dreams & Future', blurb: 'Someday plans, big and pocket-sized.' },
  { id: 'who', label: "Who's Most Likely", blurb: 'Point at someone in this very room.' },
];

const LIMITS = {
  minPlayers: 2,
  maxPlayers: 10,
  roundsMin: 1,
  roundsMax: 5,
  defaultRounds: 2,
  maxNickname: 16,
  maxPrompt: 110,
  maxOption: 32,
  maxText: 60,
  maxCustomEach: 3,
  codeLength: 4,
};

const POINTS = {
  correct: 100,
  streakStep: 50,
  streakCap: 200,
  doubleDownLoss: 50, // lost from your score on a wrong Double Down (never below 0)
  hotSeatPerFool: 50, // hot seat earns this per guesser who missed
  hotSeatCap: 200,
  funnyVote: 25, // per thumbs-up a guess receives
  speedBonus: 25, // fast correct guess within first 40% of timer
  speedWindowRatio: 0.4,
};

/** Seconds, before pace and TIME_SCALE. */
const TIMING = {
  answer: 30,
  judge: 32,
  revealBase: 5.2,
  revealEach: 0.55,
  revealMax: 16,
  voteExtra: 5, // extra reveal time so the room can vote for the funniest guess
};


// Picture-book character avatars (ids). Old emoji avatars from saved profiles are mapped to a character.
const AVATAR_IDS = ['rex', 'rooster', 'bear', 'fox', 'frog', 'cat', 'puppy', 'owl', 'penguin', 'pig', 'sheep', 'ghost'];
const LEGACY_AVATARS = {
  '\u{1F996}': 'rex', '\u{1F995}': 'rex', '\u{1F409}': 'rex', '\u{1F432}': 'rex', '\u{1F30B}': 'rex',
  '\u{1F414}': 'rooster', '\u{1F413}': 'rooster', '\u{1F423}': 'rooster', '\u{1F983}': 'rooster',
  '\u{1F43B}': 'bear', '\u{1F43C}': 'bear', '\u{1F428}': 'bear',
  '\u{1F98A}': 'fox', '\u{1F405}': 'fox', '\u{1F981}': 'fox',
  '\u{1F438}': 'frog', '\u{1F40A}': 'frog', '\u{1F422}': 'frog', '\u{1F98E}': 'frog', '\u{1F335}': 'frog',
  '\u{1F431}': 'cat', '\u{1F408}': 'cat',
  '\u{1F436}': 'puppy', '\u{1F415}': 'puppy', '\u{1F920}': 'puppy',
  '\u{1F989}': 'owl',
  '\u{1F427}': 'penguin', '\u{1F433}': 'penguin', '\u{1F40B}': 'penguin', '\u{1F419}': 'penguin',
  '\u{1F437}': 'pig', '\u{1F416}': 'pig', '\u{1F355}': 'pig',
  '\u{1F411}': 'sheep', '\u{1F410}': 'sheep', '\u{1F42E}': 'sheep', '\u{1F434}': 'sheep', '\u{1F984}': 'sheep', '\u{1F369}': 'sheep',
  '\u{1F47B}': 'ghost', '\u{1F47D}': 'ghost', '\u{1F916}': 'ghost',
};
function normalizeAvatar(e, fallback = AVATAR_IDS[0]) {
  if (typeof e !== 'string') return fallback;
  if (AVATAR_IDS.includes(e)) return e;
  const bare = e.replace(/\uFE0F|\uFE0E/g, '');
  return LEGACY_AVATARS[e] || LEGACY_AVATARS[bare] || fallback;
}

const PACES = {
  chill: 1.45,
  normal: 1,
  hasty: 0.7,
};

const AVATARS = AVATAR_IDS; // 12 picture-book characters (see public/avatars.js)
const COLORS = ['#e23d1b', '#e09f00', '#0f8f86', '#d4537e', '#6c5ce7', '#e07a3d', '#1a7fa8', '#c2410c', '#5c8f12', '#b4234a'];

const CODE_CHARS = 'BCDFGHJKLMNPQRSTVWXZ';

module.exports = {
  GAME_NAME,
  GAME_TAGLINE,
  THEME_COLOR,
  BACKGROUND_COLOR,
  CATEGORIES,
  LIMITS,
  POINTS,
  TIMING,
  PACES,
  AVATARS,
  normalizeAvatar,
  COLORS,
  CODE_CHARS,
};
