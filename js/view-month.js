// 「月」画面の表示と操作。カレンダーに記録の印だけを出す。

import { monthDays, monthOf, addMonths, formatMonth, formatDate } from './date.js';
import { marksByDate, sortBySlot } from './rules.js';
import { ITEM_COLORS, ITEM_ICONS, MAX_CUSTOM_ITEMS } from './config.js';

const $ = (id) => document.getElementById(id);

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

function markElement(mark) {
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
function markSlots(customItems) {
  if (customItems.length === 0) return MARKS;

  const slots = [...MARKS];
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

// フィルターで隠している印。開き直すと全部表示に戻るので、保存しない
const hiddenKinds = new Set();

function dayCell(date, kinds, slots, today, onSelect) {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = date === today ? 'day today' : 'day';
  // 未来の日には記録できないので、押せないようにする
  cell.disabled = date > today;
  cell.addEventListener('click', () => onSelect(date));

  const number = document.createElement('span');
  number.className = 'day-number';
  number.textContent = Number(date.slice(8));

  const isShown = (mark) => mark && kinds.includes(mark.kind) && !hiddenKinds.has(mark.kind);
  const grid = document.createElement('span');
  grid.className = 'marks';
  for (const mark of slots) {
    // 印がない場所にも空の箱を置いて、位置がずれないようにする
    grid.append(isShown(mark) ? markElement(mark) : document.createElement('span'));
  }

  // 画面読み上げ用に、日付と印の名前を言葉にする
  const names = slots.filter(isShown).map((mark) => mark.name);
  cell.setAttribute('aria-label', [formatDate(date), date === today ? '今日' : '', ...names].filter(Boolean).join('、'));

  cell.append(number, grid);
  return cell;
}

// 凡例は、押すとその印の表示・非表示が切り替わるボタンにする
function legendItem(mark, onChange) {
  const shown = !hiddenKinds.has(mark.kind);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button filter';
  button.setAttribute('aria-pressed', String(shown));
  button.append(markElement(mark), mark.name);
  button.addEventListener('click', () => {
    if (shown) {
      hiddenKinds.add(mark.kind);
    } else {
      hiddenKinds.delete(mark.kind);
    }
    onChange();
  });

  const item = document.createElement('li');
  item.append(button);
  return item;
}

let app; // app.js から受け取る道具

export function initMonthView(tools) {
  app = tools;
  $('prev-month').addEventListener('click', () => app.showMonth(addMonths(app.month(), -1)));
  $('next-month').addEventListener('click', () => app.showMonth(addMonths(app.month(), 1)));
}

export function renderMonthView(data, { month, today }) {
  $('month-title').textContent = formatMonth(month);
  $('next-month').disabled = month >= monthOf(today);

  const slots = markSlots(data.customItems);
  const legend = slots.filter(Boolean).map((mark) => legendItem(mark, app.refresh));
  $('legend').replaceChildren(...legend);

  const marks = marksByDate(data);
  const { blanks, dates } = monthDays(month);
  const empty = Array.from({ length: blanks }, () => document.createElement('span'));
  const cells = dates.map((date) => dayCell(date, marks.get(date) ?? [], slots, today, app.openDay));
  $('calendar').replaceChildren(...empty, ...cells);
}
