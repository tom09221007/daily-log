import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// 一覧に書き忘れると、電波がないときに画面が出なくなる
test('js フォルダのファイルは、すべて sw.js の一覧にある', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const missing = readdirSync(new URL('../js/', import.meta.url))
    .filter((name) => !sw.includes(`'./js/${name}'`));
  assert.deepEqual(missing, []);
});
