import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBackupText, parseBackupText } from '../js/backup.js';

function sampleData() {
  return {
    todos: [{ id: 't1', text: '牛乳', createdDate: '2026-12-30', completedDate: null }],
    readings: [{ id: 'r1', date: '2026-12-30', title: '本', comment: 'よい' }],
    workouts: [{ id: 'w1', date: '2026-12-29', bodyPart: '脚', minutes: 30 }],
    learnings: [{ id: 'l1', date: '2026-12-28', text: '<b>学び</b>' }],
    settings: [{ id: 'main', lastBackupDate: '2026-12-30' }],
    customItems: [
      { id: 'c1', slot: 1, name: '英語', color: 'purple', icon: 'star', greenDays: 3, yellowDays: 6 },
    ],
    customRecords: [{ id: 'x1', itemId: 'c1', date: '2026-12-30', text: '単語' }],
    links: [{ id: 'k1', target: 'c1', name: '辞書', url: 'https://example.com/', order: 1 }],
  };
}

// 正しいファイルを一部だけ壊して、読み込みが断られることを確かめる
function broken(change) {
  const file = JSON.parse(createBackupText(sampleData()));
  change(file);
  return JSON.stringify(file);
}

test('書き出した内容をそのまま元に戻せる', () => {
  assert.deepEqual(parseBackupText(createBackupText(sampleData())), sampleData());
});

test('版番号が入っている', () => {
  assert.equal(JSON.parse(createBackupText(sampleData())).schemaVersion, 3);
});

test('JSONでないファイルは断る', () => {
  assert.throws(() => parseBackupText('こわれたファイル'), /読み取れません/);
});

test('このアプリのものでないJSONは断る', () => {
  assert.throws(() => parseBackupText('{"a":1}'), /バックアップファイルではありません/);
  assert.throws(() => parseBackupText('null'), /バックアップファイルではありません/);
});

test('版番号が違えば断る', () => {
  assert.throws(() => parseBackupText(broken((f) => { f.schemaVersion = 99; })), /版番号/);
});

test('中身が欠けたり形が違ったりすれば断る', () => {
  const changes = [
    (f) => { delete f.data.todos; },
    (f) => { f.data.readings = 'x'; },
    (f) => { f.data.learnings = [null]; },
    (f) => { delete f.data.todos[0].id; },
    (f) => { f.data.todos[0].completedDate = 'きのう'; },
    (f) => { f.data.workouts[0].date = '2026-13-01'; },
    (f) => { f.data.workouts[0].minutes = '30'; },
    (f) => { f.data.learnings[0].text = 5; },
  ];
  for (const change of changes) {
    assert.throws(() => parseBackupText(broken(change)), /こわれています/);
  }
});

test('idの重複や、同じ日の読書が2件あるファイルは断る', () => {
  const sameId = broken((f) => { f.data.todos.push({ ...f.data.todos[0] }); });
  const sameDay = broken((f) => { f.data.readings.push({ ...f.data.readings[0], id: 'r2' }); });
  assert.throws(() => parseBackupText(sameId), /こわれています/);
  assert.throws(() => parseBackupText(sameDay), /こわれています/);
});

test('前の版（1）のバックアップも読み込める', () => {
  const old = broken((f) => {
    f.schemaVersion = 1;
    delete f.data.customItems;
    delete f.data.customRecords;
  });
  const data = parseBackupText(old);
  assert.deepEqual(data.todos, sampleData().todos);
  assert.deepEqual(data.customItems, []);
  assert.deepEqual(data.customRecords, []);
});

test('追加した項目の形がおかしいファイルは断る', () => {
  const changes = [
    (f) => { delete f.data.customItems; },
    (f) => { f.data.customItems[0].slot = 3; },
    (f) => { f.data.customItems[0].color = 'red;}'; },
    (f) => { f.data.customItems[0].icon = 'toString'; },
    (f) => { f.data.customItems[0].name = ''; },
    (f) => { f.data.customItems[0].yellowDays = 1; },
    (f) => { f.data.customItems.push({ ...f.data.customItems[0], id: 'c2' }); },
    (f) => { f.data.customRecords[0].itemId = 'ない'; },
    (f) => { f.data.customRecords.push({ ...f.data.customRecords[0], id: 'x2' }); },
  ];
  for (const change of changes) {
    assert.throws(() => parseBackupText(broken(change)), /こわれています/);
  }
});

test('読書と運動を隠す設定も、書き出して戻せる', () => {
  const data = {
    todos: [], readings: [], workouts: [], learnings: [], customItems: [], customRecords: [], links: [],
    settings: [{ id: 'main', lastBackupDate: null, hideReading: true, hideWorkout: false }],
  };
  assert.deepEqual(parseBackupText(createBackupText(data)).settings, data.settings);
});

test('隠す設定が文字などになっているファイルは読み込まない', () => {
  const data = {
    todos: [], readings: [], workouts: [], learnings: [], customItems: [], customRecords: [], links: [],
    settings: [{ id: 'main', lastBackupDate: null, hideReading: 'yes' }],
  };
  assert.throws(() => parseBackupText(createBackupText(data)));
});
