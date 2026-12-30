import { test } from 'node:test';
import assert from 'node:assert/strict';
import { swipeDirection, blocksSwipe } from '../js/swipe.js';

test('左へ大きくなぞると「次」、右なら「前」', () => {
  assert.equal(swipeDirection(-100, 5), 'next');
  assert.equal(swipeDirection(100, -5), 'prev');
  assert.equal(swipeDirection(-100, 0), 'next');
});

test('短いなぞりや、縦のスクロールでは移らない', () => {
  assert.equal(swipeDirection(-59, 0), null);
  assert.equal(swipeDirection(0, 200), null);
  // 斜めは、横の動きが縦の2倍より大きいときだけ
  assert.equal(swipeDirection(-100, 60), null);
  assert.equal(swipeDirection(-100, 49), 'next');
});

test('入力欄は、カーソルがあるときと、追加の欄に書きかけがあるときだけ移らない', () => {
  const field = (value, inAddForm) => ({ value, closest: () => (inAddForm ? {} : null) });
  const empty = field('', true);
  assert.equal(blocksSwipe(null, null), false);
  assert.equal(blocksSwipe(empty, null), false);
  assert.equal(blocksSwipe(empty, empty), true);
  assert.equal(blocksSwipe(field('書きかけ', true), null), true);
  assert.equal(blocksSwipe(field('保存済みの詳細', false), null), false);
});
