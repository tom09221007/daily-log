// 「月」画面の表示と操作。カレンダーに記録の印だけを出す。

import { monthDays, monthOf, addMonths, formatMonth, formatDate, weekendOf } from './date.js';
import { marksByDate, countByKind, hiddenRecordKinds } from './rules.js';
import { markElement, markSlots } from './marks.js';

const $ = (id) => document.getElementById(id);

// フィルターで隠している印。開き直すと全部表示に戻るので、保存しない
const hiddenKinds = new Set();

function dayCell(date, kinds, slots, today, onSelect) {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = date === today ? 'day today' : 'day';
  const weekend = weekendOf(date);
  if (weekend) cell.classList.add(`tint-${weekend}`);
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
function legendItem(mark, count, onChange) {
  const shown = !hiddenKinds.has(mark.kind);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button filter';
  button.setAttribute('aria-pressed', String(shown));
  button.append(markElement(mark), `${mark.name} ${count}件`);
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

  const slots = markSlots(data.customItems, hiddenRecordKinds(data));
  const marks = marksByDate(data);
  const { blanks, dates } = monthDays(month);

  // 凡例には、この月の合計の件数も出す（印を隠していても数える）
  const counts = countByKind(data, dates);
  const legend = slots.filter(Boolean).map((mark) => legendItem(mark, counts[mark.kind], app.refresh));
  $('legend').replaceChildren(...legend);

  const empty = Array.from({ length: blanks }, () => document.createElement('span'));
  const cells = dates.map((date) => dayCell(date, marks.get(date) ?? [], slots, today, app.openDay));
  $('calendar').replaceChildren(...empty, ...cells);
}
