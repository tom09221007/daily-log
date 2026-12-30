// 記録の印（色の下地に白い小さな絵）。「月」と「週」の画面で使う。

import { sortBySlot } from './rules.js';
import { ITEM_COLORS, ITEM_ICONS, MAX_CUSTOM_ITEMS } from './config.js';

// 印の並び順は、そのままマスの中の位置になる（左上、右上、左下、右下）。
// d は小さな絵の線の形。「日」画面の見出しの絵とそろえている
const MARKS = [
  { kind: 'reading', name: '読書', d: 'M3 6q5-3 9 1 4-4 9-1v13q-5-2-9 1-4-3-9-1z M12 7v13' },
  { kind: 'workout', name: '運動', d: 'M3 8l6-1q1 6 7 6 5 0 5 4v2H3z M3 16h18' },
  { kind: 'todo', name: 'TODO', d: 'M4 13l5 5L20 6' },
  { kind: 'learning', name: '学び', d: 'M4 20l1-5L16 4l4 4L9 19z M14 6l4 4' },
];

// SVG は普通の要素と作り方が違い、「SVG の部品」だと指定して作る
const SVG_NS = 'http://www.w3.org/2000/svg';

export function markElement(mark) {
  const box = document.createElement('span');
  box.className = `mark ${mark.className ?? mark.kind}`;
  if (mark.color) box.style.background = mark.color;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', mark.d);
  svg.append(path);
  box.append(svg);
  return box;
}

// マスに並べる順の一覧。追加した項目がなければ4つ、あれば3段目の2つを足す。
// 空いている場所は null にして、位置がずれないようにする
export function markSlots(customItems, hidden = new Set()) {
  const slots = MARKS.map((mark) => (hidden.has(mark.kind) ? null : mark));
  if (customItems.length === 0) return slots;

  const items = sortBySlot(customItems);
  for (let slot = 1; slot <= MAX_CUSTOM_ITEMS; slot++) {
    const item = items.find((other) => other.slot === slot);
    slots.push(item ? {
      kind: item.id,
      className: 'custom',
      name: item.name,
      d: ITEM_ICONS[item.icon].d,
      color: ITEM_COLORS[item.color].value,
    } : null);
  }
  return slots;
}
