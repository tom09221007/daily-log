// 「どう表示するか」を決めるルール。
// 画面にも保存にも触らないので、自動テストで確かめられる。

import { addDays, diffDays } from './date.js';
import {
  SINCE_LIMITS, BACKUP_REMIND_DAYS, PAST_LEARNING_COUNT, RECENT_DAYS,
  MAX_CUSTOM_ITEMS, MAX_NAME_LENGTH, MAX_LINKS_PER_ITEM, GROWTH_STEPS, GROWTH_WORDS, DEFAULT_PETS, SINCE_WORDS,
  BONUS_STAMP_EVERY, BONUS_STAMPS, MILESTONE, BOOK_COUNT, BOOK_PETS,
} from './config.js';

// 最後に記録した日から今日まで何日か。記録がなければ null
export function recentDays(records, today) {
  const done = new Set(records.map((record) => record.date));
  return Array.from({ length: RECENT_DAYS }, (_, i) => {
    const date = addDays(today, i - (RECENT_DAYS - 1)); // 古い日から順に並べる
    return { date, done: done.has(date) };
  });
}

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

// 状態の言葉。記録がないとき（level が 'none'）は空
export function sinceWord(level) {
  return SINCE_WORDS[level] ?? '';
}

// いつもと違うはんこ。出ないときは null。
// 乱数ではなく記録の id から決めるので、開き直しても同じはんこになる
export function pickStamp(id) {
  let number = 0;
  for (const letter of id) number = (number * 31 + letter.charCodeAt(0)) >>> 0;
  if (number % BONUS_STAMP_EVERY !== 0) return null;
  return BONUS_STAMPS[Math.floor(number / BONUS_STAMP_EVERY) % BONUS_STAMPS.length];
}

// 通算の回数が節目なら、演出の内容を返す。節目でなければ null
export function milestoneFor(count) {
  if (count === 0 || count % MILESTONE.step !== 0 || count > MILESTONE.max) return null;
  return { count, gold: MILESTONE.gold.includes(count) };
}

// 図鑑に届く1匹を決める。届かなければ null。
// source は項目（'reading'、'workout'、追加した項目の id）。取り消して記録し直しても
// 何匹も増えないように、同じ項目の同じ月には1匹だけにする
// 図鑑の中身。最初から選べる絵が混じっていても数えない
export const bookEntries = (collected = []) => collected.filter((entry) => BOOK_PETS.includes(entry.petId));

export function collectPet(collected, { source, month, count }, random = Math.random) {
  if (count < BOOK_COUNT) return null;
  if (bookEntries(collected).some((entry) => entry.source === source && entry.month === month)) return null;
  const rest = BOOK_PETS.filter((petId) => !collected.some((entry) => entry.petId === petId));
  if (rest.length === 0) return null;
  return { petId: rest[Math.floor(random() * rest.length)], month, source };
}

// 開くタブを決める。選んでいた項目が隠れたり消えたりしたら、先頭にする
export function pickTab(kinds, current) {
  return kinds.includes(current) ? current : kinds[0] ?? null;
}

// 学びの新しい順。同じ日の中は、書いた時刻で比べる（時刻がない記録は、その日のいちばん古い扱い）
const newestFirst = (a, b) => b.date.localeCompare(a.date) || (b.createdAt ?? 0) - (a.createdAt ?? 0);

// 学びを新しい順に並べて、月ごとにまとめる
export function groupByMonth(items) {
  const groups = [];
  for (const item of [...items].sort(newestFirst)) {
    const month = item.date.slice(0, 7); // 'YYYY-MM'
    if (groups.at(-1)?.month !== month) groups.push({ month, items: [] });
    groups.at(-1).items.push(item);
  }
  return groups;
}

export function levelByLimits(limits, days) {
  if (days === null) return 'none';
  if (days <= limits.green) return 'green';
  if (days <= limits.yellow) return 'yellow';
  return 'red';
}

export function sinceLevel(kind, days) {
  return levelByLimits(SINCE_LIMITS[kind], days);
}

// 追加した項目を、決まった場所の順に並べる
export function sortBySlot(items) {
  return [...items].sort((a, b) => a.slot - b.slot);
}

