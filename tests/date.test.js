import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDateString, addDays, diffDays, formatDate, isDateString } from '../js/date.js';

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
