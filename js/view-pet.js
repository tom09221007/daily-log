// 項目の欄の、育つ絵。その項目の今月の記録が増えるほど育つ。

import { monthOf } from './date.js';
import { countInMonth, growthStage, growthMessage } from './rules.js';
import { PET_CHOICES } from './config.js';
import { petArt } from './pet-art.js';

const $ = (id) => document.getElementById(id);

// 欄ごとに、前に表示した回数を覚えておく。増えたときだけ、ぴょこんと動かす
const lastCounts = new Map();

// 「動きを減らす」にしているかどうか
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// kind は欄の名前（'reading' や 'custom1'）。records はその項目の記録
export function renderPet(kind, petId, records, today) {
  const count = countInMonth(records, monthOf(today));
  const stage = growthStage(count);
  const choice = PET_CHOICES[petId];
  const pet = $(`${kind}-pet`);

  // 同じ絵なら作り直さない。作り直すと、動きが毎回最初に戻るため
  const key = `${petId}-${stage}-${reduceMotion.matches}`;
  if (pet.dataset.key !== key) {
    pet.dataset.key = key;
    pet.dataset.stage = stage;
    pet.setAttribute('aria-label', choice.name);
    pet.innerHTML = petArt(petId, stage, !reduceMotion.matches);
  }
  $(`${kind}-growth`).textContent = growthMessage(choice.type, count);

  if (lastCounts.has(kind) && count > lastCounts.get(kind)) {
    // 続けて記録しても毎回動くように、いったん外してから付け直す
    pet.classList.remove('pop');
    pet.getBoundingClientRect(); // ここで画面を作り直させると、動きが最初から始まる
    pet.classList.add('pop');
  }
  lastCounts.set(kind, count);
}
