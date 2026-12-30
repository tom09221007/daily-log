// はんこを押したときのお祝いと、節目の大きなはんこ。
// 紙吹雪の動きは style.css に、そのほかの動きはこのファイルに書いてある。

import { CONFETTI_MILESTONE, CONFETTI_GOLD, PETAL_COUNT, STAR_COUNT, HEART_COUNT, BALLOON_COUNT, PET_CHOICES } from './config.js';
import { petIcon } from './pet-art.js';

// 「動きを減らす」にしている人には、飾りを出さない
const reducesMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function rainConfetti(count) {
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

const random = (min, max) => min + Math.random() * (max - min);

const center = (element) => {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

// 画面全体に重ねる、飾りを置くための透明な箱。下の画面は押せるまま。終わったら箱ごと片付ける
function layer(milliseconds) {
  const box = document.createElement('div');
  box.className = 'effects';
  box.setAttribute('aria-hidden', 'true'); // 飾りなので、読み上げない
  document.body.append(box);
  setTimeout(() => box.remove(), milliseconds);
  return box;
}

// 箱の中に飾りを1つ置いて動かす
function piece(box, text, x, y, style, frames, timing) {
  const node = document.createElement('span');
  node.textContent = text;
  node.style.cssText = `left:${x}px;top:${y}px;${style}`;
  box.append(node);
  // fill: 'both' は、動き始める前と終わった後も、端の形のままにするため
  node.animate(frames, { fill: 'both', ...timing });
}

// 花びらが左右に揺れながら落ちる
function petals() {
  const box = layer(4600);
  for (let i = 0; i < PETAL_COUNT; i++) {
    const sway = random(30, 70);
    const frames = [0, 1, 2, 3, 4].map((step) => ({
      transform: `translate(${step % 2 ? sway : -sway / 2}px, ${(innerHeight / 4) * step}px) rotate(${step * 110}deg) scaleY(${step % 2 ? 0.5 : 1})`,
      opacity: step === 4 ? 0 : 1,
    }));
    piece(box, '', random(0, innerWidth), -20, `width:14px;height:12px;background:${i % 2 ? '#f4a9bd' : '#f8c8d6'};border-radius:100% 0 100% 30%`,
      frames, { duration: random(2800, 3800), delay: random(0, 700) });
  }
}

// はんこの周りに星がはじける
function stars(stamp) {
  const box = layer(1200);
  const { x, y } = center(stamp);
  for (let i = 0; i < STAR_COUNT; i++) {
    const angle = (Math.PI * 2 * i) / STAR_COUNT;
    const far = i % 2 ? 80 : 125;
    const move = (distance) => `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px)`;
    piece(box, '★', x - 10, y - 14, `font-size:${i % 2 ? 16 : 26}px;color:${i % 2 ? '#e8a317' : '#f2c230'}`, [
      { transform: 'scale(0.2)' },
      { transform: `${move(far)} scale(1.3) rotate(180deg)`, opacity: 1, offset: 0.7 },
      { transform: `${move(far * 1.15)} scale(0)`, opacity: 0 },
    ], { duration: 800, delay: 200, easing: 'ease-out' });
  }
}

// うずまきと、まわりの花びらを、1本の赤ペンで描く
function flowerCircle(stamp) {
  let d = 'M100 100';
  for (let t = 0; t <= 6 * Math.PI; t += 0.2) d += ` L${100 + Math.cos(t) * t * 2.6} ${100 + Math.sin(t) * t * 2.6}`;
  const at = (angle, r) => `${100 + Math.cos(angle) * r} ${100 + Math.sin(angle) * r}`;
  d += ` M${at(0, 62)}`;
  for (let i = 0; i < 9; i++) {
    const from = (Math.PI * 2 * i) / 9;
    const to = (Math.PI * 2 * (i + 1)) / 9;
    d += ` Q${at((from + to) / 2, 100)} ${at(to, 62)}`;
  }

  const box = layer(2400);
  const { x, y } = center(stamp);
  // ここに入れるのは、上で計算した数字だけ
  box.innerHTML = `<svg width="200" height="200" viewBox="0 0 200 200" style="position:absolute;left:${x - 100}px;top:${y - 100}px"><path d="${d}" fill="none" stroke="#e0483a" stroke-width="4" stroke-linecap="round" opacity="0.85"/></svg>`;
  const path = box.querySelector('path');
  const length = path.getTotalLength();
  path.style.strokeDasharray = length; // 線の長さと同じ点線にして、ずらすと、描いているように見える
  path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], { duration: 1100, delay: 250, fill: 'both' });
  box.animate([{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 2400, fill: 'both' });
}

// 相棒が跳ねて、ハートが出る
function happyPet(stamp, pet) {
  const jumps = [0, -30, 0, -18, 0].map((y, i) => ({ transform: `translateY(${y}px) scale(${i % 2 ? 1 : 1.08}, ${i % 2 ? 1.05 : 0.93})` }));
  pet.animate(jumps, { duration: 900, delay: 250, easing: 'ease-in-out' });

  const box = layer(2400);
  const { x, y } = center(pet);
  for (let i = 0; i < HEART_COUNT; i++) {
    piece(box, '♥', x + random(-50, 35), y - 30, `font-size:${random(16, 28)}px;color:#e0607a`, [
      { transform: 'scale(0)', opacity: 0 },
      { transform: 'translateY(-25px) scale(1.2)', opacity: 1, offset: 0.3 },
      { transform: `translate(${random(-20, 20)}px, -90px)`, opacity: 0 },
    ], { duration: 1300, delay: 300 + i * 120 });
  }
}

// 下から風船が上がる（節目の大きなはんこで使う）
function balloons() {
  const colors = ['#e0685c', '#5b93d6', '#e8c22e', '#58a878', '#a77bc4'];
  const box = layer(3700);
  for (let i = 0; i < BALLOON_COUNT; i++) {
    piece(box, '', (innerWidth / BALLOON_COUNT) * i + random(0, 16), innerHeight + 10,
      `width:30px;height:38px;border-radius:50%;background:${colors[i % colors.length]};box-shadow:inset -6px -8px 0 rgb(0 0 0 / 0.12)`,
      [
        { transform: 'none' },
        { transform: `translate(${random(-25, 25)}px, ${-innerHeight / 2}px)` },
        { transform: `translate(${random(-25, 25)}px, ${-innerHeight - 70}px)` },
      ],
      { duration: random(2200, 3200), delay: random(0, 400), easing: 'ease-in-out' });
  }
}

// 記録するたびのお祝い。慣れてしまわないように、4つの中からランダムで1つ出す
export function celebratePress(stamp, pet) {
  if (reducesMotion()) return;
  const effects = [petals, () => stars(stamp), () => flowerCircle(stamp), () => happyPet(stamp, pet)];
  effects[Math.floor(Math.random() * effects.length)]();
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
  if (!reducesMotion()) balloons();
}
