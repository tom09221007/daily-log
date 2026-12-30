// アプリの起動と、画面の切り替え。

import { loadAll } from './db.js';
import { todayString } from './date.js';
import { getTheme, applyTheme } from './theme.js';
import { initDayView, renderDayView, resetDayInputs } from './view-day.js';
import { initSettingsView, renderSettingsView, clearSettingsMessage } from './view-settings.js';

const $ = (id) => document.getElementById(id);

const state = {
  today: todayString(),
  selectedDate: todayString(),
  persisted: false,
};

function showError(message) {
  $('error').textContent = message;
  $('error').hidden = message === '';
}

async function refresh() {
  try {
    const data = await loadAll();
    renderDayView(data, state);
    renderSettingsView(data, state);
  } catch (error) {
    console.error(error);
    showError('データを読み込めませんでした。アプリを開き直してください。');
  }
}

// 保存を1つずつ順番に行うための待ち行列。
// 同時に走ると、古い内容で上書きしてしまうことがあるため。
let queue = Promise.resolve();

function run(task) {
  queue = queue.then(async () => {
    try {
      await task();
      showError('');
    } catch (error) {
      console.error(error);
      showError('保存に失敗しました。空き容量を確認して、もう一度試してください。');
    }
    await refresh();
  });
}

function moveTo(date) {
  state.selectedDate = date;
  resetDayInputs();
  refresh();
}

function showSettings(visible) {
  $('day-view').hidden = visible;
  $('settings-view').hidden = !visible;
  $('open-settings').hidden = visible;
  clearSettingsMessage();
  window.scrollTo(0, 0);
}

// 開いたまま日付が変わっていたら、今日の表示に直す
function checkDateChange() {
  const today = todayString();
  if (today === state.today) return;
  document.activeElement?.blur();
  state.today = today;
  moveTo(today);
}

// アプリ名は manifest.webmanifest の1か所で決める
async function showAppName() {
  const response = await fetch('./manifest.webmanifest');
  const manifest = await response.json();
  document.title = manifest.name;
  $('app-name').textContent = manifest.name;
}

// 保存データを自動で消さないように、ブラウザに頼む。断られても使える
async function requestPersist() {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

const tools = {
  run,
  refresh,
  moveTo,
  selectedDate: () => state.selectedDate,
};

applyTheme(getTheme());
initDayView(tools);
initSettingsView(tools);
$('open-settings').addEventListener('click', () => showSettings(true));
$('notice-open-settings').addEventListener('click', () => showSettings(true));
$('close-settings').addEventListener('click', () => showSettings(false));

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkDateChange();
});
window.addEventListener('focus', checkDateChange);

refresh();
showAppName().catch((error) => console.error(error));
requestPersist()
  .then((persisted) => {
    state.persisted = persisted;
    refresh();
  })
  .catch((error) => console.error(error));

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error) => console.error(error));
}
