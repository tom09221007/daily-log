import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  daysSince, sinceLabel, sinceWord, sinceLevel, todosForDay,
  collectLearnings, learningFrom, pickPastLearnings, pickTab, groupByMonth, recentDays, shouldRemindBackup, firstRecordDate, dayLines, marksByDate, countByKind, hiddenRecordKinds, countInMonth, growthStage, growthMessage,
  levelByLimits, freeSlot, checkItemInput,
} from '../js/rules.js';
import { addDays } from '../js/date.js';

const today = '2027-01-05';

test('最後に記録した日からの日数を出す（順番がばらばらでもよい）', () => {
  const records = [{ date: '2026-12-20' }, { date: '2026-12-30' }, { date: '2026-12-01' }];
  assert.equal(daysSince(records, today), 6);
});

test('記録がなければ null、未来の記録は数えない', () => {
  assert.equal(daysSince([], today), null);
  assert.equal(daysSince([{ date: '2027-02-01' }], today), null);
});

test('〇日ぶりの言葉', () => {
  assert.equal(sinceLabel(null), 'まだ記録なし');
  assert.equal(sinceLabel(0), '今日やった');
  assert.equal(sinceLabel(5), '5日ぶり');
});

test('読書の色は6・7・13・14日で切り替わる', () => {
  assert.equal(sinceLevel('reading', 6), 'green');
  assert.equal(sinceLevel('reading', 7), 'yellow');
  assert.equal(sinceLevel('reading', 13), 'yellow');
  assert.equal(sinceLevel('reading', 14), 'red');
});

test('ジムの色は3・4・6・7日で切り替わる', () => {
  assert.equal(sinceLevel('workout', 3), 'green');
  assert.equal(sinceLevel('workout', 4), 'yellow');
  assert.equal(sinceLevel('workout', 6), 'yellow');
  assert.equal(sinceLevel('workout', 7), 'red');
});

test('記録がないときは色を付けない', () => {
  assert.equal(sinceLevel('reading', null), 'none');
});

const todos = [
  { id: 'a', createdDate: '2026-12-01', completedDate: null },
  { id: 'b', createdDate: '2027-01-04', completedDate: '2027-01-04' },
  { id: 'c', createdDate: '2027-01-04', completedDate: today },
];

test('今日は、終わっていないTODOと今日完了したTODOを出す', () => {
  assert.deepEqual(todosForDay(todos, today, today).map((t) => t.id), ['a', 'c']);
});

test('過去の日は、その日に完了したTODOだけを出す', () => {
  assert.deepEqual(todosForDay(todos, '2027-01-04', today).map((t) => t.id), ['b']);
});

test('読書のひとことも学びとして集める（空のひとことは除く）', () => {
  const learnings = [{ id: 'l1', date: today, text: '学び' }];
  const readings = [
    { id: 'r1', date: today, comment: 'ひとこと' },
    { id: 'r2', date: '2027-01-01', comment: '' },
  ];
  assert.deepEqual(collectLearnings(learnings, readings), [
    { id: 'l1', date: today, text: '学び', fromReading: false, source: '' },
    { id: 'r1', date: today, text: 'ひとこと', fromReading: true, source: 'reading' },
  ]);
});

test('過去の学びには今日の分も入り、件数が多くても先頭に出る', () => {
  const old = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => ({ id, date: '2026-01-01' }));
  const added = { id: 'new', date: today };
  assert.equal(pickPastLearnings([...old, added], today)[0], added);
});

test('過去の学びは同じ日なら並び順が違っても同じ、日が変われば入れ替わる', () => {
  const list = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, date: '2026-11-01' }));
  const first = pickPastLearnings(list, today);
  assert.deepEqual(pickPastLearnings([...list].reverse(), today), first);

  const picked = new Set();
  for (let i = 0; i < 30; i++) {
    picked.add(pickPastLearnings(list, addDays(today, i))[0].id);
  }
  assert.ok(picked.size >= 3);
});

