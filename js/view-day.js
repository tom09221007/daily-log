// 「日」画面の表示と操作。
// 操作 → 保存 → 全部読み直して表示、の順にすることで、
// 画面と保存データが食い違わないようにしている。

import { loadAll, save, remove } from './db.js';
import { addDays, formatDate, monthOf, weekdayOf } from './date.js';
import {
  daysSince, sinceLabel, sinceWord, pickTab, recentDays, sinceLevel, levelByLimits, todosForDay, learningFrom,
  collectLearnings, pastPage, shouldRemindBackup, firstRecordDate, hiddenRecordKinds, petOf, linksFor,
  pickStamp, milestoneFor, mainSettings, countInMonth, collectPet,
} from './rules.js';
import { renderPet } from './view-pet.js';
import { ITEM_COLORS, ITEM_ICONS, MAX_CUSTOM_ITEMS } from './config.js';
import { setIcon } from './icons.js';
import { showUndo } from './undo.js';
import { celebratePress, showMilestone, showArrival } from './celebrate.js';

const $ = (id) => document.getElementById(id);

// どの記録も動きは同じなので、違うところだけを並べておく
const RECORDS = [
  {
    kind: 'reading',
    seal: '読書',
    store: 'readings',
    buttonText: () => '読んだ',
    recordsOf: (data) => data.readings,
    level: (data, days) => sinceLevel('reading', days),
    emptyDetails: () => ({ title: '', comment: '' }),
    fields: { title: 'reading-title', comment: 'reading-comment' },
  },
  {
    kind: 'workout',
    seal: '運動',
    store: 'workouts',
    buttonText: () => '運動した',
    recordsOf: (data) => data.workouts,
    level: (data, days) => sinceLevel('workout', days),
    emptyDetails: () => ({ bodyPart: '', minutes: null }),
    fields: { bodyPart: 'workout-part', minutes: 'workout-minutes' },
  },
];

// 自分で追加した項目は、場所（1か2）ごとに画面の枠を用意してある
const itemAt = (data, slot) => data.customItems.find((item) => item.slot === slot);

for (let slot = 1; slot <= MAX_CUSTOM_ITEMS; slot++) {
  RECORDS.push({
    kind: `custom${slot}`,
    seal: '', // 項目の名前は長いことがあり、はんこに入らないので「済」だけ
    slot,
    store: 'customRecords',
    buttonText: () => 'やった',
    recordsOf: (data) => {
      const item = itemAt(data, slot);
      return item ? data.customRecords.filter((record) => record.itemId === item.id) : [];
    },
    level: (data, days) => {
      const item = itemAt(data, slot);
      return item ? levelByLimits({ green: item.greenDays, yellow: item.yellowDays }, days) : 'none';
    },
    emptyDetails: (data) => ({ itemId: itemAt(data, slot).id, text: '' }),
    fields: { text: `custom${slot}-text` },
  });
}

