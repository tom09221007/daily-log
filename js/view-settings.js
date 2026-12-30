// 設定画面の表示と操作（データの保護、書き出し、復元）。

import { loadAll, save, replaceAll } from './db.js';
import { formatDate, todayString } from './date.js';
import { createBackupText, parseBackupText } from './backup.js';
import { getTheme, setTheme } from './theme.js';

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
    const settings = { id: 'main', lastBackupDate: today };
    const data = await loadAll();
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
    + `ジム ${data.workouts.length}件、学び ${data.learnings.length}件`;
  if (!confirm(`今のデータをすべて消して、ファイルの内容（${summary}）に置き換えます。よいですか？`)) {
    return;
  }

  app.run(async () => {
    await replaceAll(data);
    showMessage('復元しました。');
  });
}

// 選んでいる方に ✓ を付ける（色だけで伝えないため）
function renderThemeChoices() {
  for (const button of document.querySelectorAll('[data-theme-choice]')) {
    const selected = button.dataset.themeChoice === getTheme();
    button.setAttribute('aria-pressed', String(selected));
  }
}

export function initSettingsView(tools) {
  for (const button of document.querySelectorAll('[data-theme-choice]')) {
    button.addEventListener('click', () => {
      setTheme(button.dataset.themeChoice);
      renderThemeChoices();
    });
  }
  renderThemeChoices();

  app = tools;
  $('export').addEventListener('click', exportBackup);
  $('import').addEventListener('change', (event) => importBackup(event.target));
}

export function clearSettingsMessage() {
  showMessage('');
}

export function renderSettingsView(data, { persisted }) {
  const lastDate = data.settings[0]?.lastBackupDate;
  $('last-backup').textContent = lastDate
    ? `最後の書き出し：${formatDate(lastDate)}`
    : 'まだ書き出していません';

  $('persist-status').textContent = persisted
    ? '保護されています。ブラウザが自動でデータを消すことはありません。'
    : '保護されていません。このまま使えますが、こまめにバックアップしてください。';
}
