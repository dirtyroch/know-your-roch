'use strict';

// Room chat for Know Your Roch. Links, emails and phone numbers are masked.
// No word blocking: every word passes through unchanged (same approach as Roch Island).

const MAX_LEN = 140;
const HISTORY = 50;
const RATE = { max: 5, windowMs: 8000, gapMs: 400 };

function clean(s) {
  let t = String(s ?? '');
  t = t.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff<>]/g, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(t).slice(0, MAX_LEN).join('');
}

function mask(text) {
  return clean(text)
    .replace(/(https?:\/\/|www\.)\S+/gi, '***')
    .replace(/\S+@\S+\.\S+/g, '***')
    .replace(/\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|net|org|io|gg|app|co|me|tv|xyz|dev)\b(\/\S*)?/gi, '***')
    .replace(/(?:\+?\d[\d\s().-]{6,}\d)/g, '***');
}

function makeLimiter() {
  const seen = new Map();
  return {
    allow(id, now = Date.now()) {
      const arr = (seen.get(id) || []).filter((t) => now - t < RATE.windowMs);
      if (arr.length && now - arr[arr.length - 1] < RATE.gapMs) { seen.set(id, arr); return false; }
      if (arr.length >= RATE.max) { seen.set(id, arr); return false; }
      arr.push(now);
      seen.set(id, arr);
      return true;
    },
  };
}

function makeMessage(player, text, now = Date.now()) {
  const t = mask(text);
  if (!t || !/[^*\s]/.test(t)) return null;
  return { id: player.id, nickname: player.nickname, emoji: player.emoji, color: player.color, text: t, t: now };
}

function remember(room, msg) {
  room.chat = room.chat || [];
  room.chat.push(msg);
  if (room.chat.length > HISTORY) room.chat.splice(0, room.chat.length - HISTORY);
}

module.exports = { MAX_LEN, HISTORY, clean, mask, makeLimiter, makeMessage, remember };