let app; // app.js から受け取る道具（日付の確認、保存の実行など）
let editingId = null; // いま直している TODO か学びの id
let editingText = '';
let newSource = ''; // これから書く学びの出どころ。'' は「その他」
let selectedTab = 'reading'; // 開いている項目のタブ。日を移っても変えない
let pastIndex = 0; // 「過去の学び」の何ページ目か（0が最初）

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  // textContent を使うと、入力された <b> なども文字のまま表示される
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, onClick, className = 'button') {
  const node = element('button', className, text);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

// ---------- 操作 ----------

// 消して、「元に戻す」を出す。同じ id のまま保存し直すので、元の状態に戻る
function removeWithUndo(store, item) {
  app.run(async () => {
    await remove(store, item.id);
    showUndo(() => app.run(() => save(store, item)));
  });
}

// 1行の入力欄から追加する。
// 先に欄を空にするのは、続けて2回押しても2件にならないようにするため。
function setUpAddForm(formId, inputId, storeName, makeItem) {
  $(formId).addEventListener('submit', (event) => {
    event.preventDefault();
    const input = $(inputId);
    const text = input.value.trim();
    if (!text) return;

    const date = app.selectedDate();
    input.value = '';
    app.run(async () => {
      try {
        await save(storeName, { id: crypto.randomUUID(), ...makeItem(text, date) });
      } catch (error) {
        input.value = text; // 失敗したら、打った文字を戻す
        throw error;
      }
    });
  });
}

function toggleRecord(config) {
  const date = app.selectedDate();
  app.run(async () => {
    const data = await loadAll();
    const record = config.recordsOf(data).find((item) => item.date === date);

    if (!record) {
      await save(config.store, { id: crypto.randomUUID(), date, ...config.emptyDetails(data) });
      // 押した瞬間だけ動かす。画面を描き直すたびに動かないように、ここで印を付ける
      const toggle = $(`${config.kind}-toggle`);
      toggle.classList.add('press');
      // 輪の動き（::after）が先に終わっても外れないように、時間で外す
      setTimeout(() => toggle.classList.remove('press'), 1000);

      // 保存したあとの通算の回数が節目なら、大きなはんこを出す
      const saved = await loadAll();
      const records = config.recordsOf(saved);

      // その月の回数がそろったら、図鑑に1匹届く
      const settings = mainSettings(saved);
      const month = monthOf(date);
      const source = config.slot ? itemAt(data, config.slot).id : config.kind;
      const arrival = collectPet(settings.collected ?? [], { source, month, count: countInMonth(records, month) });
      if (arrival) {
        await save('settings', { ...settings, collected: [...(settings.collected ?? []), arrival] });
        showArrival(arrival.petId);
      }

      const milestone = milestoneFor(records.length);
      if (milestone) {
        const name = config.slot ? itemAt(data, config.slot).name : config.seal;
        showMilestone(name, milestone);
      } else {
        celebratePress($(`${config.kind}-toggle`), $(`${config.kind}-pet`));
      }
      return;
    }

    const hasDetails = Object.keys(config.fields).some(
      (key) => record[key] !== '' && record[key] !== null,
    );
    if (hasDetails && !confirm('入力した詳細も消えます。取り消しますか？')) return;
    await remove(config.store, record.id);
  });
}

function saveDetail(config, key, input) {
  const date = app.selectedDate();
  let value = input.value;
  if (key === 'minutes') {
    const number = Number(value);
    value = value === '' || !Number.isFinite(number) || number < 0 ? null : number;
  }

  app.run(async () => {
    const data = await loadAll();
    const record = config.recordsOf(data).find((item) => item.date === date);
    if (!record) return;
    const changed = { ...record, [key]: value };
    // ひとことは学びとして並べるので、書き始めた時刻を残す
    if (key === 'comment') changed.commentAt = value ? record.commentAt || Date.now() : 0;
    await save(config.store, changed);
  });
}

export function initDayView(tools) {
  app = tools;

  $('prev-day').addEventListener('click', () => app.moveTo(addDays(app.selectedDate(), -1)));
  $('next-day').addEventListener('click', () => app.moveTo(addDays(app.selectedDate(), 1)));

  for (const [id, step] of [['past-prev', -1], ['past-next', 1]]) {
    $(id).addEventListener('click', () => {
      pastIndex += step;
      app.refresh();
    });
  }
  for (const node of document.querySelectorAll('[data-open-book]')) {
    node.addEventListener('click', () => app.showBook(true));
  }
  for (const node of document.querySelectorAll('[data-open-list]')) {
    node.addEventListener('click', () => app.showList(true));
  }

  setUpAddForm('todo-form', 'todo-input', 'todos', (text, date) => (
    { text, createdDate: date, completedDate: null }
  ));
  setUpAddForm('learning-form', 'learning-input', 'learnings', (text, date) => ({ text, date, source: newSource, createdAt: Date.now() }));

  for (const config of RECORDS) {
    $(`${config.kind}-toggle`).addEventListener('click', () => toggleRecord(config));
    for (const [key, inputId] of Object.entries(config.fields)) {
      // 'input' は1文字打つたびに起きる。途中でアプリを閉じても消えないようにするため
      $(inputId).addEventListener('input', () => saveDetail(config, key, $(inputId)));
    }
  }
}

// 画面を移るときに、書きかけや編集中の状態を片付ける
export function resetDayInputs() {
  editingId = null;
  newSource = '';
  pastIndex = 0;
  $('todo-input').value = '';
  $('learning-input').value = '';
}

// ---------- 直す（TODOと学びで共通） ----------

function editButton(item) {
  const edit = button('', async () => {
    editingId = item.id;
    editingText = item.text;
    await app.refresh();
    // すぐ打てるように、描き直した後の入力欄にカーソルを移す
    document.querySelector('#day-view .add-form input[aria-label$="直す"]')?.focus();
  }, 'button quiet');
  return setIcon(edit, 'pencil', '直す');
}

function editForm(label, saveText) {
  const form = element('form', 'add-form');
  const input = element('input');
  input.type = 'text';
  input.value = editingText;
  input.setAttribute('aria-label', label);
  input.addEventListener('input', () => { editingText = input.value; });

  const submit = setIcon(element('button', 'button quiet'), 'check', '保存');
  submit.type = 'submit';
  const cancel = setIcon(button('', () => {
    editingId = null;
    app.refresh();
  }, 'button quiet'), 'close', 'キャンセル');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = editingText.trim();
    if (!text) return;
    app.run(async () => {
      await saveText(text);
      editingId = null;
    });
  });
  form.append(input, submit, cancel);
  return form;
}