test('バックアップのお知らせは、最後の書き出しから30日で出す', () => {
  const base = { firstRecordDate: '2026-01-01', today };
  assert.equal(shouldRemindBackup({ ...base, lastBackupDate: addDays(today, -29) }), false);
  assert.equal(shouldRemindBackup({ ...base, lastBackupDate: addDays(today, -30) }), true);
});

test('一度も書き出していなければ、最初の記録から30日で出す', () => {
  const base = { lastBackupDate: null, today };
  assert.equal(shouldRemindBackup({ ...base, firstRecordDate: addDays(today, -29) }), false);
  assert.equal(shouldRemindBackup({ ...base, firstRecordDate: addDays(today, -30) }), true);
  assert.equal(shouldRemindBackup({ ...base, firstRecordDate: null }), false);
});

test('最初の記録の日を全種類から探す', () => {
  const data = {
    todos: [{ createdDate: '2026-12-10' }],
    readings: [{ date: '2026-12-05' }],
    workouts: [],
    learnings: [{ date: '2026-12-20' }],
  };
  assert.equal(firstRecordDate(data), '2026-12-05');
  assert.equal(firstRecordDate({ todos: [], readings: [], workouts: [], learnings: [] }), null);
});

test('日ごとの印は、記録の種類に合わせて付ける', () => {
  const marks = marksByDate({
    readings: [
      { date: '2026-12-01', comment: '' },
      { date: '2026-12-02', comment: 'ひとこと' },
    ],
    workouts: [{ date: '2026-12-01' }],
    todos: [
      { createdDate: '2026-12-01', completedDate: '2026-12-03' },
      { createdDate: '2026-12-04', completedDate: null },
    ],
    learnings: [{ date: '2026-12-05' }],
  });
  assert.deepEqual(marks.get('2026-12-01'), ['reading', 'workout']);
  // 読書の「ひとこと」は学びの印も付く
  assert.deepEqual(marks.get('2026-12-02'), ['reading', 'learning']);
  // TODOは追加した日ではなく、完了した日
  assert.deepEqual(marks.get('2026-12-03'), ['todo']);
  assert.equal(marks.has('2026-12-04'), false);
  assert.deepEqual(marks.get('2026-12-05'), ['learning']);
});

test('自分で決めた日数でも色が切り替わる', () => {
  const limits = { green: 1, yellow: 2 };
  assert.equal(levelByLimits(limits, null), 'none');
  assert.equal(levelByLimits(limits, 1), 'green');
  assert.equal(levelByLimits(limits, 2), 'yellow');
  assert.equal(levelByLimits(limits, 3), 'red');
});

test('追加する項目は、空いている場所（1か2）に入れる', () => {
  assert.equal(freeSlot([]), 1);
  assert.equal(freeSlot([{ slot: 1 }]), 2);
  assert.equal(freeSlot([{ slot: 2 }]), 1);
  assert.equal(freeSlot([{ slot: 1 }, { slot: 2 }]), null);
});

test('追加する項目の入力を確かめる', () => {
  const ok = { name: '英語', greenDays: 3, yellowDays: 6 };
  assert.equal(checkItemInput(ok), '');
  assert.match(checkItemInput({ ...ok, name: '' }), /名前/);
  assert.match(checkItemInput({ ...ok, greenDays: 1.5 }), /日数/);
  assert.match(checkItemInput({ ...ok, greenDays: -1 }), /日数/);
  assert.match(checkItemInput({ ...ok, yellowDays: 2 }), /黄/);
});

test('追加した項目の印は、項目のidで付ける（場所の順）', () => {
  const marks = marksByDate({
    readings: [], workouts: [], todos: [], learnings: [],
    customItems: [{ id: 'b', slot: 2 }, { id: 'a', slot: 1 }],
    customRecords: [
      { itemId: 'b', date: '2026-12-01' },
      { itemId: 'a', date: '2026-12-01' },
    ],
  });
  assert.deepEqual(marks.get('2026-12-01'), ['a', 'b']);
});

