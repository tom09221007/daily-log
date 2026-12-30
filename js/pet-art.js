// 育つ絵の形。どの項目の欄にも置けるように、絵の中身を文字で作る。
// ここで作る文字は、すべてこのファイルに書いた決まった形だけ。
// 利用者が入力した文字は混ぜないので、HTMLとして入れても安全。
//
// 段階：0は寝ている（花は土）、1はしっぽ、2はボール遊び、3はハート、4は仲間

// 脚を動かすときは、胴と脚を1つの形のまま、足先の位置だけをずらす。
// f は前脚、r は後ろ脚のずれ。h は犬が鼻を下げるときの頭のずれ。
// フクロウの指のある足。脚の付け根（高さ top）から足先までの道順。s は足先のずれ
function owlFoot(x, s, top) {
  return `${x + s / 2} ${top}L${x + s} 99L${x - 7 + s} 101Q${x - 7 + s} 104 ${x - 3 + s} 103L${x + s} 102L${x + 1 + s} 104Q${x + 4 + s} 105 ${x + 4 + s} 102L${x + 9 + s} 103Q${x + 12 + s} 101 ${x + 8 + s} 99L${x + 6 + s} 98L${x + 6 + s / 2} ${top}`;
}

const SHAPES = {
  cat: {
    far: (f, r) => `M53 70L${57 + f / 2} 90L${56 + f} 99Q${56 + f} 102 ${59 + f} 102H${64 + f}Q${66 + f} 99 ${62 + f} 97L61 70ZM78 70L${73 + r / 2} 86L${76 + r} 99Q${76 + r} 102 ${79 + r} 102H${84 + r}Q${86 + r} 99 ${82 + r} 97L${81 + r / 2} 87L90 73Z`,
    body: (f, r) => `M14 36L16 24L18 14L27 24Q31 23 34 24L41 14Q44 22 42 30Q45 36 45 40Q52 46 64 46Q78 44 88 46Q99 48 99 60Q100 70 95 76L${93 + r / 2} 86L${97 + r} 99Q${99 + r} 102 ${95 + r} 102H${89 + r}L${85 + r / 2} 88L81 78Q77 73 73 72Q61 76 49 72L${48 + f / 2} 86L${48 + f} 99Q${49 + f} 102 ${45 + f} 102H${40 + f}Q${38 + f} 99 ${42 + f} 98L${40 + f / 2} 82Q35 70 33 56Q30 52 25 52Q13 52 10 44Q10 39 12 36Z`,
    tail: 'M93 50c13-5 8-20 13-32 3-7 9-4 8 2-4 13 5 35-16 43z',
    tailBase: '97px 52px',
    face: '<circle class="pet-eye" cx="22" cy="36" r="2.6"/>',
    sleep: '<g transform="translate(0 23)"><path d="M14 36L16 24L18 14L27 24Q31 23 34 24L41 14Q44 22 42 30Q45 36 45 40Q52 46 64 46Q78 44 88 46Q101 50 101 62Q101 74 92 78Q72 82 52 78Q38 72 33 56Q30 52 25 52Q13 52 10 44Q10 39 12 36Z"/><path class="pet-cut" d="M18 36q4 3 8 0"/></g><path d="M46 96Q40 95 34 97Q30 100 33 103H54Q56 99 52 96Z"/><path class="pet-cut" d="M76 100Q72 80 94 82"/><path d="M98 92C112 96 108 106 88 104L60 103Q56 100 60 97L90 97Q100 96 98 92Z"/>',
  },
  dog: {
    far: (f, r) => `M55 72L${59 + f / 2} 90L${58 + f} 99Q${58 + f} 102 ${61 + f} 102H${67 + f}Q${69 + f} 99 ${64 + f} 97L63 71ZM77 72L${72 + r / 2} 87L${75 + r} 99Q${75 + r} 102 ${78 + r} 102H${84 + r}Q${86 + r} 99 ${81 + r} 97L${81 + r / 2} 87L89 74Z`,
    body: (f, r, h = 0) => `M8 ${42 + h}Q8 ${36 + h} 14 ${35 + h}L25 ${32 + h}Q27 ${21 + h} 38 ${20 + h}Q47 ${20 + h} 50 ${28 + h / 2}L54 40Q60 46 74 46H90Q101 48 101 60Q101 69 96 74L${93 + r / 2} 86L${97 + r} 99Q${99 + r} 102 ${95 + r} 102H${88 + r}L${84 + r / 2} 88L79 75Q66 78 52 75L${51 + f / 2} 87L${51 + f} 99Q${52 + f} 102 ${48 + f} 102H${42 + f}Q${41 + f} 99 ${45 + f} 98L${44 + f / 2} 82Q37 72 37 ${58 + h / 3}Q33 ${53 + h} 27 ${52 + h}L15 ${50 + h}Q9 ${48 + h} 9 ${42 + h}Z`,
    tail: 'M94 49q12-6 12-22 3-6 7 0 4 22-13 35z',
    tailBase: '97px 49px',
    face: '<path d="M38 23q13-1 12 16-2 10-8 6-5-8-4-22z"/><circle class="pet-eye" cx="28" cy="34" r="2.6"/>',
    // ボール遊びのときに、鼻を下げる
    dips: true,
    sleep: '<g transform="translate(0 24)"><path d="M8 42q0-6 6-7l11-3q2-11 13-12 9 0 12 8l4 12q6 6 20 6h16q11 2 11 14 0 12-10 16Q74 80 52 77Q40 72 37 58q-4-5-10-6l-12-2q-6-2-6-8z"/><path d="M38 23q13-1 12 16-2 10-8 6-5-8-4-22z"/><path class="pet-cut" d="M24 34q4 3 8 0"/></g><path d="M56 90Q44 96 28 95Q20 96 21 100Q22 103 27 103H56Q64 100 62 93Z"/><path d="M102 92Q92 100 76 97L68 96Q63 98 65 103H98Q106 101 102 92Z"/><path class="pet-cut" d="M80 96Q76 78 98 80"/><path d="M103 86C114 86 120 94 122 103C112 104 102 100 100 96Z"/>',
  },
  horse: {
    far: (f, r) => `M58 72L${63 + f / 2} 88L${63 + f} 99Q${63 + f} 103 ${67 + f} 103H${71 + f}L${68 + f} 97L${68 + f / 2} 87L69 74ZM84 72L${79 + r / 2} 87L${82 + r} 99Q${82 + r} 103 ${86 + r} 103H${90 + r}L${87 + r} 97L${87 + r / 2} 87L96 72Z`,
    body: (f, r) => `M6 44L18 24Q20 20 24 19L27 8L31 18L37 11L37 22Q47 30 56 42Q66 48 80 45Q98 41 104 52Q108 61 101 71L${98 + r / 2} 85L${101 + r} 99Q${103 + r} 103 ${98 + r} 103H${93 + r}L${92 + r / 2} 87L86 74Q72 80 57 74L${55 + f / 2} 87L${55 + f} 99Q${56 + f} 103 ${52 + f} 103H${47 + f}L${49 + f} 98L${48 + f / 2} 86Q42 74 40 63Q37 50 30 43Q27 41 23 44L15 52Q9 56 6 52Q3 48 6 44Z`,
    tail: 'M100 49C116 46 122 66 117 92C110 86 108 76 108 68C106 62 103 59 99 59Z',
    tailBase: '101px 53px',
    face: '<path class="pet-cut" d="M33 21Q42 32 51 44"/><circle class="pet-eye" cx="21" cy="29" r="2.4"/>',
    // ハートのときは、跳ねる代わりに前脚を上げる
    rears: true,
    sleep: '<g transform="translate(0 25)"><path d="M6 44L18 24Q20 20 24 19L27 8L31 18L37 11L37 22Q47 30 56 42Q66 48 80 45Q98 41 104 52Q110 66 101 74Q82 80 58 76Q44 72 40 63Q37 50 30 43Q27 41 23 44L15 52Q9 56 6 52Q3 48 6 44Z"/><path class="pet-cut" d="M33 21Q42 32 51 44M17 30q4 3 8 0"/></g><path d="M104 82C118 82 123 94 119 103C110 104 102 101 100 96Z"/><path d="M58 90Q52 96 40 96L33 95Q28 97 29 103H56Q66 101 66 94Z"/><path d="M104 92Q94 100 78 97L70 96Q65 98 67 103H100Q108 101 104 92Z"/><path class="pet-cut" d="M82 96Q78 78 100 80"/>',
  },
  rabbit: {
    far: (f, r) => `M56 80L${58 + f / 2} 92L${57 + f} 99Q${58 + f} 102 ${61 + f} 102H${66 + f}Q${68 + f} 99 ${63 + f} 97L65 82ZM78 84L${82 + r} 99Q${82 + r} 102 ${86 + r} 102H${93 + r}L90 86Z`,
    body: (f, r) => `M10 56Q10 44 22 41Q18 24 22 8Q27 0 32 9Q37 24 34 40L38 41Q40 22 50 12Q57 8 57 17Q55 34 45 44Q49 48 50 54Q62 45 78 49Q101 55 100 76Q100 87 92 92L${92 + r} 97Q${98 + r} 102 ${90 + r} 102H${72 + r}Q${68 + r} 97 ${76 + r} 94L73 86Q63 89 54 83L${52 + f / 2} 91L${53 + f} 99Q${54 + f} 102 ${50 + f} 102H${42 + f}Q${39 + f} 99 ${44 + f} 97L${43 + f / 2} 86Q38 78 37 72Q28 73 20 69Q10 65 10 56Z`,
    tail: 'M97 64c8-7 18-2 16 6 5 7-4 14-11 9-8 3-12-8-5-15z',
    tailBase: '100px 72px',
    face: '<circle class="pet-eye" cx="23" cy="53" r="2.8"/>',
    sleep: '<g transform="translate(0 20)"><path d="M10 66Q10 53 24 50Q32 47 40 50Q52 34 74 36Q84 40 72 47Q64 51 54 54Q62 52 74 52Q102 56 104 70Q104 82 92 82H30Q10 80 10 66Z"/><path class="pet-cut" d="M20 63q4 3 8 0M42 53Q58 50 74 41"/><circle cx="105" cy="72" r="8"/></g>',
  },
  turtle: {
    far: (f, r) => `M50 80L${56 + f} 99Q${60 + f} 103 ${68 + f} 99L66 80ZM74 80L${68 + r} 99Q${72 + r} 103 ${80 + r} 99L90 80Z`,
    body: (f, r) => `M6 58Q6 46 19 46Q33 47 35 62L40 70Q42 40 70 38Q100 40 105 76Q105 84 98 84L${97 + r} 98Q${96 + r} 103 ${90 + r} 102H${82 + r}Q${79 + r} 99 ${82 + r} 95L80 85H62L${55 + f} 98Q${54 + f} 103 ${48 + f} 102H${40 + f}Q${37 + f} 99 ${41 + f} 95L43 84Q34 84 32 78L22 70Q6 70 6 58Z`,
    tail: 'M102 76l15 5-15 5z',
    tailBase: '103px 80px',
    // 甲羅の模様
    face: '<path class="pet-cut" d="M40 77Q72 72 104 77M55 46l7 13h19l7-13M62 59l-9 15M81 59l10 15"/><circle class="pet-eye" cx="17" cy="56" r="2.8"/>',
    sleep: '<g transform="translate(0 18)"><path d="M38 68Q42 40 70 38Q100 40 105 76Q106 84 96 84H34Q18 84 18 74Q20 64 38 68Z"/><path class="pet-cut" d="M36 77Q72 72 104 77M55 46l7 13h19l7-13M62 59l-9 15M81 59l10 15M22 74q4 3 8 0"/></g>',
  },
  owl: {
    far: (f) => `M68 80L${owlFoot(67, f, 80)}Z`,
    body: (f, r) => `M24 10Q36 16 44 18Q56 15 68 18Q78 15 90 8Q90 22 86 30Q94 42 94 58Q96 86 74 92L${owlFoot(64, r, 92)}L56 93L${owlFoot(42, f, 93)}Q22 84 22 58Q22 42 28 32Q22 22 24 10Z`,
    tail: 'M90 70Q108 72 112 88Q98 90 86 82Z',
    tailBase: '90px 76px',
    face: '<circle class="pet-eye" cx="41" cy="40" r="13"/><circle class="pet-eye" cx="69" cy="40" r="13"/><circle cx="42" cy="40" r="7"/><circle cx="68" cy="40" r="7"/><circle class="pet-eye" cx="39" cy="37" r="2.4"/><circle class="pet-eye" cx="65" cy="37" r="2.4"/><path class="pet-beak" d="M49 49L55 61L61 49Q55 46 49 49Z"/><path class="pet-cut" d="M44 68l5 5 5-5M58 68l5 5 5-5M51 78l5 5 5-5"/>',
    sleep: '<g transform="translate(0 16)"><path d="M28 24Q38 30 46 32Q56 29 66 32Q76 30 88 22Q88 34 85 42Q94 52 94 66Q92 86 58 88Q24 86 24 64Q24 50 30 44Q26 36 28 24Z"/><path class="pet-cut" d="M34 52q7 7 15 0M62 52q7 7 15 0"/><path class="pet-beak" d="M51 60L56 68L61 60Z"/></g>',
  },
};

