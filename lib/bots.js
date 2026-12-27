'use strict';

const BOT_ROSTER = [
  { name: 'Barnaby', emoji: 'fox', color: '#e07a3d' },
  { name: 'Cluck Norris', emoji: 'rooster', color: '#e23d1b' },
  { name: 'Penny', emoji: 'bear', color: '#0f8f86' },
  { name: 'Ziggy', emoji: 'rex', color: '#6c5ce7' },
  { name: 'Mochi', emoji: 'cat', color: '#d4537e' },
  { name: 'Pippin', emoji: 'frog', color: '#5c8f12' },
  { name: 'Taco', emoji: 'puppy', color: '#e09f00' },
  { name: 'Sunny', emoji: 'fox', color: '#1a7fa8' },
  { name: 'Waffle', emoji: 'sheep', color: '#c2410c' },
  { name: 'Biscuit', emoji: 'frog', color: '#b4234a' },
];

const TEXT_POOLS = {
  food: ['Extra cheese pizza', 'Tacos with hot sauce', 'Crispy bacon', 'Iced coffee', 'Warm chocolate chip cookies', 'Ranch on everything', 'Pancakes for dinner'],
  favorites: ['Cozy movie night', 'Road trip with snacks', 'Golden hour at the beach', 'Late-night board games', 'A solid nap', 'Live music'],
  childhood: ['Building blanket forts', 'Riding bikes till dark', 'Saturday morning cartoons', 'Treehouse club', 'Collecting cool rocks', 'Chasing the ice cream truck'],
  habits: ['Checking the fridge twice', 'Humming while cooking', 'Leaving 47 tabs open', 'Overpacking for a weekend', 'Talking to dogs in public', 'Hitting snooze three times'],
  faith: ['Sunday dinner together', 'Always holding the door', 'Checking in on family', 'Gratitude before meals', 'Showing up early to help', 'Handwritten thank-you notes'],
  embarrassing: ['Waving back at a stranger', 'Tripping on flat ground', 'Calling a teacher Mom', 'Walking into a glass door', 'Forgetting a name mid-sentence', 'Singing the wrong lyrics loudly'],
  dreams: ['A cabin in the mountains', 'Flying first class to Japan', 'Opening a neighborhood bakery', 'A backyard pizza oven', 'Writing a bestseller', 'Learning to surf'],
  default: ['Definitely the fun option', 'Classic move, no regrets', '100% yes every time', 'Keep it simple and cozy', 'Go big or go home', 'Always bring extra snacks'],
};

function pickFrom(arr, rng = Math.random) {
  if (!arr || !arr.length) return null;
  return arr[Math.floor(rng() * arr.length)];
}

function pickBotAnswer(question, room, botId, rng = Math.random) {
  if (!question) return null;
  if (question.type === 'choice' || question.type === 'either') {
    const len = (question.options || []).length;
    return len > 0 ? Math.floor(rng() * len) : 0;
  }
  if (question.type === 'who') {
    const opts = question.options || [];
    if (!opts.length) return null;
    const others = opts.filter((o) => o.id !== botId);
    const pool = others.length && rng() < 0.78 ? others : opts;
    return pickFrom(pool, rng).id;
  }
  if (question.type === 'number') {
    const min = Number(question.min ?? 0);
    const max = Number(question.max ?? 10);
    const span = max - min;
    // Cluster naturally toward the middle 70% using average of two uniform draws
    const u = (rng() + rng()) / 2;
    return Math.round(min + u * span);
  }
  if (question.type === 'text') {
    const pool = TEXT_POOLS[question.category] || TEXT_POOLS.default;
    return pickFrom(pool, rng);
  }
  return null;
}

function pickBotDouble(rng = Math.random) {
  return rng() < 0.22;
}

function normWords(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9s]/g, ' ')
    .split(/s+/)
    .filter((w) => w.length >= 3);
}

function pickBotJudgment(truth, guesses) {
  const t = String(truth || '').toLowerCase().trim();
  const tWords = new Set(normWords(t));
  const accepted = [];
  for (const g of guesses || []) {
    if (!g || g.value == null) continue;
    const s = String(g.value).toLowerCase().trim();
    if (!s) continue;
    if (s === t || (s.length >= 3 && t.includes(s)) || (t.length >= 3 && s.includes(t))) {
      accepted.push(g.id);
      continue;
    }
    const gWords = normWords(s);
    if (gWords.some((w) => w.length >= 4 && tWords.has(w))) {
      accepted.push(g.id);
    }
  }
  return accepted;
}

function pickBotFunnyVote(guesses, botId, rng = Math.random) {
  const eligible = (guesses || []).filter((g) => g && g.value != null && g.id !== botId);
  if (!eligible.length) return null;
  return pickFrom(eligible, rng).id;
}

module.exports = {
  BOT_ROSTER,
  pickBotAnswer,
  pickBotDouble,
  pickBotJudgment,
  pickBotFunnyVote,
};
