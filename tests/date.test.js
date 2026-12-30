import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toDateString, addDays, diffDays, formatDate, isDateString,
  weekDays, formatShortDate, weekendOf, monthOf, addMonths, formatMonth, monthDays,
} from '../js/date.js';

test('日本時間の0時ちょうどで次の日になる', () => {
  // 世界標準時の14:59は日本の23:59、15:00は日本の翌日0:00
  assert.equal(toDateString(new Date('2026-12-30T14:59:59Z')), '2026-12-30');
  assert.equal(toDateString(new Date('2026-12-30T15:00:00Z')), '2026-12-31');
});

test('日本時間の午前0時から9時の間でも日付がずれない', () => {
  assert.equal(toDateString(new Date('2027-01-01T00:00:00+09:00')), '2027-01-01');
  assert.equal(toDateString(new Date('2027-01-01T08:59:00+09:00')), '2027-01-01');
});

test('月と年をまたいで日付を足し引きできる', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2027-01-01', -1), '2026-12-31');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
});

test('月と年をまたいでも日数が正しい', () => {
  assert.equal(diffDays('2026-12-30', '2027-01-06'), 7);
  assert.equal(diffDays('2026-02-28', '2026-03-01'), 1);
  assert.equal(diffDays('2026-05-05', '2026-05-05'), 0);
});

test('画面に出す日付には曜日が付く', () => {
  assert.equal(formatDate('2026-12-30'), '12月30日（水）');
});

test('正しい日付の文字だけを受け付ける', () => {
  assert.equal(isDateString('2026-12-30'), true);
  assert.equal(isDateString('2026-02-30'), false);
  assert.equal(isDateString('2026-1-1'), false);
  assert.equal(isDateString(null), false);
});

test('日付から月を取り出し、月を足し引きできる', () => {
  assert.equal(monthOf('2026-12-30'), '2026-12');
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2027-01', -1), '2026-12');
  assert.equal(formatMonth('2027-01'), '2027年1月');
});

test('月曜始まりで、1日の前の空きマスと日付の一覧を作る', () => {
  // 2026年12月1日は火曜なので、月曜の分の1マスが空く
  const december = monthDays('2026-12');
  assert.equal(december.blanks, 1);
  assert.equal(december.dates.length, 31);
  assert.equal(december.dates[0], '2026-12-01');
  assert.equal(december.dates[30], '2026-12-31');
  // 日曜始まりの月は6マス、月曜始まりの月は0マス
  assert.equal(monthDays('2026-11').blanks, 6);
  assert.equal(monthDays('2027-02').blanks, 0);
  // うるう年
  assert.equal(monthDays('2028-02').dates.length, 29);
});

test('週は月曜始まりで、月や年をまたいで7日分になる', () => {
  // 2026年12月30日は水曜
  assert.deepEqual(weekDays('2026-12-30'), [
    '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31',
    '2027-01-01', '2027-01-02', '2027-01-03',
  ]);
  // 日曜はその週の最後、月曜は最初
  assert.equal(weekDays('2027-01-03')[0], '2026-12-28');
  assert.equal(weekDays('2026-12-28')[0], '2026-12-28');
});

test('週の画面で使う短い日付', () => {
  assert.equal(formatShortDate('2027-01-03'), '1/3');
});

test('土曜と日曜を見分ける', () => {
  assert.equal(weekendOf('2027-01-01'), ''); // 金曜
  assert.equal(weekendOf('2027-01-02'), 'sat');
  assert.equal(weekendOf('2027-01-03'), 'sun');
});
