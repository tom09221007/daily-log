// バックアップファイルの作成と、読み込むときの中身の確認。
// 保存（IndexedDB）には触らない。確認がすべて通ってから保存するため。

import { SCHEMA_VERSION, ITEM_COLORS, ITEM_ICONS, PET_CHOICES, MAX_LINKS_PER_ITEM } from './config.js';
import { checkItemInput, checkLinkInput } from './rules.js';
import { isDateString } from './date.js';

const APP_ID = 'daily-log';
const BROKEN_MESSAGE = 'ファイルの中身がこわれています。';

const isText = (value) => typeof value === 'string';
const isOptionalDate = (value) => value === null || isDateString(value);
const isMinutes = (value) => value === null || (Number.isFinite(value) && value >= 0);
// 古いファイルにはない項目なので、無くてもよい
const isOptionalFlag = (value) => value === undefined || typeof value === 'boolean';
const isOptionalTime = (value) => value === undefined || (Number.isFinite(value) && value >= 0);
const isOptionalPet = (value) => value === undefined || (isText(value) && Object.hasOwn(PET_CHOICES, value));
// 図鑑。同じ子は2つ入らない
function isOptionalCollected(value) {
  if (value === undefined) return true;
  if (!Array.isArray(value)) return false;
  const isEntry = (entry) => entry !== null && typeof entry === 'object' && Object.keys(entry).length === 3
    && typeof entry.petId === 'string' && Object.hasOwn(PET_CHOICES, entry.petId)
    && /^\d{4}-\d{2}$/.test(entry.month) && isText(entry.source);
  return value.every(isEntry) && new Set(value.map((entry) => entry.petId)).size === value.length;
}
const isSlot = (value) => value === 1 || value === 2;
const isNumber = (value) => Number.isFinite(value);
// Object.hasOwn を使うと、'toString' のような元からある名前を通さない
const isColor = (value) => isText(value) && Object.hasOwn(ITEM_COLORS, value);
const isIcon = (value) => isText(value) && Object.hasOwn(ITEM_ICONS, value);

// 種類ごとの「項目名」と「正しい形かを調べる関数」
const SHAPES = {
  todos: { id: isText, text: isText, createdDate: isDateString, completedDate: isOptionalDate, createdAt: isOptionalTime },
  readings: { id: isText, date: isDateString, title: isText, comment: isText, commentAt: isOptionalTime },
  workouts: { id: isText, date: isDateString, bodyPart: isText, minutes: isMinutes },
  learnings: { id: isText, date: isDateString, text: isText, createdAt: isOptionalTime },
  settings: {
    id: isText, lastBackupDate: isOptionalDate,
    hideReading: isOptionalFlag, hideWorkout: isOptionalFlag,
    petReading: isOptionalPet, petWorkout: isOptionalPet,
    petCustom1: isOptionalPet, petCustom2: isOptionalPet,
    collected: isOptionalCollected,
  },
  customItems: {
    id: isText, slot: isSlot, name: isText, color: isColor, icon: isIcon,
    greenDays: isNumber, yellowDays: isNumber,
  },
  customRecords: { id: isText, itemId: isText, date: isDateString, text: isText },
  links: { id: isText, target: isText, name: isText, url: isText, order: isNumber },
};

// その種類が、どの版で増えたか
const ADDED_IN = { customItems: 2, customRecords: 2, links: 3 };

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
      if (item[key] !== undefined) clean[key] = item[key];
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

// 追加した項目と、その記録のつじつまを確かめる
function checkCustom(items, records) {
  const used = [];
  for (const item of items) {
    // 同じ場所に2つは置けない。名前と日数は、追加するときと同じ決まり
    if (used.some((other) => other.slot === item.slot) || checkItemInput(item)) {
      throw new Error(BROKEN_MESSAGE);
    }
    used.push(item);
  }

  const ids = new Set(items.map((item) => item.id));
  const days = new Set();
  for (const record of records) {
    const key = JSON.stringify([record.itemId, record.date]);
    if (!ids.has(record.itemId) || days.has(key)) throw new Error(BROKEN_MESSAGE);
    days.add(key);
  }
}

// リンクの行き先の項目があること、URLが安全なこと、数が多すぎないことを確かめる
function checkLinks(links, items) {
  const counts = new Map([['reading', 0], ['workout', 0], ...items.map((item) => [item.id, 0])]);
  for (const link of links) {
    if (!counts.has(link.target) || checkLinkInput(link)) throw new Error(BROKEN_MESSAGE);
    counts.set(link.target, counts.get(link.target) + 1);
    if (counts.get(link.target) > MAX_LINKS_PER_ITEM) throw new Error(BROKEN_MESSAGE);
  }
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
  // 古い版は、あとから増えた種類がないだけなので読み込める
  const version = file.schemaVersion;
  if (![1, 2, 3, SCHEMA_VERSION].includes(version)) {
    throw new Error('版番号が違うため、このアプリでは読み込めません。');
  }

  const data = {};
  for (const [name, shape] of Object.entries(SHAPES)) {
    // ADDED_IN にある種類は、その版より古いファイルには入っていない
    const list = version < (ADDED_IN[name] ?? 1) ? [] : file.data[name];
    data[name] = checkList(list, shape);
  }
  checkOnePerDay(data.readings);
  checkOnePerDay(data.workouts);
  checkCustom(data.customItems, data.customRecords);
  checkLinks(data.links, data.customItems);
  return data;
}
