'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  createRoom, addPlayer, addCustom, startGame, submitAnswer, setDouble, voteFunny, setLook,
  closeAnswer, submitJudgment, advance, viewFor,
} = require('../lib/room');
const chat = require('../lib/chat');

const choice = (id) => ({ id, category: 'favorites', type: 'choice', prompt: '{{name}} picks…', options: ['Red', 'Blue', 'Gold'] });

function game(n = 3, count = 6, twists) {
  const room = createRoom('ROOM');
  const ids = [];
  for (let i = 0; i < n; i++) {
    const id = 'player-' + i + '-abcdef';
    addPlayer(room, { playerId: id, nickname: 'P' + i });
    ids.push(id);
  }
  const rounds = Array.from({ length: count }, (_, i) => choice('q' + i));
  const res = startGame(room, { rounds: rounds.map((question, i) => ({ hotSeatId: ids[i % n], question })), twists: twists || [] });
  assert.equal(res.error, undefined, res.error);
  return { room, ids };
}

test('no word filter: nicknames, custom questions and free-text answers keep every word', () => {
  const room = createRoom('ROOM');
  const a = addPlayer(room, { playerId: 'player-a-aaaaaa', nickname: 'shit happens' }).player;
  assert.equal(a.nickname, 'shit happens');
  const c = addCustom(room, a.id, { type: 'text', prompt: 'What the hell would {{name}} say, damn it' });
  assert.equal(c.error, undefined);
  assert.match(c.custom.prompt, /hell/);
  assert.match(c.custom.prompt, /damn it/);
  const b = addPlayer(room, { playerId: 'player-b-bbbbbb', nickname: 'Bo' }).player;
  startGame(room, { rounds: [{ hotSeatId: a.id, question: { id: 't', type: 'text', prompt: 'x', category: 'food' } }], twists: [] });
  assert.equal(submitAnswer(room, b.id, 'damn good shit').value, 'damn good shit');
  const src = ['lib/logic.js', 'lib/room.js', 'lib/chat.js', 'server.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
  assert.doesNotMatch(src, /beep|'beep'/);
  assert.doesNotMatch(src, /const BAD/);
});

test('XSS: angle brackets are stripped server-side and the client escapes HTML', () => {
  const room = createRoom('ROOM');
  const a = addPlayer(room, { playerId: 'player-a-aaaaaa', nickname: '<b>Ada</b>' }).player;
  assert.doesNotMatch(a.nickname, /[<>]/);
  assert.doesNotMatch(chat.mask('<img src=x onerror=alert(1)>'), /[<>]/);
  const app = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
  assert.match(app, /function esc\(s\)/);
  assert.match(app, /esc\(m\.text\)/);
});

test('chat masks links, emails and phone numbers but blocks no words', () => {
  assert.equal(chat.mask('visit https://example.com/x now'), 'visit *** now');
  assert.equal(chat.mask('go to www.foo.org'), 'go to ***');
  assert.equal(chat.mask('see roch.com'), 'see ***');
  assert.equal(chat.mask('mail me at mike@example.com'), 'mail me at ***');
  assert.equal(chat.mask('call 512-555-0134 ok'), 'call *** ok');
  assert.equal(chat.mask('damn this shit is funny'), 'damn this shit is funny');
  assert.equal(chat.mask('   '), '');
});

test('avatar picker accepts listed looks in the lobby only', () => {
  const room = createRoom('ROOM');
  const a = addPlayer(room, { playerId: 'player-a-aaaaaa', nickname: 'Ada' }).player;
  assert.equal(setLook(room, a.id, { emoji: 'fox', color: a.color }).ok, true);
  assert.equal(a.emoji, 'fox');
  // an old saved emoji buddy from an older client maps onto a picture-book character
  assert.equal(setLook(room, a.id, { emoji: '🦖' }).ok, true);
  assert.equal(a.emoji, 'rex');
  setLook(room, a.id, { emoji: '<x>' });
  assert.equal(a.emoji, 'rex');
});

test('Double Down doubles a right guess and costs half the base on a wrong one, never below 0', () => {
  const { room, ids } = game(3, 6, []);
  const [hot, b, c] = ids;
  submitAnswer(room, hot, 0);
  submitAnswer(room, b, 0, true);
  submitAnswer(room, c, 1, true);
  closeAnswer(room);
  assert.equal(room.game.scores[b], 200);
  assert.equal(room.game.scores[c], 0); // would be -50, floored at 0
  const rev = room.game.reveal.guesses;
  assert.equal(rev.find((g) => g.id === b).doubled, true);
  advance(room);
  // give c points first so the loss is visible
  room.game.scores[c] = 300;
  const hot2 = room.game.rounds[1].hotSeatId;
  for (const id of ids) submitAnswer(room, id, id === c ? 2 : 0);
  setDouble(room, c, true);
  closeAnswer(room);
  if (hot2 !== c) assert.equal(room.game.scores[c], 250);
});

test('hot seat scores +50 per fooled guesser, capped at 200', () => {
  const { room, ids } = game(4, 8, []);
  const hot = ids[0];
  submitAnswer(room, hot, 0);
  submitAnswer(room, ids[1], 0);
  submitAnswer(room, ids[2], 1);
  submitAnswer(room, ids[3], 2);
  closeAnswer(room);
  assert.equal(room.game.scores[hot], 100);
  assert.equal(room.game.reveal.hot.fooled, 2);
});

test('funniest vote: one per player, no self-vote, +25 each, counted for the award', () => {
  const { room, ids } = game(3, 6, []);
  const [hot, b, c] = ids;
  submitAnswer(room, hot, 0);
  submitAnswer(room, b, 1);
  submitAnswer(room, c, 1);
  closeAnswer(room);
  assert.equal(voteFunny(room, b, b).error !== undefined, true);
  assert.equal(voteFunny(room, hot, b).ok, true);
  assert.equal(voteFunny(room, c, b).ok, true);
  voteFunny(room, c, b); // changing/repeating stays one vote
  const before = room.game.scores[b];
  const v = viewFor(room, { id: c });
  assert.equal(v.round.reveal.guesses.find((g) => g.id === b).votes, 2);
  advance(room);
  assert.equal(room.game.scores[b], before + 50);
  assert.equal(room.game.stats.funny[b], 2);
});

test('twist rounds and final lap are assigned and score 2x', () => {
  const { room } = game(3, 6, ['double', 'majority', 'challenge', null, null, null]);
  const r = room.game.rounds;
  assert.equal(r[0].twist, 'double');
  assert.equal(r[1].twist, 'majority');
  assert.equal(r[2].twist, 'challenge');
  assert.equal(r[2].question.type, 'who');
  assert.deepEqual(r.map((x) => x.finalLap), [false, false, false, true, true, true]);

  // random assignment never twists round 1 or the final lap
  for (let k = 0; k < 30; k++) {
    const room2 = createRoom('RRRR');
    ['a', 'b', 'c'].forEach((n, i) => addPlayer(room2, { playerId: 'player-' + i + '-zzzzzz', nickname: n }));
    startGame(room2);
    assert.equal(room2.game.rounds[0].twist, null);
    room2.game.rounds.forEach((x) => { if (x.finalLap) assert.equal(x.twist, null); });
  }
});

test('Double Points twist doubles the round', () => {
  const { room, ids } = game(3, 6, ['double']);
  submitAnswer(room, ids[0], 0);
  submitAnswer(room, ids[1], 0);
  submitAnswer(room, ids[2], 1);
  closeAnswer(room);
  assert.equal(room.game.scores[ids[1]], 200);
  assert.equal(room.game.scores[ids[0]], 100); // hot seat 50 x2
});

test('Majority Rules and Family Challenge: everyone answers, majority scores', () => {
  const { room, ids } = game(3, 6, [null, 'majority', 'challenge']);
  for (const id of ids) submitAnswer(room, id, 0);
  closeAnswer(room);
  advance(room);
  assert.equal(room.phase, 'answer');
  const before = ids.map((id) => room.game.scores[id]);
  submitAnswer(room, ids[0], 1);
  submitAnswer(room, ids[1], 1);
  submitAnswer(room, ids[2], 2);
  assert.equal(closeAnswer(room), 'reveal');
  assert.equal(room.game.reveal.group, true);
  assert.equal(room.game.reveal.truthLabel, 'Blue');
  assert.equal(room.game.scores[ids[0]] - before[0], 100);
  assert.equal(room.game.scores[ids[1]] - before[1], 150); // +50 streak
  assert.equal(room.game.scores[ids[2]] - before[2], 0);
  advance(room);
  const ch = room.game.rounds[2].question;
  submitAnswer(room, ids[0], ids[2]);
  submitAnswer(room, ids[1], ids[2]);
  submitAnswer(room, ids[2], ids[0]);
  closeAnswer(room);
  assert.equal(room.game.reveal.truthLabel, 'P2');
  assert.equal(room.game.scores[ids[0]], 250);
});

test('final lap doubles points', () => {
  const { room, ids } = game(3, 6, []);
  for (let i = 0; i < 3; i++) {
    const hot = room.game.rounds[i].hotSeatId;
    for (const id of ids) submitAnswer(room, id, 0);
    closeAnswer(room);
    advance(room);
  }
  assert.equal(room.game.index, 3);
  const hot = room.game.rounds[3].hotSeatId;
  const guesser = ids.find((id) => id !== hot);
  for (const id of ids) submitAnswer(room, id, 0);
  const before = room.game.scores[guesser];
  closeAnswer(room);
  assert.equal(room.game.reveal.multiplier, 2);
  assert.ok(room.game.scores[guesser] - before >= 200);
  assert.equal((room.game.scores[guesser] - before) % 2, 0);
  assert.equal(viewFor(room, { id: guesser }).round.finalLap, true);
});

test('end awards include Funniest, Mind Reader, Most Fooled, Boldest Bettor', () => {
  const { room, ids } = game(3, 3, []);
  for (let i = 0; i < 3; i++) {
    for (const id of ids) submitAnswer(room, id, 0);
    closeAnswer(room);
    advance(room);
  }
  assert.equal(room.phase, 'final');
  const titles = viewFor(room, { id: ids[0] }).final.special.map((a) => a.title);
  for (const t of ['Funniest', 'Mind Reader', 'Most Fooled', 'Boldest Bettor']) assert.ok(titles.includes(t), t);
  assert.ok(viewFor(room, { id: ids[0] }).final.awards.length === 3);
});

test('default answer timer is 30 seconds and every game sound is a real recording', () => {
  const { TIMING } = require('../lib/config');
  assert.equal(TIMING.answer, 30);
  const snd = fs.readFileSync(path.join(__dirname, '..', 'public', 'sound.js'), 'utf8');
  assert.doesNotMatch(snd, /createOscillator/);
  const reacts = fs.readFileSync(path.join(__dirname, '..', 'public', 'reactions.js'), 'utf8');
  assert.ok(require('../public/reactions').every((r) => (r.file || r.sound) && !r.play));
  for (const f of ['lock', 'drumroll', 'reveal', 'podium', 'sparkle', 'round', 'vote', 'music']) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'audio', f + '.mp3')), f);
  }
});
