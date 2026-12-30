// 「月」画面の表示と操作。カレンダーに4種類の印だけを出す。

import { monthDays, monthOf, addMonths, formatMonth, formatDate } from './date.js';
import { marksByDate } from './rules.js';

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
  box.className = `mark ${mark.kind}`;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', mark.d);
  svg.append(path);
  box.append(svg);
  return box;
}

function dayCell(date, kinds, today, onSelect) {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = date === today ? 'day today' : 'day';
  // 未来の日には記録できないので、押せないようにする
  cell.disabled = date > today;
  cell.addEventListener('click', () => onSelect(date));

  const number = document.createElement('span');
  number.className = 'day-number';
  number.textContent = Number(date.slice(8));

  const grid = document.createElement('span');
  grid.className = 'marks';
  for (const mark of MARKS) {
    // 印がない場所にも空の箱を置いて、位置がずれないようにする
    grid.append(kinds.includes(mark.kind) ? markElement(mark) : document.createElement('span'));
  }

  // 画面読み上げ用に、日付と印の名前を言葉にする
  const names = MARKS.filter((mark) => kinds.includes(mark.kind)).map((mark) => mark.name);
  cell.setAttribute('aria-label', [formatDate(date), date === today ? '今日' : '', ...names].filter(Boolean).join('、'));

  cell.append(number, grid);
  return cell;
}

let app; // app.js から受け取る道具

export function initMonthView(tools) {
  app = tools;
  $('prev-month').addEventListener('click', () => app.showMonth(addMonths(app.month(), -1)));
  $('next-month').addEventListener('click', () => app.showMonth(addMonths(app.month(), 1)));

  // 凡例は、マスの印と同じ部品で作る
  const items = MARKS.map((mark) => {
    const item = document.createElement('li');
    item.append(markElement(mark), mark.name);
    return item;
  });
  $('legend').replaceChildren(...items);
}

export function renderMonthView(data, { month, today }) {
  $('month-title').textContent = formatMonth(month);
  $('next-month').disabled = month >= monthOf(today);

  const marks = marksByDate(data);
  const { blanks, dates } = monthDays(month);
  const empty = Array.from({ length: blanks }, () => document.createElement('span'));
  const cells = dates.map((date) => dayCell(date, marks.get(date) ?? [], today, app.openDay));
  $('calendar').replaceChildren(...empty, ...cells);
}