// 次に追加する項目の場所。空きがなければ null
export function freeSlot(items) {
  for (let slot = 1; slot <= MAX_CUSTOM_ITEMS; slot++) {
    if (!items.some((item) => item.slot === slot)) return slot;
  }
  return null;
}

// 入力に問題があれば、画面に出す言葉を返す。なければ空の文字
export function checkItemInput({ name, greenDays, yellowDays }) {
  if (!name || name.length > MAX_NAME_LENGTH) {
    return `名前は1〜${MAX_NAME_LENGTH}文字で入れてください。`;
  }
  const isDays = (value) => Number.isInteger(value) && value >= 0;
  if (!isDays(greenDays) || !isDays(yellowDays)) {
    return '日数は0以上の整数で入れてください。';
  }
  if (yellowDays < greenDays) return '黄の日数は、緑の日数以上にしてください。';
  return '';
}

// http と https だけを通す。'javascript:' などは、押すとプログラムが動いてしまうため
export function isWebUrl(url) {
  try {
    return ['http:', 'https:'].includes(new URL(url).protocol);
  } catch {
    return false; // URLの形になっていない
  }
}

export function checkLinkInput({ name, url }) {
  if (!name || name.length > MAX_NAME_LENGTH) {
    return `リンクの名前は1〜${MAX_NAME_LENGTH}文字で入れてください。`;
  }
  if (!isWebUrl(url)) return 'URLは https:// か http:// で始まるものを入れてください。';
  return '';
}

// その項目のリンクを、登録した順に返す。
// target は 'reading'、'workout'、追加した項目の id のどれか
export function linksFor(data, target) {
  return data.links.filter((link) => link.target === target).sort((a, b) => a.order - b.order);
}

export function canAddLink(data, target) {
  return linksFor(data, target).length < MAX_LINKS_PER_ITEM;
}

export function todosForDay(todos, selectedDate, today) {
  // 今日の画面で今日完了した分も出すのは、押し間違えたときに取り消せるようにするため
  const shown = selectedDate === today
    ? todos.filter((todo) => todo.completedDate === null || todo.completedDate === today)
    : todos.filter((todo) => todo.completedDate === selectedDate);
  // 未完了を上、完了を下にして、それぞれは書いた順。前に保存したものには時刻がないので 0 にする
  return shown.sort((a, b) => Number(a.completedDate !== null) - Number(b.completedDate !== null)
    || a.createdDate.localeCompare(b.createdDate)
    || (a.createdAt ?? 0) - (b.createdAt ?? 0));
}

// 学びと、読書の「ひとこと」を1つの一覧にする。
// 保存データは複製せず、表示のたびに作る。
export function collectLearnings(learnings, readings) {
  const fromLearnings = learnings.map((item) => ({
    id: item.id, date: item.date, text: item.text, fromReading: false, source: item.source ?? '',
    createdAt: item.createdAt ?? 0,
  }));
  const fromReadings = readings
    .filter((item) => item.comment)
    .map((item) => ({
      id: item.id, date: item.date, text: item.comment, fromReading: true, source: 'reading',
      createdAt: item.commentAt ?? 0,
    }));
  return [...fromLearnings, ...fromReadings];
}

// 何からの学びかを示す札の文字。出どころがなければ空
export function learningFrom(data, { source, date }) {
  if (source === 'reading') {
    // その日の読書に本のタイトルがあれば一緒に出す
    const title = data.readings.find((item) => item.date === date)?.title;
    return title ? `読書『${title}』` : '読書';
  }
  if (source === 'workout') return '運動';
  // 追加した項目は id で覚える。消した項目なら、札は出さない
  return data.customItems.find((item) => item.id === source)?.name ?? '';
}

// 新しい日付順に並べて、指定のページを取り出す。
// 学びを消してページが減ることがあるので、番号は範囲の中に直す
export function pastPage(items, page) {
  const sorted = [...items].sort(newestFirst);
  const pages = Math.max(1, Math.ceil(sorted.length / PAST_LEARNING_COUNT));
  const current = Math.min(Math.max(page, 0), pages - 1);
  const start = current * PAST_LEARNING_COUNT;
  return { items: sorted.slice(start, start + PAST_LEARNING_COUNT), page: current, pages };
}

