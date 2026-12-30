// はんこを押したときのお祝い（紙吹雪と、節目の大きなはんこ）。
// 見た目の動きは style.css に書いてある。

import { CONFETTI_PER_PRESS, CONFETTI_MILESTONE, CONFETTI_GOLD, PET_CHOICES } from './config.js';
import { petIcon } from './pet-art.js';

// 「動きを減らす」にしている人には、紙吹雪を出さない
const reducesMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function rainConfetti(count = CONFETTI_PER_PRESS) {
  if (reducesMotion()) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  box.setAttribute('aria-hidden', 'true'); // 飾りなので、読み上げない
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('i');
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.animationDelay = `${Math.random() * 0.5}s`; // そろって落ちないようにずらす
    box.append(piece);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 2800); // 落ち終わったら片付ける
}

// 図鑑に届いたお知らせ。節目のはんこと重なったときは、はんこの下に出る
export function showArrival(petId) {
  const name = PET_CHOICES[petId].name;
  const overlay = document.createElement('button');
  overlay.type = 'button';
  overlay.className = 'arrival';
  overlay.setAttribute('aria-label', `図鑑に${name}が仲間入り。押すと閉じます`);
  // ここに入れるのは、pet-art.js と config.js に書いた決まった文字だけ
  overlay.innerHTML = `<span><b>図鑑に仲間入り！</b><svg class="pet" viewBox="-28 -20 156 128">${petIcon(petId)}</svg><b>${name}</b><small>画面を押すと閉じます</small></span>`;
  overlay.addEventListener('click', () => overlay.remove());
  document.body.append(overlay);
  overlay.focus();
}

// 画面いっぱいの大きなはんこ。どこを押しても閉じるように、全体をボタンにする
export function showMilestone(name, { count, gold }) {
  const overlay = document.createElement('button');
  overlay.type = 'button';
  overlay.className = gold ? 'milestone gold' : 'milestone';
  overlay.setAttribute('aria-label', `${name}${count}回達成。押すと閉じます`);

  const seal = document.createElement('span');
  const title = document.createElement('span');
  title.textContent = name;
  const number = document.createElement('b');
  number.textContent = `${count}回`;
  const done = document.createElement('span');
  done.textContent = '達成';
  seal.append(title, number, done);
  overlay.append(seal);

  overlay.addEventListener('click', () => overlay.remove());
  document.body.append(overlay);
  overlay.focus();
  rainConfetti(gold ? CONFETTI_GOLD : CONFETTI_MILESTONE);
}