test('追加した項目の記録も、最初の記録の日に数える', () => {
  const data = {
    todos: [], readings: [], workouts: [], learnings: [],
    customRecords: [{ date: '2026-11-01' }],
  };
  assert.equal(firstRecordDate(data), '2026-11-01');
});

test('週の画面の1日分は、タイトル・内容・自分の項目・学びの順に並ぶ', () => {
  const data = {
    readings: [{ id: 'r', date: '2026-12-28', title: '星の地図', comment: '朝に読む' }],
    workouts: [{ id: 'w', date: '2026-12-28', bodyPart: '散歩', minutes: 30 }],
    learnings: [{ id: 'l', date: '2026-12-28', text: '週は月曜始まり' }],
    customItems: [{ id: 'c', slot: 1, name: '英語' }],
    customRecords: [{ id: 'x', itemId: 'c', date: '2026-12-28', text: '単語' }],
  };
  assert.deepEqual(dayLines(data, '2026-12-28'), [
    { label: '読書', text: '星の地図' },
    { label: '運動', text: '散歩' },
    { label: '英語', text: '単語' },
    { label: '学び', text: '週は月曜始まり' },
    { label: '学び', text: '朝に読む' },
  ]);
  assert.deepEqual(dayLines(data, '2026-12-29'), []);
});

test('内容が空の記録は、週の画面の行にしない', () => {
  const data = {
    readings: [{ id: 'r', date: '2026-12-28', title: '', comment: '' }],
    workouts: [{ id: 'w', date: '2026-12-28', bodyPart: '', minutes: null }],
    learnings: [], customItems: [], customRecords: [],
  };
  assert.deepEqual(dayLines(data, '2026-12-28'), []);
});

test('期間の件数は、記録の日数・完了したTODOの数・学びの数になる', () => {
  const data = {
    readings: [
      { id: 'r1', date: '2026-12-28', comment: 'ひとこと' },
      { id: 'r2', date: '2026-12-27', comment: '' }, // 期間の外
    ],
    workouts: [],
    todos: [
      { id: 't1', completedDate: '2026-12-28' },
      { id: 't2', completedDate: '2026-12-28' },
      { id: 't3', completedDate: null },
    ],
    learnings: [{ id: 'l', date: '2026-12-29', text: 'a' }],
    customItems: [{ id: 'c', slot: 1, name: '英語' }],
    customRecords: [{ id: 'x', itemId: 'c', date: '2026-12-29' }],
  };
  assert.deepEqual(countByKind(data, ['2026-12-28', '2026-12-29']), {
    reading: 1, workout: 0, todo: 2, learning: 2, c: 1,
  });
});

test('隠す設定は、指定がなければ表示する', () => {
  assert.deepEqual([...hiddenRecordKinds({ settings: [] })], []);
  assert.deepEqual(
    [...hiddenRecordKinds({ settings: [{ id: 'main', hideReading: true, hideWorkout: false }] })],
    ['reading'],
  );
});

test('隠した読書と運動は、週の画面の行に出さない。ひとことは学びとして残る', () => {
  const data = {
    readings: [{ id: 'r', date: '2026-12-28', title: '本', comment: 'ひとこと' }],
    workouts: [{ id: 'w', date: '2026-12-28', bodyPart: '散歩' }],
    learnings: [], customItems: [], customRecords: [],
    settings: [{ id: 'main', hideReading: true, hideWorkout: true }],
  };
  assert.deepEqual(dayLines(data, '2026-12-28'), [{ label: '学び', text: 'ひとこと' }]);
});

test('今月の記録の数を、項目ごとに数える', () => {
  const records = [{ date: '2026-12-01' }, { date: '2026-12-31' }, { date: '2026-11-30' }];
  assert.equal(countInMonth(records, '2026-12'), 2);
  assert.equal(countInMonth(records, '2027-01'), 0);
});