// ---------- 表示 ----------

function renderTodos(data, selectedDate, today) {
  const isToday = selectedDate === today;
  const todos = todosForDay(data.todos, selectedDate, today);
  // 未完了を上に、完了を下に並べる
  todos.sort((a, b) => Number(a.completedDate !== null) - Number(b.completedDate !== null)
    || a.createdDate.localeCompare(b.createdDate));

  $('todo-heading').textContent = isToday ? '今日やること' : 'この日に完了したこと';
  $('todo-form').hidden = !isToday;
  $('todo-empty').textContent = isToday ? 'やることはありません' : 'ありません';
  $('todo-empty').hidden = todos.length > 0;

  const rows = todos.map((todo) => {
    const done = todo.completedDate !== null;
    const row = element('li', done ? 'row done' : 'row');

    if (todo.id === editingId) {
      // 追加した日と完了した日は、そのまま残す
      row.append(editForm('やることを直す', (text) => save('todos', { ...todo, text })));
      return row;
    }

    // 四角と ✓ は CSS で描くので、ボタンの中に文字は入れない
    const toggle = button('', () => {
      // 今日の画面で押せば今日の完了。過去の画面では取り消しだけができる
      const completedDate = done ? null : today;
      app.run(() => save('todos', { ...todo, completedDate }));
    }, 'button check');
    toggle.setAttribute('aria-label', `${todo.text}を${done ? '未完了に戻す' : '完了にする'}`);

    const deleteButton = setIcon(button('', () => removeWithUndo('todos', todo), 'button quiet'), 'trash', '削除');
    row.append(toggle, element('span', 'text', todo.text), editButton(todo), deleteButton);
    return row;
  });
  $('todo-list').replaceChildren(...rows);
}

// 「大きな数字」と状態の言葉を作る。状態は色と言葉の両方で伝える
function sinceParts(days, level) {
  const head = element('div', 'since-head', '');
  if (days > 0) {
    head.append(element('span', 'since-number', String(days)), '日ぶり');
  } else {
    head.textContent = sinceLabel(days); // 「今日やった」か「まだ記録なし」
  }
  // 記録がないときは、言葉を出さない
  if (days === null) return [head];

  return [head, element('div', 'since-word', sinceWord(level))];
}

// 直近の日を丸で並べる。記録した日は塗り、していない日は枠だけ（色がなくても分かる）
function renderDots(kind, records, today) {
  const days = recentDays(records, today);
  const box = $(`${kind}-dots`);
  box.setAttribute('aria-label', `直近${days.length}日のうち${days.filter((day) => day.done).length}日記録`);
  box.replaceChildren(
    ...days.map((day) => element('span', day.done ? 'dot done' : 'dot', '')),
    ...days.map((day) => element('span', '', day.date === today ? '今日' : weekdayOf(day.date))),
  );
}

// 項目ごとのリンクのボタン
function renderLinks(config, data) {
  // 追加した項目は、場所ではなく項目の id でリンクを持つ
  const target = config.slot ? itemAt(data, config.slot).id : config.kind;
  const buttons = linksFor(data, target).map((link) => {
    const anchor = element('a', 'button link', `${link.name} ↗`);
    anchor.href = link.url;
    // 別の画面で開き、開いた先からこのアプリを操作できないようにする
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    return anchor;
  });
  $(`${config.kind}-links`).replaceChildren(...buttons);
}

