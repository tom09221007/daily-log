// 項目の欄の、育つ絵。その項目の今月の記録が増えるほど育つ。

import { monthOf } from './date.js';
import { countInMonth, growthStage, growthMessage } from './rules.js';

const $ = (id) => document.getElementById(id);

// 欄ごとに、前に表示した回数を覚えておく。増えたときだけ、ぴょこんと動かす
const lastCounts = new Map();

// kind は欄の名前（'reading' や 'custom1'）。records はその項目の記録
export function renderPet(kind, records, today) {
  const count = countInMonth(records, monthOf(today));
  const pet = $(`${kind}-pet`);
  pet.dataset.stage = growthStage(count);
  $(`${kind}-growth`).textContent = growthMessage(pet.dataset.pet, count);

  if (lastCounts.has(kind) && count > lastCounts.get(kind)) {
    // 続けて記録しても毎回動くように、いったん外してから付け直す
    pet.classList.remove('pop');
    pet.getBoundingClientRect(); // ここで画面を作り直させると、動きが最初から始まる
    pet.classList.add('pop');
  }
  lastCounts.set(kind, count);
}
