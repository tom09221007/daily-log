import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectPet } from '../js/rules.js';
import { createBackupText, parseBackupText } from '../js/backup.js';

const first = () => 0; // いつも先頭を選ぶ
const month = '2027-01';

test('1か月に8回そろうと、まだ持っていない1匹が届く', () => {
  assert.equal(collectPet([], { source: 'reading', month, count: 7 }, first), null);
  assert.deepEqual(collectPet([], { source: 'reading', month, count: 8 }, first), { petId: 'rabbit', month, source: 'reading' });
  const have = [{ petId: 'rabbit', month: '2026-12', source: 'reading' }];
  assert.equal(collectPet(have, { source: 'reading', month, count: 9 }, first).petId, 'turtle');
});

test('同じ項目の同じ月には1匹だけ。全部集めたら届かない', () => {
  const have = [{ petId: 'rabbit', month, source: 'reading' }];
  assert.equal(collectPet(have, { source: 'reading', month, count: 9 }, first), null);
  assert.equal(collectPet(have, { source: 'workout', month, count: 8 }, first).petId, 'turtle');
  const all = ['rabbit', 'turtle', 'owl', 'panda', 'penguin', 'hedgehog'].map((petId) => ({ petId, month: '2026-01', source: 'x' }));
  assert.equal(collectPet(all, { source: 'reading', month, count: 8 }, first), null);
});

// 猫・犬・馬・花は最初から選べるので、図鑑には出ない
test('最初から選べる絵は、届いた数に入れない', () => {
  const old = [{ petId: 'cat', month, source: 'reading' }];
  assert.equal(collectPet(old, { source: 'reading', month, count: 8 }, first).petId, 'rabbit');
});

const file = (collected) => {
  const data = { todos: [], readings: [], workouts: [], learnings: [], customItems: [], customRecords: [], links: [] };
  return createBackupText({ ...data, settings: [{ id: 'main', lastBackupDate: null, collected }] });
};

test('図鑑もバックアップから戻せる。形がおかしければ断る', () => {
  const collected = [{ petId: 'owl', month, source: 'reading' }];
  assert.deepEqual(parseBackupText(file(collected)).settings[0].collected, collected);
  for (const bad of [[{ petId: 'lion', month, source: 'reading' }], [...collected, ...collected], [{ petId: 'owl', month: '1月', source: 'reading' }], 'owl']) {
    assert.throws(() => parseBackupText(file(bad)), /こわれています/);
  }
});