// いつもと違うはんこ。何の記録か分かるように、下に「読書済」などを残す
function drawBonusStamp(toggle, stamp, caption) {
  toggle.classList.add('bonus', ...stamp.style.split(' '));
  // 花丸は絵が名前の代わりになる（描き方は style.css）
  const main = stamp.style.startsWith('flower')
    ? element('span', 'hanamaru')
    : element('span', 'word', stamp.name.replace('よくできました', 'よく\nできました').replace('その調子', 'その\n調子'));
  toggle.replaceChildren(main, element('small', '', caption));
}

function renderRecord(config, data, selectedDate, today) {
  // 追加した項目の枠は、その場所に項目があるときだけ出す
  if (config.slot) {
    const item = itemAt(data, config.slot);
    $(`${config.kind}-card`).hidden = !item;
    if (!item) return;
    $(`${config.kind}-name`).textContent = item.name;
    $(`${config.kind}-icon`).setAttribute('d', ITEM_ICONS[item.icon].d);
    $(`${config.kind}-card`).style.setProperty('--item', ITEM_COLORS[item.color].value);
  }

  if (!config.slot) {
    $(`${config.kind}-card`).hidden = hiddenRecordKinds(data).has(config.kind);
  }

  const days = daysSince(config.recordsOf(data), today);
  const level = config.level(data, days);
  const since = $(`${config.kind}-since`);
  since.className = `since ${level}`;
  since.replaceChildren(...sinceParts(days, level));
  // 「〇日ぶり」は今日を基準にした数なので、過去の日の画面では紛らわしいから出さない
  since.hidden = selectedDate !== today;
  // 丸も今日を基準に並べるので、同じように過去の日では出さない
  renderDots(config.kind, config.recordsOf(data), today);
  $(`${config.kind}-dots`).hidden = since.hidden;

  renderPet(config.kind, petOf(data, config.kind), config.recordsOf(data), today);
  renderLinks(config, data);

  const record = config.recordsOf(data).find((item) => item.date === selectedDate);
  const toggle = $(`${config.kind}-toggle`);
  const doneText = config.slot ? '記録した' : config.buttonText();
  // 押したあとは角印。縦書きで、項目の言葉があれば2行にする
  const doneSeal = [config.seal, '済'].filter(Boolean).join('\n');
  const stamp = record ? pickStamp(record.id) : null;
  toggle.textContent = record ? doneSeal : config.buttonText();
  toggle.classList.toggle('single', !config.seal);
  toggle.classList.remove('bonus', 'flower', 'round', 'square', 'gold');
  if (stamp) drawBonusStamp(toggle, stamp, `${config.seal}済`);
  const label = stamp ? `${doneText}・${stamp.name}` : doneText;
  toggle.setAttribute('aria-label', record ? `${label}（押すと取り消し）` : config.buttonText());
  toggle.classList.toggle('recorded', Boolean(record));
  toggle.setAttribute('aria-pressed', String(Boolean(record)));

  $(`${config.kind}-details`).hidden = !record;
  for (const [key, inputId] of Object.entries(config.fields)) {
    const input = $(inputId);
    // 入力中の欄は書き換えない（カーソルが飛んでしまうため）
    if (input !== document.activeElement) {
      input.value = record?.[key] ?? '';
    }
  }
}

function learningText(data, item) {
  const text = element('span', 'text', item.text);
  const from = learningFrom(data, item);
  if (from) text.append(element('span', 'tag from', from));
  return text;
}

// 学びを書くときに、何からの学びかを選ぶボタン
function renderSources(data) {
  const hidden = hiddenRecordKinds(data);
  const choices = [
    { id: '', name: 'その他' },
    { id: 'reading', name: '読書' },
    { id: 'workout', name: '運動' },
    ...[...data.customItems].sort((a, b) => a.slot - b.slot),
  ].filter((choice) => !hidden.has(choice.id));
  // 選んでいた項目を隠したり消したりしたら、「その他」に戻す
  if (!choices.some((choice) => choice.id === newSource)) newSource = '';

  $('learning-sources').replaceChildren(...choices.map((choice) => {
    const node = button(choice.name, () => {
      newSource = choice.id;
      app.refresh();
    });
    node.setAttribute('aria-pressed', String(choice.id === newSource));
    return node;
  }));
}

