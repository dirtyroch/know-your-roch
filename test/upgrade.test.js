'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const roomApi = require('../lib/room');
const botsApi = require('../lib/bots');
const REACTIONS = require('../public/reactions');

test('host can add bots up to cap and bots never become host', () => {
  const room = roomApi.createRoom('BOTS');
  const h = roomApi.addPlayer(room, { nickname: 'Mike', playerId: 'player-mike01' }).player;
  const g = roomApi.addPlayer(room, { nickname: 'Guest', playerId: 'player-guest1' }).player;

  // Non-host cannot add bot
  const denied = roomApi.addBot(room, g.id);
  assert.ok(denied.error);

  // Host can add bot
  const added = roomApi.addBot(room, h.id);
  assert.ok(added.ok);
  assert.equal(added.bot.isBot, true);
  assert.equal(added.bot.connected, true);

  // Host disconnect transfers host to Guest, never to bot
  roomApi.disconnectPlayer(room, h.id);
  assert.equal(room.hostId, g.id);
});

test('bot helpers produce valid answers, judgments, and funniest votes', () => {
  const room = roomApi.createRoom('BHEL');
  roomApi.addPlayer(room, { nickname: 'Mike', playerId: 'player-mike02' });
  const bot = roomApi.addBot(room, 'player-mike02').bot;

  const choiceAns = botsApi.pickBotAnswer({ type: 'choice', options: ['A', 'B', 'C'] }, room, bot.id);
  assert.ok(Number.isInteger(choiceAns) && choiceAns >= 0 && choiceAns < 3);

  const numAns = botsApi.pickBotAnswer({ type: 'number', min: 1, max: 10 }, room, bot.id);
  assert.ok(Number.isInteger(numAns) && numAns >= 1 && numAns <= 10);

  const textAns = botsApi.pickBotAnswer({ type: 'text', category: 'food' }, room, bot.id);
  assert.equal(typeof textAns, 'string');
  assert.ok(textAns.length > 0);

  const judged = botsApi.pickBotJudgment('Extra cheese pizza', [
    { id: 'p1', value: 'cheese pizza' },
    { id: 'p2', value: 'broccoli soup' },
  ]);
  assert.deepEqual(judged, ['p1']);

  const vote = botsApi.pickBotFunnyVote([
    { id: bot.id, value: 'x' },
    { id: 'p1', value: 'y' },
  ], bot.id);
  assert.equal(vote, 'p1');
});

test('speed bonus awards +25 for fast right guesses and feeds Quick Draw & On Fire awards', () => {
  const room = roomApi.createRoom('FAST');
  const a = roomApi.addPlayer(room, { nickname: 'Ada', playerId: 'player-ada001' }).player.id;
  const b = roomApi.addPlayer(room, { nickname: 'Bo', playerId: 'player-bo0002' }).player.id;
  const q1 = { id: 'q1', type: 'either', category: 'rather', prompt: '{{name}} picks?', options: ['A', 'B'] };
  const q2 = { id: 'q2', type: 'either', category: 'rather', prompt: '{{name}} picks 2?', options: ['A', 'B'] };
  roomApi.startGame(room, { rounds: [{ hotSeatId: a, question: q1 }, { hotSeatId: a, question: q2 }] });

  // Simulate active 30s timer where Bo answers in 3s (fast!)
  const now = Date.now();
  room.duration = 30000;
  room.deadline = now + 27000;
  roomApi.submitAnswer(room, a, 0, { now });
  const r1 = roomApi.submitAnswer(room, b, 0, { now });
  assert.equal(r1.fast, true);
  roomApi.closeAnswer(room);

  // Round 1: 100 base + 25 speed = 125
  assert.equal(room.game.scores[b], 125);
  assert.equal(room.game.reveal.guesses[0].speed, 25);

  roomApi.advance(room);
  // Round 2 (Final Lap 2x): Bo answers fast again -> (100 + 50 streak + 25 speed) * 2 = 350
  room.duration = 30000;
  room.deadline = now + 26000;
  roomApi.submitAnswer(room, a, 1, { now });
  roomApi.submitAnswer(room, b, 1, { now });
  roomApi.closeAnswer(room);
  assert.equal(room.game.scores[b], 125 + 350);

  roomApi.advance(room);
  assert.equal(room.phase, 'final');
  const quickDraw = room.game.awards.special.find((x) => x.key === 'fast');
  const onFire = room.game.awards.special.find((x) => x.key === 'bestStreak');
  assert.equal(quickDraw.winners[0].id, b);
  assert.equal(quickDraw.count, 2);
  assert.equal(onFire.winners[0].id, b);
  assert.equal(onFire.count, 2);
});

test('no popping or plop sounds exist in reactions or audio directory', () => {
  assert.equal(REACTIONS.some((r) => /plop|pop/i.test(r.id) || /plop|pop/i.test(r.file || '')), false);
  const soundsDir = path.join(__dirname, '..', 'public', 'sounds');
  const files = fs.readdirSync(soundsDir);
  assert.equal(files.some((f) => /plop|pop/i.test(f)), false);
  const soundJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'sound.js'), 'utf8');
  assert.equal(/createOscillator/i.test(soundJs), false);
});

test('index.html has branded title and OG/Twitter metadata', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.match(html, /<title>Know Your Roch — How Well Do You Know Your Friends\?<\/title>/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /property="og:image" content="\/og-card\.png"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
});
