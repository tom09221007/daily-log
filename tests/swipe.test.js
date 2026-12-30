import { test } from 'node:test';
import assert from 'node:assert/strict';
import { swipeDirection } from '../js/swipe.js';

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
