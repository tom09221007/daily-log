// アプリの起動と、画面の切り替え。

import { loadAll } from './db.js';
import { todayString, monthOf, formatDate } from './date.js';
import { shouldShowGuide, markGuideSeen } from './view-guide.js';
import { getTheme, applyTheme } from './theme.js';
import { initSwipe } from './swipe.js';
import { initDayView, renderDayView, resetDayInputs } from './view-day.js';
import { initWeekView, renderWeekView } from './view-week.js';
import { initMonthView, renderMonthView } from './view-month.js';
import { renderListView } from './view-list.js';
import { renderBookView } from './view-book.js';
import { initSettingsView, renderSettingsView, clearSettingsMessage } from './view-settings.js';

const $ = (id) => document.getElementById(id);

const state = {
  today: todayString(),
  selectedDate: todayString(),
  view: 'day', // 'day'、'week'、'month' のどれか。開いたときは「日」
  week: todayString(), // 「週」画面で表示している週の中の1日
  month: monthOf(todayString()), // 「月」画面で表示している月
  settingsOpen: false,
  listOpen: false, // 「学びの一覧」を開いているか
  bookOpen: false, // 「図鑑」を開いているか
  guideOpen: false,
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
    renderWeekView(data, state);
    renderMonthView(data, state);
    renderListView(data);
    renderBookView(data);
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

// 進む向きに、少し行き過ぎてから戻る形ですべらせる。direction は 1（次）か -1（前）
function slide(viewId, direction) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $(viewId).animate(
    [{ transform: `translateX(${direction * 90}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 350, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.25)' },
  );
}

function moveTo(date) {
  const direction = Math.sign(new Date(date) - new Date(state.selectedDate));
  // 入力欄を選んだまま日を移ると、前の日の文字が残り、移った先の記録を上書きしてしまう
  document.activeElement?.blur();
  state.selectedDate = date;
  resetDayInputs();
  refresh().then(() => direction && slide('day-view', direction));
}

// state の内容に合わせて、出す画面を1つだけ選ぶ
function showCurrentScreen() {
  const { view, settingsOpen, guideOpen, listOpen, bookOpen } = state;
  // 設定と最初の説明を開いている間は、ほかの画面とボタンを隠す
  const covered = settingsOpen || guideOpen;
  const paged = listOpen || bookOpen; // 一覧か図鑑を開いている
  $('day-view').hidden = covered || paged || view !== 'day';
  $('week-view').hidden = covered || paged || view !== 'week';
  $('month-view').hidden = covered || paged || view !== 'month';
  $('list-view').hidden = covered || !listOpen;
  $('book-view').hidden = covered || !bookOpen;
  // 設定から説明を開いたときは、閉じると設定に戻れるように settingsOpen を残す
  $('settings-view').hidden = !settingsOpen || guideOpen;
  $('guide-view').hidden = !guideOpen;
  $('guide-head').hidden = !settingsOpen;
  $('close-guide').hidden = settingsOpen;
  $('tabs').hidden = covered;
  $('open-settings').hidden = covered;
  $('open-book').hidden = covered;
  for (const button of document.querySelectorAll('[data-view]')) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
  window.scrollTo(0, 0);
}

function showSettings(visible) {
  state.settingsOpen = visible;
  clearSettingsMessage();
  showCurrentScreen();
}

function showList(visible) {
  state.listOpen = visible;
  showCurrentScreen();
}

function showBook(visible) {
  state.bookOpen = visible;
  showCurrentScreen();
}

function showGuide(visible) {
  state.guideOpen = visible;
  if (!visible) markGuideSeen();
  showCurrentScreen();
}

function showView(view) {
  // 「週」と「月」は、いま見ている日が入っている週や月を開く
  if (view === 'week') state.week = state.selectedDate;
  if (view === 'month') state.month = monthOf(state.selectedDate);
  state.view = view;
  state.listOpen = false;
  state.bookOpen = false;
  showCurrentScreen();
  refresh();
}

function showMonth(month) {
  const direction = month > state.month ? 1 : -1;
  state.month = month;
  refresh().then(() => slide('month-view', direction));
}

function showWeek(date) {
  const direction = date > state.week ? 1 : -1;
  state.week = date;
  refresh().then(() => slide('week-view', direction));
}

// 「週」や「月」で日付を押したとき
function openDay(date) {
  state.view = 'day';
  showCurrentScreen();
  moveTo(date);
}

// 開いたまま日付が変わっていたら、今日の表示に直す
function checkDateChange() {
  const today = todayString();
  if (today === state.today) return;
  state.today = today;
  state.week = today;
  state.month = monthOf(today);
  moveTo(today);
}

// アプリ名は manifest.webmanifest の1か所で決める
async function showAppName() {
  const response = await fetch('./manifest.webmanifest');
  const manifest = await response.json();
  document.title = manifest.name;
  $('app-name').textContent = manifest.name;
  $('splash-name').textContent = manifest.name;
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
  month: () => state.month,
  week: () => state.week,
  showWeek,
  showMonth,
  openDay,
  showList,
  showBook,
};

applyTheme(getTheme());
$('splash-date').textContent = formatDate(state.today);
// 毎日開く人が待たなくて済むように、タイトル画面は押したら消す
document.querySelector('.splash').addEventListener('click', (event) => event.currentTarget.remove());
initDayView(tools);
initSettingsView(tools);
initWeekView(tools);
initMonthView(tools);
initSwipe();
for (const button of document.querySelectorAll('[data-view]')) {
  button.addEventListener('click', () => showView(button.dataset.view));
}
showCurrentScreen();
$('open-settings').addEventListener('click', () => showSettings(true));
$('notice-open-settings').addEventListener('click', () => showSettings(true));
$('close-settings').addEventListener('click', () => showSettings(false));

$('close-list').addEventListener('click', () => showList(false));
$('close-book').addEventListener('click', () => showBook(false));
$('open-guide').addEventListener('click', () => showGuide(true));
$('close-guide').addEventListener('click', () => showGuide(false));
$('back-guide').addEventListener('click', () => showGuide(false));

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkDateChange();
});
window.addEventListener('focus', checkDateChange);

refresh();
// 初めての人には、説明を先に出す
loadAll()
  .then((data) => {
    if (shouldShowGuide(data)) showGuide(true);
  })
  .catch((error) => console.error(error));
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