// 脚の形を順に切り替える指定
function animatePath(shapes, seconds) {
  return `<animate attributeName="d" dur="${seconds}s" repeatCount="indefinite" values="${shapes.join(';')}"/>`;
}

// 起きている動物。mode は 'idle'（しっぽ）、'walk'（歩く）、'chase'（ボールを追う）、'still'（止まった絵）
function standing(shape, mode, moving) {
  const step = mode === 'walk' || mode === 'chase' ? 6 : 0;
  const seconds = mode === 'chase' ? 0.6 : 0.9;
  let farMove = '';
  let bodyMove = '';
  let faceMove = '';

  if (moving && step) {
    const order = [0, step, 0, -step, 0];
    farMove = animatePath(order.map((s) => shape.far(s, -s)), seconds);
    bodyMove = animatePath(order.map((s) => shape.body(-s, s)), seconds);
  }
  if (moving && mode === 'chase' && shape.dips) {
    // [前脚, 後ろ脚, 頭の下げ幅]
    const frames = [[0, 0, 0], [-6, 6, 0], [0, 0, 0], [6, -6, 0], [0, 0, 0], [-4, 4, 10], [0, 0, -3], [4, -4, 0], [0, 0, 0]];
    bodyMove = animatePath(frames.map(([f, r, h]) => shape.body(f, r, h)), 2.4);
    faceMove = `<animateTransform attributeName="transform" type="translate" dur="2.4s" repeatCount="indefinite" values="${frames.map((frame) => `0 ${frame[2]}`).join(';')}"/>`;
  }

  const tailClass = mode === 'still' ? '' : 'pet-tail';
  return `<path d="${shape.far(0, 0)}">${farMove}</path>`
    + `<g class="${tailClass}" style="transform-origin: ${shape.tailBase}"><path d="${shape.tail}"/></g>`
    + `<path d="${shape.body(0, 0)}">${bodyMove}</path>`
    + `<g>${faceMove}${shape.face}</g>`;
}