test('絵は 0・1・3・5・8回で育つ', () => {
  const stages = [0, 1, 2, 3, 4, 5, 7, 8, 50].map(growthStage);
  assert.deepEqual(stages, [0, 1, 1, 2, 2, 3, 3, 4, 4]);
});

test('絵の下の言葉は、次の段階まであと何回かを出す', () => {
  assert.equal(growthMessage('animal', 0), '今月 0回・あと1回でおきる');
  assert.equal(growthMessage('animal', 4), '今月 4回・あと1回でハート');
  assert.equal(growthMessage('animal', 10), '今月 10回・仲間がそろいました');
  assert.equal(growthMessage('flower', 4), '今月 4回・あと1回でつぼみ');
  assert.equal(growthMessage('flower', 10), '今月 10回・花が咲きました');
});

test('状態の言葉は、緑・黄・赤で変わる。記録がなければ出さない', () => {
  assert.equal(sinceWord('green'), '順調');
  assert.equal(sinceWord('yellow'), 'そろそろ');
  assert.equal(sinceWord('red'), '久しぶり');
  assert.equal(sinceWord('none'), '');
});

test('学びの出どころの札', () => {
  const data = {
    readings: [{ date: '2026-12-01', title: '本の名前' }, { date: '2026-12-02', title: '' }],
    customItems: [{ id: 'c', name: '英語' }],
  };
  const from = (source, date = '2026-12-01') => learningFrom(data, { source, date });
  assert.equal(from('reading'), '読書『本の名前』');
  assert.equal(from('reading', '2026-12-02'), '読書'); // タイトルがない日
  assert.equal(from('workout'), '運動');
  assert.equal(from('c'), '英語');
  assert.equal(from(''), '');
  assert.equal(from(undefined), ''); // 前からある学び
  assert.equal(from('消した項目のid'), '');
});

test('過去の学びは、同じものを含めず5件まで選ぶ', () => {
  const list = Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, date: '2026-01-01' }));
  const picked = pickPastLearnings(list, '2026-02-01');
  assert.equal(picked.length, 5);
  assert.equal(new Set(picked).size, 5);
});

test('項目のタブは、選んでいたものがなくなったら先頭にする', () => {
  assert.equal(pickTab(['reading', 'workout'], 'workout'), 'workout');
  assert.equal(pickTab(['workout'], 'reading'), 'workout');
  assert.equal(pickTab([], 'reading'), null);
});

test('学びの一覧は、新しい順に月ごとにまとめる', () => {
  const items = [{ date: '2026-11-19' }, { date: '2027-01-02' }, { date: '2026-11-27' }];
  assert.deepEqual(groupByMonth(items), [
    { month: '2027-01', items: [{ date: '2027-01-02' }] },
    { month: '2026-11', items: [{ date: '2026-11-27' }, { date: '2026-11-19' }] },
  ]);
});

test('直近7日は古い順に並び、記録した日だけ done になる。月や年もまたぐ', () => {
  const records = [{ date: '2026-12-28' }, { date: '2027-01-02' }, { date: '2026-12-20' }];
  const days = recentDays(records, '2027-01-02');
  assert.deepEqual(days.map((day) => day.date), [
    '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02',
  ]);
  assert.deepEqual(days.map((day) => day.done), [false, true, false, false, false, false, true]);
});

test('過去の学びは新しい日付順に並ぶ', () => {
  const list = ['2026-12-03', '2026-12-29', '2026-11-15', '2026-12-10', '2026-12-30'].map((date) => ({ id: date, date }));
  const dates = pickPastLearnings(list, '2026-12-30').map((item) => item.date);
  assert.deepEqual(dates, ['2026-12-30', '2026-12-29', '2026-12-10', '2026-12-03', '2026-11-15']);
});
