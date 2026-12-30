// 「週」画面の表示と操作。
// 「くわしく」（1日を1枚にする）と「一覧」（印を横に並べる）を切り替えられる。

import { weekDays, addDays, formatDate, formatShortDate, weekendOf } from './date.js';
import { marksByDate, dayLines, countByKind, hiddenRecordKinds } from './rules.js';
import { markElement, markSlots } from './marks.js';

const $ = (id) => document.getElementById(id);

// 選んでいる見せ方。'cards' か 'table'。開き直すと「くわしく」に戻るので、保存しない
let weekStyle = 'cards';

function span(className, text = '') {
  const element = document.createElement('span');
  element.className = className;
  element.textContent = text;
  return element;
}

// 1行分の箱。div は見た目の指定（style.css）が読めなくても改行される
function block(className, text = '') {
  const element = document.createElement('div');
  element.className = className;
  element.textContent = text;
  return element;
}

// 日付を押すと「日」へ移るボタン。未来の日は押せない
function dayButton(className, date, today, onSelect) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = date === today ? `${className} today` : className;
  const weekend = weekendOf(date);
  if (weekend) button.classList.add(`tint-${weekend}`);
  button.disabled = date > today;
  button.addEventListener('click', () => onSelect(date));
  return button;
}

function heading(date, today) {
  return date === today ? `${formatDate(date)} 今日` : formatDate(date);
}

// 1日分の1枚。印（表の見せ方では空）と、内容を出す
function dayCard(date, marks, lines, today, onSelect) {
  const card = dayButton('week-card', date, today, onSelect);

  const icons = span('week-marks');
  for (const mark of marks) {
    const icon = markElement(mark);
    // 色と絵だけに頼らず、読み上げでは名前が分かるようにする
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', mark.name);
    icons.append(icon);
  }
  const head = block('week-head');
  head.append(span(weekendOf(date), heading(date, today)), icons);
  card.append(head, ...lines.map((line) => block('week-line', `${line.label}：${line.text}`)));
  return card;
}

// 「一覧」の1列。印の上下の位置を、月のカレンダーのように固定する
function dayColumn(date, slots, kinds, today, onSelect) {
  const column = dayButton('day week-column', date, today, onSelect);
  column.append(span('day-number', formatShortDate(date)));

  const names = [];
  for (const mark of slots) {
    if (mark && kinds.includes(mark.kind)) {
      column.append(markElement(mark));
      names.push(mark.name);
    } else {
      // 印がない場所にも空の箱を置いて、位置がずれないようにする
      column.append(span('mark'));
    }
  }
  column.setAttribute('aria-label', [heading(date, today), ...names].join('、'));
  return column;
}

let app; // app.js から受け取る道具

export function initWeekView(tools) {
  app = tools;
  $('prev-week').addEventListener('click', () => app.showWeek(addDays(app.week(), -7)));
  $('next-week').addEventListener('click', () => app.showWeek(addDays(app.week(), 7)));
  for (const button of document.querySelectorAll('[data-week-style]')) {
    button.addEventListener('click', () => {
      weekStyle = button.dataset.weekStyle;
      app.refresh();
    });
  }
}

export function renderWeekView(data, { week, today }) {
  const dates = weekDays(week);
  $('week-title').textContent = `${formatShortDate(dates[0])}〜${formatShortDate(dates[6])}`;
  // 次の週がまるごと未来になるときは、進めない
  $('next-week').disabled = dates[6] >= today;

  for (const button of document.querySelectorAll('[data-week-style]')) {
    button.setAttribute('aria-pressed', String(button.dataset.weekStyle === weekStyle));
  }
  const isTable = weekStyle === 'table';
  $('week-table').hidden = !isTable;

  const slots = markSlots(data.customItems, hiddenRecordKinds(data));
  const marks = marksByDate(data);
  const kindsOf = (date) => marks.get(date) ?? [];

  // この週の合計の件数。どちらの見せ方でも上に出し、印の凡例も兼ねる
  const counts = countByKind(data, dates);
  const totals = slots.filter(Boolean).map((mark) => {
    const item = document.createElement('li');
    item.append(markElement(mark), `${mark.name} ${counts[mark.kind]}件`);
    return item;
  });
  $('week-count').replaceChildren(...totals);

  const columns = dates.map((date) => dayColumn(date, slots, kindsOf(date), today, app.openDay));
  $('week-columns').replaceChildren(...columns);

  const cards = [];
  for (const date of dates) {
    const lines = dayLines(data, date);
    // 表の下の一覧は、内容がある日だけにする（印は表で分かるため）
    if (isTable && lines.length === 0) continue;

    const dayMarks = isTable ? [] : slots.filter((mark) => mark && kindsOf(date).includes(mark.kind));
    const card = dayCard(date, dayMarks, lines, today, app.openDay);
    if (!isTable && date <= today && dayMarks.length === 0) {
      card.append(block('week-line empty', '記録がありません'));
    }
    cards.push(card);
  }
  $('week-list').replaceChildren(...cards);
  $('week-empty').hidden = cards.length > 0;
}