export function firstRecordDate(data) {
  const dates = [
    ...data.todos.map((todo) => todo.createdDate),
    ...data.readings.map((item) => item.date),
    ...data.workouts.map((item) => item.date),
    ...data.learnings.map((item) => item.date),
    ...(data.customRecords ?? []).map((item) => item.date),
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

// 設定の内容。まだ保存していない項目は、初めの値で補う
export function mainSettings(data) {
  return {
    id: 'main', lastBackupDate: null, hideReading: false, hideWorkout: false,
    ...data.settings?.[0],
  };
}

// 隠している記録の種類。表示を消すだけで、記録は残る
export function hiddenRecordKinds(data) {
  const settings = mainSettings(data);
  const hidden = new Set();
  if (settings.hideReading) hidden.add('reading');
  if (settings.hideWorkout) hidden.add('workout');
  return hidden;
}

// 設定に保存するときの名前。'reading' なら 'petReading'
export function petSettingKey(kind) {
  return `pet${kind[0].toUpperCase()}${kind.slice(1)}`;
}

// その欄で使う絵。選んでいなければ、最初の組み合わせ
export function petOf(data, kind) {
  return mainSettings(data)[petSettingKey(kind)] ?? DEFAULT_PETS[kind];
}

// 育つ絵のための、その項目の今月の記録の数
export function countInMonth(records, month) {
  return records.filter((record) => record.date.startsWith(month)).length;
}

export function growthStage(count) {
  let stage = 0;
  GROWTH_STEPS.forEach((min, index) => {
    if (count >= min) stage = index;
  });
  return stage;
}

// kind は 'animal' か 'flower'
export function growthMessage(kind, count) {
  const words = GROWTH_WORDS[kind];
  const next = growthStage(count) + 1;
  const tail = next < GROWTH_STEPS.length
    ? `あと${GROWTH_STEPS[next] - count}回で${words.next[next]}`
    : words.done;
  return `今月 ${count}回・${tail}`;
}

// 週の画面で、1日分として出す行。内容が空の記録は行にしない（印で分かるため）
export function dayLines(data, date) {
  const onDate = (record) => record.date === date;
  const lines = [];
  const addLine = (label, text) => {
    if (text) lines.push({ label, text });
  };

  const hidden = hiddenRecordKinds(data);
  if (!hidden.has('reading')) addLine('読書', data.readings.find(onDate)?.title);
  if (!hidden.has('workout')) addLine('運動', data.workouts.find(onDate)?.bodyPart);
  for (const item of sortBySlot(data.customItems)) {
    const record = data.customRecords.find((other) => onDate(other) && other.itemId === item.id);
    addLine(item.name, record?.text);
  }
  for (const learning of collectLearnings(data.learnings, data.readings).filter(onDate)) {
    addLine('学び', learning.text);
  }
  return lines;
}

// 週や月の合計の件数。印の名前（kind）ごとに数える。
// 読書・運動・追加した項目は1日1件なので、件数は記録した日の数になる
export function countByKind(data, dates) {
  const period = new Set(dates);
  const count = (list) => list.filter((date) => period.has(date)).length;

  const counts = {
    reading: count(data.readings.map((item) => item.date)),
    workout: count(data.workouts.map((item) => item.date)),
    todo: count(data.todos.map((todo) => todo.completedDate)),
    learning: count(collectLearnings(data.learnings, data.readings).map((item) => item.date)),
  };
  for (const item of data.customItems) {
    const records = data.customRecords.filter((record) => record.itemId === item.id);
    counts[item.id] = count(records.map((record) => record.date));
  }
  return counts;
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

  // 追加した項目は、id を印の名前にする（3段目に、場所の順で並ぶ）
  for (const item of sortBySlot(data.customItems ?? [])) {
    days[item.id] = (data.customRecords ?? [])
      .filter((record) => record.itemId === item.id)
      .map((record) => record.date);
  }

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
