// 設定画面の表示と操作（データの保護、書き出し、復元）。

import { loadAll, save, remove, replaceAll, removeCustomItem } from './db.js';
import { formatDate, todayString } from './date.js';
import { createBackupText, parseBackupText } from './backup.js';
import { getTheme, setTheme } from './theme.js';
import { checkItemInput, freeSlot, sortBySlot, mainSettings, petOf, petSettingKey, bookEntries, checkLinkInput, linksFor, canAddLink } from './rules.js';
import { ITEM_COLORS, ITEM_ICONS, MAX_NAME_LENGTH, PET_CHOICES, MAX_LINKS_PER_ITEM } from './config.js';
import { setIcon } from './icons.js';
import { petIcon } from './pet-art.js';

const $ = (id) => document.getElementById(id);

let app;

function showMessage(text) {
  $('settings-message').textContent = text;
  $('settings-message').hidden = text === '';
}

function downloadFile(fileName, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // すぐ消すと保存が始まる前になくなることがあるので、少し待つ
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function exportBackup() {
  app.run(async () => {
    const today = todayString();
    const data = await loadAll();
    const settings = { ...mainSettings(data), lastBackupDate: today };
    // ファイルの中にも「今日書き出した」と記録しておく
    data.settings = [settings];
    downloadFile(`hibi-backup-${today}.json`, createBackupText(data));
    await save('settings', settings);
    showMessage('書き出しました。スマホの「ダウンロード」を確認してください。');
  });
}

async function importBackup(input) {
  const file = input.files[0];
  // 同じファイルをもう一度選べるように空にする
  input.value = '';
  if (!file) return;

  let data;
  try {
    data = parseBackupText(await file.text());
  } catch (error) {
    showMessage(`復元できませんでした。${error.message}今のデータはそのままです。`);
    return;
  }

  const summary = `TODO ${data.todos.length}件、読書 ${data.readings.length}件、`
    + `運動 ${data.workouts.length}件、学び ${data.learnings.length}件、`
    + `自分の項目 ${data.customItems.length}個（記録 ${data.customRecords.length}件）、`
    + `リンク ${data.links.length}件`;
  if (!confirm(`今のデータをすべて消して、ファイルの内容（${summary}）に置き換えます。よいですか？`)) {
    return;
  }

  app.run(async () => {
    await replaceAll(data);
    showMessage('復元しました。');
  });
}

// 選んでいる方に ✓ を付ける（色だけで伝えないため）
// 押すとどうなるかを、絵と言葉で出す（明るいときは月、暗いときは太陽）
function renderThemeToggle() {
  const dark = getTheme() === 'dark';
  const label = dark ? '明るくする' : '暗くする';
  const toggle = document.getElementById('theme-toggle');
  setIcon(toggle, dark ? 'sun' : 'moon', label);
  toggle.append(label);
}

// ---------- 表示する記録 ----------

function toggleHidden(key) {
  app.run(async () => {
    const settings = mainSettings(await loadAll());
    await save('settings', { ...settings, [key]: !settings[key] });
  });
}

function renderRecordChoices(data) {
  const settings = mainSettings(data);
  for (const button of document.querySelectorAll('[data-record-kind]')) {
    const shown = !settings[button.dataset.recordKind];
    button.textContent = `${button.dataset.name}：${shown ? '表示' : '隠す'}`;
    button.setAttribute('aria-pressed', String(shown));
  }
}

// ---------- 項目の絵 ----------

function choosePet(kind, petId) {
  app.run(async () => {
    const settings = mainSettings(await loadAll());
    await save('settings', { ...settings, [petSettingKey(kind)]: petId });
  });
}

function petButton(kind, petId, selected, locked) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button pet-choice';
  button.setAttribute('aria-pressed', String(selected));
  button.addEventListener('click', () => choosePet(kind, petId));

  // 図鑑に届くまでは、何の絵か分からないように「？」にする
  if (locked) {
    button.disabled = true;
    button.textContent = '？';
    button.setAttribute('aria-label', 'まだ図鑑にいない絵');
    return button;
  }

  const picture = document.createElementNS(SVG_NS, 'svg');
  picture.setAttribute('viewBox', '0 0 128 110');
  picture.setAttribute('class', 'pet-icon');
  picture.setAttribute('aria-hidden', 'true');
  picture.innerHTML = petIcon(petId); // pet-art.js に書いた決まった形だけが入る

  // 選んでいるものは、色だけでなく ✓ でも伝える
  const name = document.createElement('span');
  name.textContent = `${selected ? '✓ ' : ''}${PET_CHOICES[petId].name}`;

  button.append(picture, name);
  return button;
}