function learningRow(data, item) {
  const row = element('li', 'row');

  if (item.fromReading) {
    // 読書のひとことは、読書の欄で直す
    row.append(learningText(data, item));
    return row;
  }

  if (item.id === editingId) {
    // 出どころは、直しても残す
    row.append(editForm('学びを直す', (text) => (
      save('learnings', { id: item.id, date: item.date, text, source: item.source, createdAt: item.createdAt })
    )));
    return row;
  }

  const edit = editButton(item);
  const deleteButton = setIcon(button('', () => removeWithUndo('learnings', item), 'button quiet'), 'trash', '削除');
  row.append(learningText(data, item), edit, deleteButton);
  return row;
}

function renderLearnings(data, selectedDate, today) {
  const all = collectLearnings(data.learnings, data.readings);

  // この欄は入力欄が下にあるので、書いた順（古い順）に並べる
  const ofDay = all.filter((item) => item.date === selectedDate).sort((a, b) => a.createdAt - b.createdAt);
  $('learning-list').replaceChildren(...ofDay.map((item) => learningRow(data, item)));
  $('learning-empty').hidden = ofDay.length > 0;

  renderSources(data);

  $('past-learning').hidden = all.length === 0;
  // 使い始めは過去の学びがないので、ここに何が出るかを知らせる
  $('past-empty').hidden = all.length > 0;
  if (all.length === 0) return;

  const past = pastPage(all, pastIndex);
  pastIndex = past.page;

  $('past-list').replaceChildren(...past.items.map((item) => {
    const row = element('li');
    const info = [formatDate(item.date), learningFrom(data, item)].filter(Boolean).join('・');
    row.append(element('p', 'text', item.text), element('p', 'sub', info));
    return row;
  }));
  $('past-pager').hidden = past.pages === 1;
  $('past-page').textContent = `${past.page + 1} / ${past.pages}`;
  $('past-prev').disabled = past.page === 0;
  $('past-next').disabled = past.page === past.pages - 1;
}

// 項目のタブ。出せる項目を横に並べ、選んだ1つの欄だけを出す
function renderTabs(data, selectedDate, today) {
  const kinds = RECORDS.map((config) => config.kind).filter((kind) => !$(`${kind}-card`).hidden);
  selectedTab = pickTab(kinds, selectedTab) ?? selectedTab;

  $('item-tabs').replaceChildren(...RECORDS.filter((config) => kinds.includes(config.kind)).map((config) => {
    const item = config.slot ? itemAt(data, config.slot) : null;
    const name = item ? item.name : config.seal;
    const tab = button('', () => {
      selectedTab = config.kind;
      app.refresh();
    }, 'button');
    tab.append(element('span', '', name)); // 長い名前は3行まで（CSSで切る）
    tab.dataset.tab = item ? 'custom' : config.kind; // タブの色を CSS で決めるため
    if (item) tab.style.setProperty('--item', ITEM_COLORS[item.color].value);
    tab.setAttribute('aria-pressed', String(config.kind === selectedTab));
    // ほかのタブを開いていても気づけるように、久しぶり（赤）の項目には「！」を付ける。
    // 日数は今日が基準なので、過去の日の画面では付けない
    const level = config.level(data, daysSince(config.recordsOf(data), today));
    if (selectedDate === today && level === 'red') {
      tab.append(element('b', 'tab-alert', '！'));
      tab.setAttribute('aria-label', `${name}（${sinceWord(level)}）`);
    }
    return tab;
  }));
  for (const kind of kinds) $(`${kind}-card`).hidden = kind !== selectedTab;
}

export function renderDayView(data, { selectedDate, today }) {
  $('date-title').textContent = selectedDate === today
    ? `今日 ${formatDate(today)}`
    : formatDate(selectedDate);
  // 未来の日には記録できないので、今日より先へは進めない
  $('next-day').disabled = selectedDate >= today;

  $('backup-notice').hidden = !shouldRemindBackup({
    lastBackupDate: data.settings[0]?.lastBackupDate ?? null,
    firstRecordDate: firstRecordDate(data),
    today,
  });

  renderTodos(data, selectedDate, today);
  for (const config of RECORDS) {
    renderRecord(config, data, selectedDate, today);
  }
  renderTabs(data, selectedDate, today);
  renderLearnings(data, selectedDate, today);
}
