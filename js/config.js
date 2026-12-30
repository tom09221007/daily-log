// あとで変えたくなりそうな数字は、ここに集める。
// 画面や計算のコードに数字を直接書くと、直す場所を探し回ることになるため。

// 〇日ぶりの色。green と yellow は「その日数まで」。yellow を超えると赤。
export const SINCE_LIMITS = {
  reading: { green: 6, yellow: 13 },
  workout: { green: 3, yellow: 6 }, // 運動（コード上の名前は workout）
};

// 「〇日ぶり」の下に出す言葉。状態を色だけで伝えないために、緑・黄・赤ごとに変える
export const SINCE_WORDS = { green: '順調', yellow: 'そろそろ', red: '久しぶり' };

// 書き出してからこの日数がたったら、バックアップを知らせる
export const BACKUP_REMIND_DAYS = 30;

// 項目の欄に丸で並べる日数。右端が今日
export const RECENT_DAYS = 7;
// 「過去の学び」の1ページに出す件数
export const PAST_LEARNING_COUNT = 3;

// ---------- はんこの楽しみ ----------
// 何回に1回くらい、いつもと違うはんこが出るか
export const BONUS_STAMP_EVERY = 10;
// 出るはんこ。同じものを2回書くと、そのぶん出やすくなる（金の花丸はまれ）
export const BONUS_STAMPS = [
  { name: '花丸', style: 'flower' }, { name: '花丸', style: 'flower' },
  { name: 'よくできました', style: 'round' }, { name: 'よくできました', style: 'round' },
  { name: '大吉', style: 'round' }, { name: '大吉', style: 'round' },
  { name: 'えらい！', style: 'square' }, { name: 'えらい！', style: 'square' },
  { name: 'その調子', style: 'square' }, { name: 'その調子', style: 'square' },
  { name: '金の花丸', style: 'flower gold' },
];
// 節目の演出を出す回数（通算）。step の倍数で、max まで。gold は金色にする回
export const MILESTONE = { step: 10, max: 100, gold: [50, 100] };
// 紙吹雪の枚数
export const PETAL_COUNT = 28;
export const STAR_COUNT = 14;
export const HEART_COUNT = 6;
export const BALLOON_COUNT = 9;
export const CONFETTI_MILESTONE = 110;
export const CONFETTI_GOLD = 200;

// バックアップファイルの形の版番号。保存する項目を変えたら数字を上げる
export const SCHEMA_VERSION = 4;

// 1つの項目に置けるリンクの数。増えすぎると記録の欄が埋もれるため
export const MAX_LINKS_PER_ITEM = 5;

// ---------- 自分で追加する項目 ----------
// 追加できる数。月のカレンダーの3段目が2マスなので、2つまで
export const MAX_CUSTOM_ITEMS = 2;
export const MAX_NAME_LENGTH = 15;

// 選べる色。白い絵と白い文字が読める濃さにしている
export const ITEM_COLORS = {
  purple: { name: '紫', value: '#6b4fa0' },
  pink: { name: '桃色', value: '#a8456f' },
  teal: { name: '緑青色', value: '#17726a' },
  gray: { name: '灰色', value: '#5a6478' },
  gold:{name:'金色',value:'#8a6d00'}
};

// 選べる小さな絵（d は線の形）
export const ITEM_ICONS = {
  star: { name: '星', d: 'M12 3l2.7 6 6.3.6-4.8 4.3 1.4 6.4L12 17l-5.6 3.3 1.4-6.4L3 9.6 9.3 9z' },
  heart: { name: 'ハート', d: 'M12 20C5 15 3 11 4 8c1-4 6-4 8 0 2-4 7-4 8 0 1 3-1 7-8 12z' },
  music: { name: '音符', d: 'M9 18V5l11-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z' },
  drop: { name: 'しずく', d: 'M12 3q7 8 7 12a7 7 0 0 1-14 0q0-4 7-12z' },
  leaf: { name: '葉っぱ', d: 'M5 19Q4 5 20 4q0 16-15 15z M5 19l9-9' },
  moon: { name: '月', d: 'M14 3a9 9 0 1 0 7 13 8 8 0 0 1-7-13z' },
};

// ---------- 育つ絵 ----------
// 項目ごとの今月の記録がこの回数になると、絵が次の段階に育つ
export const GROWTH_STEPS = [0, 1, 3, 5, 8];

// 1つの項目で、1か月にこの回数記録すると、図鑑にまだいない1匹が届く
export const BOOK_COUNT = 8;

// 「あと〇回で△△」の呼び方と、いちばん育ったときの言葉
export const GROWTH_WORDS = {
  animal: { next: ['', 'おきる', 'ボール遊び', 'ハート', '仲間'], done: '仲間がそろいました' },
  flower: { next: ['', '芽', '葉', 'つぼみ', '花'], done: '花が咲きました' },
};

// 選べる絵。type は、上のどちらの呼び方を使うか
export const PET_CHOICES = {
  cat: { name: '猫', type: 'animal' },
  dog: { name: '犬', type: 'animal' },
  horse: { name: '馬', type: 'animal' },
  flower: { name: '花', type: 'flower' },
  // book: true の絵は、図鑑に届くまで選べない
  rabbit: { name: 'うさぎ', type: 'animal', book: true },
  turtle: { name: 'カメ', type: 'animal', book: true },
  owl: { name: 'フクロウ', type: 'animal', book: true },
  panda: { name: 'パンダ', type: 'animal', book: true },
  penguin: { name: 'ペンギン', type: 'animal', book: true },
  hedgehog: { name: 'ハリネズミ', type: 'animal', book: true },
};

export const BOOK_PETS = Object.keys(PET_CHOICES).filter((petId) => PET_CHOICES[petId].book);

// まだ選んでいないときの組み合わせ
export const DEFAULT_PETS = { reading: 'cat', workout: 'dog', custom1: 'horse', custom2: 'flower' };