const HEART = 'M0 0c-6-4-10-8-10-12 0-6 8-7 10-2 2-5 10-4 10 2 0 4-4 8-10 12z';
const SLEEP_MARK = '<path class="pet-line thin" d="M62 28h9l-9 10h10M80 10h7l-7 8h8"/>';

function animalArt(shape, stage, moving) {
  if (stage === 0) return `<g class="pet-breathe">${shape.sleep}</g>${SLEEP_MARK}`;
  if (stage === 1) return standing(shape, 'idle', moving);
  if (stage === 2) {
    return `<g class="pet-chase">${standing(shape, 'chase', moving)}</g>`
      // 模様の線も一緒に弾むように、玉と同じまとまりに入れる
      + '<g class="pet-ball"><circle cx="-14" cy="94" r="8"/><path class="pet-cut" d="M-19.6 88.4q7 5.6 0 11.2M-8.4 88.4q-7 5.6 0 11.2"/></g>';
  }
  if (stage === 3) {
    const [first, second] = shape.rears ? [[70, 18], [-10, 16]] : [[62, 14], [10, 16]];
    return `<g class="${shape.rears ? 'pet-rear' : 'pet-hop'}">${standing(shape, 'idle', moving)}</g>`
      + `<g transform="translate(${first})"><path class="pet-heart" d="${HEART}"/></g>`
      + `<g transform="translate(${second}) scale(0.75)"><path class="pet-heart later" d="${HEART}"/></g>`;
  }
  // 仲間：大きさの違う3匹
  return `<g transform="translate(-26 30) scale(0.68)"><g class="pet-walk">${standing(shape, 'walk', moving)}</g></g>`
    + `<g transform="translate(46 46) scale(0.55)"><g class="pet-hop">${standing(shape, 'idle', moving)}</g></g>`
    + `<g transform="translate(22 70) scale(0.33)">${standing(shape, 'walk', moving)}</g>`;
}