function renderPetChoices(data) {
  const rows = [
    { kind: 'reading', name: '読書' },
    { kind: 'workout', name: '運動' },
    ...sortBySlot(data.customItems).map((item) => ({ kind: `custom${item.slot}`, name: item.name })),
  ];

  // 選べる図鑑の絵：届いた子と、解放式になる前から選んでいる子
  const settings = mainSettings(data);
  const usable = new Set([
    ...bookEntries(settings.collected).map((entry) => entry.petId),
    ...rows.map(({ kind }) => petOf(data, kind)),
  ]);

  const groups = rows.map(({ kind, name }) => {
    const group = document.createElement('div');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', `${name}の絵`);

    const title = document.createElement('p');
    title.className = 'pet-title';
    title.textContent = name;

    const buttons = document.createElement('div');
    buttons.className = 'pet-choices';
    const current = petOf(data, kind);
    buttons.append(...Object.keys(PET_CHOICES).map((petId) => petButton(kind, petId, petId === current, PET_CHOICES[petId].book && !usable.has(petId))));

    group.append(title, buttons);
    return group;
  });
  $('pet-choices').replaceChildren(...groups);
}

// ---------- 項目のリンク ----------

// リンクを置ける項目の一覧。[保存に使う名前, 画面に出す名前]
function linkTargets(data) {
  return [
    ['reading', '読書'],
    ['workout', '運動'],
    ...sortBySlot(data.customItems).map((item) => [item.id, item.name]),
  ];
}

function showLinkError(text) {
  $('link-error').textContent = text;
  $('link-error').hidden = text === '';
}

// 保存が終わる前の2回目は受け付けない。2回押しで同じものが2件できないようにする
function runOnce(form, task) {
  const button = form.querySelector('[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  app.run(async () => {
    try {
      await task();
    } finally {
      button.disabled = false;
    }
  });
}

function addLink(event) {
  event.preventDefault();
  const target = $('link-target').value;
  const input = { name: $('link-name').value.trim(), url: $('link-url').value.trim() };

  const problem = checkLinkInput(input);
  showLinkError(problem);
  if (problem) return;

  runOnce($('link-form'), async () => {
    if (!canAddLink(await loadAll(), target)) {
      showLinkError(`1つの項目に置けるのは${MAX_LINKS_PER_ITEM}件までです。`);
      return;
    }
    // order は登録した順に並べるための数
    await save('links', { id: crypto.randomUUID(), target, ...input, order: Date.now() });
    $('link-name').value = '';
    $('link-url').value = '';
  });
}

function deleteLink(link) {
  if (!confirm(`リンク「${link.name}」を削除します。よいですか？`)) return;
  app.run(() => remove('links', link.id));
}

function renderLinkSettings(data) {
  const select = $('link-target');
  const selected = select.value;
  const targets = linkTargets(data);
  select.replaceChildren(...targets.map(([value, name]) => new Option(name, value)));
  // 画面を描き直しても、選んでいた項目はそのままにする
  if (targets.some(([value]) => value === selected)) select.value = selected;

  const rows = targets.flatMap(([value, targetName]) => linksFor(data, value).map((link) => {
    const row = document.createElement('li');
    row.className = 'row';

    const text = document.createElement('span');
    text.className = 'text';
    text.textContent = `${targetName}：${link.name}`;
    const url = document.createElement('span');
    url.className = 'sub link-url';
    url.textContent = link.url;
    text.append(url);

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'button quiet';
    setIcon(deleteButton, 'trash', '削除');
    deleteButton.addEventListener('click', () => deleteLink(link));

    row.append(text, deleteButton);
    return row;
  }));
  $('link-list').replaceChildren(...rows);
}

// ---------- 自分の項目 ----------

const SVG_NS = 'http://www.w3.org/2000/svg';

function iconElement(d) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'doodle');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}

// 色と絵の選択肢を作る。色だけ・絵だけで伝えないように、名前も付ける
function addChoices(containerId, groupName, choices, makeMark) {
  Object.entries(choices).forEach(([key, choice], index) => {
    const label = document.createElement('label');
    label.className = 'choice';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = groupName;
    radio.value = key;
    radio.defaultChecked = index === 0;
    label.append(radio, makeMark(choice), choice.name);
    $(containerId).append(label);
  });
}

function showItemError(text) {
  $('item-error').textContent = text;
  $('item-error').hidden = text === '';
}

// 空欄は 0 ではなく「入力なし」として扱う
const readDays = (id) => ($(id).value.trim() === '' ? NaN : Number($(id).value));

