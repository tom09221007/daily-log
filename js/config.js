// あとで変えたくなりそうな数字は、ここに集める。
// 画面や計算のコードに数字を直接書くと、直す場所を探し回ることになるため。

// 〇日ぶりの色。green と yellow は「その日数まで」。yellow を超えると赤。
export const SINCE_LIMITS = {
  reading: { green: 6, yellow: 13 },
  workout: { green: 3, yellow: 6 }, // 運動（コード上の名前は workout）
};

// 書き出してからこの日数がたったら、バックアップを知らせる
export const BACKUP_REMIND_DAYS = 30;

// 「過去の学び」に選ぶのは、この日数以上前のもの
export const PAST_LEARNING_MIN_DAYS = 7;

// バックアップファイルの形の版番号。保存する項目を変えたら数字を上げる
export const SCHEMA_VERSION = 1;
