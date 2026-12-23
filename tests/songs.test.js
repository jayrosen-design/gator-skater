import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { SONGS } from '../js/audio.js';
import { RUNS } from '../js/runs.js';

const MUSIC = new URL('../music/', import.meta.url);

test('every song on a playlist is in the music folder, and the other way round', () => {
  const listed = new Set(Object.values(SONGS).flat());
  listed.forEach((song) => assert.ok(existsSync(new URL(`${song}.mp3`, MUSIC)), song));
  readdirSync(MUSIC).forEach((file) => assert.ok(listed.has(file.replace('.mp3', '')), file));
});

test('every level has a main song and a different one for the next try', () => {
  RUNS.forEach(({ map }) => assert.ok(new Set(SONGS[map]).size > 1, map));
});
