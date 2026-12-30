// バックアップファイルの作成と、読み込むときの中身の確認。
// 保存（IndexedDB）には触らない。確認がすべて通ってから保存するため。

import { SCHEMA_VERSION } from './config.js';
import { isDateString } from './date.js';

const APP_ID = 'daily-log';
const BROKEN_MESSAGE = 'ファイルの中身がこわれています。';

const isText = (value) => typeof value === 'string';
const isOptionalDate = (value) => value === null || isDateString(value);
const isMinutes = (value) => value === null || (Number.isFinite(value) && value >= 0);

// 種類ごとの「項目名」と「正しい形かを調べる関数」
const SHAPES = {
  todos: { id: isText, text: isText, createdDate: isDateString, completedDate: isOptionalDate },
  readings: { id: isText, date: isDateString, title: isText, comment: isText },
  workouts: { id: isText, date: isDateString, bodyPart: isText, minutes: isMinutes },
  learnings: { id: isText, date: isDateString, text: isText },
  settings: { id: isText, lastBackupDate: isOptionalDate },
};

export function createBackupText(data) {
  const file = { app: APP_ID, schemaVersion: SCHEMA_VERSION, data };
  return JSON.stringify(file, null, 2);
}

function checkList(list, shape) {
  if (!Array.isArray(list)) throw new Error(BROKEN_MESSAGE);

  const ids = new Set();
  return list.map((item) => {
    if (item === null || typeof item !== 'object') throw new Error(BROKEN_MESSAGE);

    // 決めた項目だけを取り出す。知らない項目は保存しない
    const clean = {};
    for (const [key, isValid] of Object.entries(shape)) {
      if (!isValid(item[key])) throw new Error(BROKEN_MESSAGE);
      clean[key] = item[key];
    }

    if (ids.has(clean.id)) throw new Error(BROKEN_MESSAGE);
    ids.add(clean.id);
    return clean;
  });
}

// 読書と運動は1日1件
function checkOnePerDay(list) {
  const dates = new Set(list.map((item) => item.date));
  if (dates.size !== list.length) throw new Error(BROKEN_MESSAGE);
}

export function parseBackupText(text) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('ファイルを読み取れません。');
  }

  if (file === null || file.app !== APP_ID || file.data === null || typeof file.data !== 'object') {
    throw new Error('このアプリのバックアップファイルではありません。');
  }
  if (file.schemaVersion !== SCHEMA_VERSION) {
    throw new Error('版番号が違うため、このアプリでは読み込めません。');
  }

  const data = {};
  for (const [name, shape] of Object.entries(SHAPES)) {
    data[name] = checkList(file.data[name], shape);
  }
  checkOnePerDay(data.readings);
  checkOnePerDay(data.workouts);
  return data;
}