// ---------- 花 ----------

const SOIL = '<path class="pet-line" d="M36 102h48M48 102q12-7 24 0"/>';
const SPROUT = '<path class="pet-line" d="M60 100V84"/><path d="M60 90q-13 0-15-12 13 0 15 12zM60 90q13 0 15-12-13 0-15 12z"/>';
const LEAVES = '<path class="pet-line" d="M60 86V62"/><path d="M60 80q-20 0-22-16 20 0 22 16zM60 76q20 0 22-16-20 0-22 16z"/>';
const BUD = '<path class="pet-line" d="M60 66V48"/><path d="M60 50C46 42 50 28 60 20C70 28 74 42 60 50Z"/><path d="M60 54q-12-2-13-14 6 6 13 6 7 0 13-6-1 12-13 14z"/>';
const BLOOM = '<path class="pet-line" d="M60 66V34"/><g transform="translate(60 27)"><circle cx="0" cy="-13" r="11.5"/><circle cx="12.4" cy="-4" r="11.5"/><circle cx="7.6" cy="10.5" r="11.5"/><circle cx="-7.6" cy="10.5" r="11.5"/><circle cx="-12.4" cy="-4" r="11.5"/><circle class="pet-eye" r="7.5"/><circle r="4"/></g>';
const WING = '<path class="pet-accent" d="M1 0C3-12 16-16 17-8C18-2 10 1 1 1C10 2 14 6 12 11C9 15 2 9 1 3Z"/>';
const BUTTERFLY = '<g transform="translate(98 20)"><g class="pet-fly"><g transform="rotate(-18)">'
  + `<g class="pet-flap">${WING}<g transform="scale(-1 1)">${WING}</g></g>`
  + '<path class="pet-line" d="M0-4v12"/><path class="pet-line thin" d="M0-5q-2-6-6-7M0-5q2-6 6-7"/></g></g></g>';

function flowerArt(stage) {
  const plants = ['', SPROUT, SPROUT + LEAVES, SPROUT + LEAVES + BUD, SPROUT + LEAVES + BLOOM];
  const butterfly = stage === 4 ? BUTTERFLY : '';
  return `${SOIL}<g class="pet-sway">${plants[stage]}</g>${butterfly}`;
}

// 欄に出す絵の中身。moving が false なら、脚の動きを入れない
export function petArt(petId, stage, moving) {
  if (petId === 'flower') return flowerArt(stage);
  return animalArt(SHAPES[petId], stage, moving);
}

// 設定の選ぶボタンに出す、止まった小さな絵
export function petIcon(petId) {
  if (petId === 'flower') return SOIL + SPROUT + LEAVES + BLOOM;
  return standing(SHAPES[petId], 'still', false);
}
