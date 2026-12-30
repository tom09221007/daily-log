// はんこを押したときのお祝い（紙吹雪と、節目の大きなはんこ）。
// 見た目の動きは style.css に書いてある。

import { CONFETTI_PER_PRESS, CONFETTI_MILESTONE, CONFETTI_GOLD } from './config.js';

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
