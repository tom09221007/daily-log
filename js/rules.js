// 「どう表示するか」を決めるルール。
// 画面にも保存にも触らないので、自動テストで確かめられる。

import { diffDays } from './date.js';
import { SINCE_LIMITS, BACKUP_REMIND_DAYS, PAST_LEARNING_MIN_DAYS } from './config.js';

// 最後に記録した日から今日まで何日か。記録がなければ null
export function daysSince(records, today) {
  let latest = null;
  for (const record of records) {
    // 未来の日付は数えない（日数がマイナスになってしまうため）
    if (record.date <= today && (latest === null || record.date > latest)) {
      latest = record.date;
    }
  }
  return latest === null ? null : diffDays(latest, today);
}

export function sinceLabel(days) {
  if (days === null) return 'まだ記録なし';
  if (days === 0) return '今日やった';
  return `${days}日ぶり`;
}

export function sinceLevel(kind, days) {
  if (days === null) return 'none';
  if (days <= SINCE_LIMITS[kind].green) return 'green';
  if (days <= SINCE_LIMITS[kind].yellow) return 'yellow';
  return 'red';
}

export function todosForDay(todos, selectedDate, today) {
  if (selectedDate === today) {
    // 今日完了した分も出すのは、押し間違えたときに取り消せるようにするため
    return todos.filter((todo) => todo.completedDate === null || todo.completedDate === today);
  }
  return todos.filter((todo) => todo.completedDate === selectedDate);
}

// 学びと、読書の「ひとこと」を1つの一覧にする。
// 保存データは複製せず、表示のたびに作る。
export function collectLearnings(learnings, readings) {
  const fromLearnings = learnings.map((item) => ({
    id: item.id, date: item.date, text: item.text, fromReading: false,
  }));
  const fromReadings = readings
    .filter((item) => item.comment)
    .map((item) => ({
      id: item.id, date: item.date, text: item.comment, fromReading: true,
    }));
  return [...fromLearnings, ...fromReadings];
}

// 文字から決まった数を作る（FNV-1a という方法）。
// Math.random() だと開くたびに変わってしまうので、代わりに使う。
function hashText(text) {
  let hash = 2166136261;
  for (const char of text) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// 「今日の日付＋id」の数がいちばん小さいものを選ぶ。
// 同じ日なら同じ結果になり、日が変わると別のものが選ばれる。
export function pickPastLearning(items, today) {
  let picked = null;
  let smallest = Infinity;
  for (const item of items) {
    if (diffDays(item.date, today) < PAST_LEARNING_MIN_DAYS) continue;
    const number = hashText(today + item.id);
    if (number < smallest) {
      smallest = number;
      picked = item;
    }
  }
  return picked;
}

export function firstRecordDate(data) {
  const dates = [
    ...data.todos.map((todo) => todo.createdDate),
    ...data.readings.map((item) => item.date),
    ...data.workouts.map((item) => item.date),
    ...data.learnings.map((item) => item.date),
  ];
  if (dates.length === 0) return null;
  // 'YYYY-MM-DD' は文字として並べると日付の順になる
  dates.sort();
  return dates[0];
}

export function shouldRemindBackup({ lastBackupDate, firstRecordDate: firstDate, today }) {
  const base = lastBackupDate || firstDate;
  if (!base) return false;
  return diffDays(base, today) >= BACKUP_REMIND_DAYS;
}

// カレンダーの印。日付ごとに、どの印を付けるかを調べる。
// 並びはいつも 読書・運動・TODO・学び の順
export function marksByDate(data) {
  const days = {
    reading: data.readings.map((item) => item.date),
    workout: data.workouts.map((item) => item.date),
    todo: data.todos.map((todo) => todo.completedDate).filter(Boolean),
    learning: collectLearnings(data.learnings, data.readings).map((item) => item.date),
  };

  const marks = new Map();
  for (const [kind, dates] of Object.entries(days)) {
    // Set にすると、同じ日に何件あっても印は1つになる
    for (const date of new Set(dates)) {
      if (!marks.has(date)) marks.set(date, []);
      marks.get(date).push(kind);
    }
  }
  return marks;
}
