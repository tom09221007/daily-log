// 「日」画面の上の、育つ絵。今月の記録が増えるほど育つ。

import { monthOf } from './date.js';
import { monthRecordCount, plantStage, plantMessage } from './rules.js';

const $ = (id) => document.getElementById(id);

// 前に表示した回数。増えたときだけ、ぴょこんと動かすために覚えておく
let lastCount = null;

export function renderPlant(data, { today }) {
  const count = monthRecordCount(data, monthOf(today));
  const plant = $('plant');
  plant.dataset.stage = plantStage(count).stage;
  $('plant-text').textContent = plantMessage(count);

  if (lastCount !== null && count > lastCount) {
    // 続けて記録しても毎回動くように、いったん外してから付け直す
    plant.classList.remove('pop');
    void plant.offsetWidth; // ここで画面を作り直させると、動きが最初から始まる
    plant.classList.add('pop');
  }
  lastCount = count;
}
