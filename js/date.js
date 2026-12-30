// 日付はすべて 'YYYY-MM-DD' の文字で扱う。
// toISOString() は世界標準時になり、日本の朝9時までは前の日になってしまうので使わない。

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

// スマホの時間帯の設定が何であっても、日本時間の日付を作る
const japanFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function toDateString(date) {
  const parts = {};
  for (const part of japanFormat.formatToParts(date)) {
    parts[part.type] = part.value;
  }
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function todayString() {
  return toDateString(new Date());
}

// 日数の計算は世界標準時の0時にそろえて行う。
// 夏時間などの影響を受けず、1日が必ず同じ長さになるため。
function toUtcTime(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function fromUtcTime(time) {
  const date = new Date(time);
  const year = String(date.getUTCFullYear());
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(dateString, amount) {
  return fromUtcTime(toUtcTime(dateString) + amount * DAY_MS);
}

// from から to まで何日たったか
export function diffDays(from, to) {
  return Math.round((toUtcTime(to) - toUtcTime(from)) / DAY_MS);
}

export function weekdayOf(dateString) {
  return WEEKDAYS[new Date(toUtcTime(dateString)).getUTCDay()];
}

export function formatDate(dateString) {
  const date = new Date(toUtcTime(dateString));
  const weekday = WEEKDAYS[date.getUTCDay()];
  return `${date.getUTCMonth() + 1}月${date.getUTCDate()}日（${weekday}）`;
}

export function isDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  // 2月30日のような日は、計算し直すと別の日になるので見分けられる
  return fromUtcTime(toUtcTime(value)) === value;
}

// ---------- 月のカレンダー用 ----------
// 月は 'YYYY-MM' の文字で扱う。

export function monthOf(dateString) {
  return dateString.slice(0, 7);
}

export function addMonths(month, amount) {
  const [year, number] = month.split('-').map(Number);
  // 13月や0月を渡しても、Date が前後の年に直してくれる
  const time = Date.UTC(year, number - 1 + amount, 1);
  return monthOf(fromUtcTime(time));
}

export function formatMonth(month) {
  const [year, number] = month.split('-').map(Number);
  return `${year}年${number}月`;
}

export function monthDays(month) {
  const first = `${month}-01`;
  // getUTCDay() は日曜が0。月曜始まりにするので、月曜が0になるようにずらす
  const blanks = (new Date(toUtcTime(first)).getUTCDay() + 6) % 7;
  const length = diffDays(first, `${addMonths(month, 1)}-01`);

  const dates = [];
  for (let i = 0; i < length; i++) {
    dates.push(addDays(first, i));
  }
  return { blanks, dates };
}

// ---------- 週の画面用 ----------

// その日が入っている週の7日分。月曜始まり
export function weekDays(dateString) {
  // getUTCDay() は日曜が0なので、月曜が0になるようにずらす
  const fromMonday = (new Date(toUtcTime(dateString)).getUTCDay() + 6) % 7;
  const monday = addDays(dateString, -fromMonday);

  const dates = [];
  for (let i = 0; i < 7; i++) {
    dates.push(addDays(monday, i));
  }
  return dates;
}

export function formatShortDate(dateString) {
  const [, month, day] = dateString.split('-').map(Number);
  return `${month}/${day}`;
}

// 土曜なら 'sat'、日曜なら 'sun'、平日は空の文字（色を分けるために使う）
export function weekendOf(dateString) {
  const day = new Date(toUtcTime(dateString)).getUTCDay();
  if (day === 6) return 'sat';
  if (day === 0) return 'sun';
  return '';
}
