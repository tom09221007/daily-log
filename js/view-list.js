// 「学びの一覧」の画面。見るだけで、直すのと消すのはその日の「日」画面で行う。

import { formatDate } from './date.js';
import { collectLearnings, groupByMonth, learningFrom } from './rules.js';

const $ = (id) => document.getElementById(id);

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  // textContent を使うと、入力された <b> なども文字のまま表示される
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderListView(data) {
  const all = collectLearnings(data.learnings, data.readings);
  $('list-count').textContent = all.length ? `全部で ${all.length}件（新しい順）` : 'まだありません';

  const months = groupByMonth(all).map(({ month, items }) => {
    const [year, number] = month.split('-').map(Number);
    const rows = items.map((item) => {
      const row = element('li');
      const info = [formatDate(item.date), learningFrom(data, item)].filter(Boolean).join('・');
      row.append(element('p', 'text', item.text), element('p', 'sub', info));
      return row;
    });
    const list = element('ul', 'list');
    list.append(...rows);
    const section = element('section');
    section.append(element('h3', '', `${year}年${number}月`), list);
    return section;
  });
  $('list-months').replaceChildren(...months);
}
