import { test } from 'node:test';
import assert from 'node:assert/strict';
import { petArt, petIcon } from '../js/pet-art.js';
import { PET_CHOICES, GROWTH_STEPS } from '../js/config.js';

test('選べる絵は10個で、どれにも全部の段階の形がある', () => {
  assert.deepEqual(Object.keys(PET_CHOICES), ['cat', 'dog', 'horse', 'flower', 'rabbit', 'turtle', 'owl', 'panda', 'penguin', 'hedgehog']);
  for (const petId of Object.keys(PET_CHOICES)) {
    assert.ok(petIcon(petId).length > 0, petId);
    GROWTH_STEPS.forEach((_, stage) => {
      for (const moving of [true, false]) {
        assert.doesNotMatch(petArt(petId, stage, moving), /undefined|NaN/, `${petId} ${stage}`);
      }
    });
  }
});