function addItem(event) {
  event.preventDefault();
  const form = $('item-form');
  const input = {
    name: $('item-name').value.trim(),
    color: form.elements['item-color'].value,
    icon: form.elements['item-icon'].value,
    greenDays: readDays('item-green'),
    yellowDays: readDays('item-yellow'),
  };

  const problem = checkItemInput(input);
  showItemError(problem);
  if (problem) return;

  runOnce(form, async () => {
    const slot = freeSlot((await loadAll()).customItems);
    if (slot === null) return;
    await save('customItems', { id: crypto.randomUUID(), slot, ...input });
    form.reset();
  });
}

function deleteItem(item) {
  app.run(async () => {
    const data = await loadAll();
    const count = data.customRecords.filter((record) => record.itemId === item.id).length;
    const linkCount = linksFor(data, item.id).length;
    if (!confirm(`「${item.name}」を削除します。記録${count}件とリンク${linkCount}件も消え、元に戻せません。よいですか？`)) return;
    await removeCustomItem(item.id);
  });
}

// 名前を直している項目と、打ちかけの名前。画面を描き直しても消えないように覚えておく
let editingItemId = null;
let editingName = '';

// 名前を直す欄。id は変えないので、記録とリンクはそのまま残る
function renameRow(item) {
  const form = document.createElement('form');
  form.className = 'add-form';

  const input = document.createElement('input');
  input.type = 'text';
  input.value = editingName;
  input.maxLength = MAX_NAME_LENGTH;
  input.setAttribute('aria-label', '項目の名前を直す');
  input.addEventListener('input', () => { editingName = input.value; });

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'button quiet';
  setIcon(submit, 'check', '保存');

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'button quiet';
  setIcon(cancel, 'close', 'キャンセル');
  cancel.addEventListener('click', () => {
    editingItemId = null;
    showItemError('');
    app.refresh();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const renamed = { ...item, name: editingName.trim() };
    const problem = checkItemInput(renamed);
    showItemError(problem);
    if (problem) return;
    app.run(async () => {
      await save('customItems', renamed);
      editingItemId = null;
    });
  });

  form.append(input, submit, cancel);
  const row = document.createElement('li');
  row.className = 'row';
  row.append(form);
  return row;
}

function renderItems(items) {
  const rows = sortBySlot(items).map((item) => {
    if (item.id === editingItemId) return renameRow(item);

    const row = document.createElement('li');
    row.className = 'row';

    const mark = document.createElement('span');
    mark.className = 'item-mark';
    mark.style.background = ITEM_COLORS[item.color].value;
    mark.append(iconElement(ITEM_ICONS[item.icon].d));

    const name = document.createElement('span');
    name.className = 'text';
    name.textContent = item.name;

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'button quiet';
    setIcon(deleteButton, 'trash', '削除');
    deleteButton.addEventListener('click', () => deleteItem(item));

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'button quiet';
    setIcon(editButton, 'pencil', '名前を直す');
    editButton.addEventListener('click', () => {
      editingItemId = item.id;
      editingName = item.name;
      showItemError('');
      app.refresh();
    });

    row.append(mark, name, editButton, deleteButton);
    return row;
  });
  $('item-list').replaceChildren(...rows);

  const full = freeSlot(items) === null;
  $('item-form').hidden = full;
  $('item-full').hidden = !full;
}

export function initSettingsView(tools) {
  // 文字数の上限は config.js の1か所で決める
  $('item-name').maxLength = MAX_NAME_LENGTH;
  addChoices('item-colors', 'item-color', ITEM_COLORS, (color) => {
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = color.value;
    return dot;
  });
  addChoices('item-icons', 'item-icon', ITEM_ICONS, (icon) => iconElement(icon.d));
  $('item-form').addEventListener('submit', addItem);
  $('link-form').addEventListener('submit', addLink);
  for (const button of document.querySelectorAll('[data-record-kind]')) {
    button.addEventListener('click', () => toggleHidden(button.dataset.recordKind));
  }

  document.getElementById('theme-toggle').addEventListener('click', () => {
    setTheme(getTheme() === 'dark' ? 'light' : 'dark');
    renderThemeToggle();
  });
  renderThemeToggle();

  app = tools;
  $('export').addEventListener('click', exportBackup);
  $('import').addEventListener('change', (event) => importBackup(event.target));
}

export function clearSettingsMessage() {
  editingItemId = null;
  showItemError('');
  showMessage('');
}

export function renderSettingsView(data, { persisted }) {
  renderRecordChoices(data);
  renderItems(data.customItems);
  renderPetChoices(data);
  renderLinkSettings(data);

  const lastDate = data.settings[0]?.lastBackupDate;
  $('last-backup').textContent = lastDate
    ? `最後の書き出し：${formatDate(lastDate)}`
    : 'まだ書き出していません';

  $('persist-status').textContent = persisted
    ? '保護されています。ブラウザが自動でデータを消すことはありません。'
    : '保護されていません。このまま使えますが、こまめにバックアップしてください。';
}
