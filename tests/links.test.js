import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLinkInput, linksFor } from '../js/rules.js';
import { createBackupText, parseBackupText } from '../js/backup.js';

const emptyData = (links) => ({
  todos: [], readings: [], workouts: [], learnings: [], settings: [], customItems: [], customRecords: [], links,
});
const link = (id, target = 'reading', order = 1) => ({ id, target, name: '図書館', url: 'https://example.com/', order });

test('リンクは名前と、http か https のURLが必要', () => {
  assert.equal(checkLinkInput({ name: '図書館', url: 'https://example.com/a' }), '');
  assert.equal(checkLinkInput({ name: '社内', url: 'http://example.com' }), '');
  assert.match(checkLinkInput({ name: '', url: 'https://example.com' }), /名前/);
  assert.match(checkLinkInput({ name: 'あ'.repeat(16), url: 'https://example.com' }), /名前/);
  for (const url of ['', 'example.com', 'javascript:alert(1)', 'data:text/html,x', 'file:///c:/a']) {
    assert.match(checkLinkInput({ name: 'x', url }), /URL/, url);
  }
});

test('項目ごとのリンクを、登録した順に取り出す', () => {
  const data = emptyData([link('b', 'reading', 2), link('c', 'workout', 1), link('a', 'reading', 1)]);
  assert.deepEqual(linksFor(data, 'reading').map((item) => item.id), ['a', 'b']);
});

test('リンクは、バックアップから元に戻せる', () => {
  const data = emptyData([link('a')]);
  assert.deepEqual(parseBackupText(createBackupText(data)).links, data.links);
});

test('版2のファイルは、リンクなしとして読み込める', () => {
  const file = JSON.parse(createBackupText(emptyData([])));
  file.schemaVersion = 2;
  delete file.data.links;
  assert.deepEqual(parseBackupText(JSON.stringify(file)).links, []);
});

test('こわれたリンクが入ったファイルは読み込まない', () => {
  const six = [1, 2, 3, 4, 5, 6].map((n) => link(`l${n}`));
  const bad = [
    [{ ...link('a'), url: 'javascript:alert(1)' }],
    [{ ...link('a'), target: 'nothing' }],
    [{ ...link('a'), name: '' }],
    six,
  ];
  for (const links of bad) {
    assert.throws(() => parseBackupText(createBackupText(emptyData(links))), /こわれています/);
  }
});
