import { test } from 'node:test';
import assert from 'node:assert/strict';
import { petOf, petSettingKey } from '../js/rules.js';
import { createBackupText, parseBackupText } from '../js/backup.js';

const emptyData = (settings) => ({
  todos: [], readings: [], workouts: [], learnings: [], settings, customItems: [], customRecords: [], links: [],
});

test('何も選んでいないときは、猫・犬・馬・花', () => {
  const pets = ['reading', 'workout', 'custom1', 'custom2'].map((kind) => petOf(emptyData([]), kind));
  assert.deepEqual(pets, ['cat', 'dog', 'horse', 'flower']);
});

test('選んだ絵を使う。同じ絵を2つの項目で選んでもよい', () => {
  const data = emptyData([{ id: 'main', petReading: 'horse', petWorkout: 'horse' }]);
  assert.equal(petOf(data, 'reading'), 'horse');
  assert.equal(petOf(data, 'workout'), 'horse');
  assert.equal(petOf(data, 'custom2'), 'flower');
  assert.equal(petSettingKey('custom1'), 'petCustom1');
});

test('選んだ絵は、バックアップから元に戻せる', () => {
  const settings = [{ id: 'main', lastBackupDate: null, petReading: 'dog', petCustom2: 'cat' }];
  const restored = parseBackupText(createBackupText(emptyData(settings)));
  assert.deepEqual(restored.settings, settings);
});

test('知らない絵が書かれたファイルは、こわれているとみなす', () => {
  for (const petReading of ['dragon', 'toString', 1]) {
    const text = createBackupText(emptyData([{ id: 'main', lastBackupDate: null, petReading }]));
    assert.throws(() => parseBackupText(text), /こわれています/);
  }
});
