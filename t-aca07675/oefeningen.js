// Schema's en tekeningen. Pas hier oefeningen, sets of uitleg aan.
// t: soort invoer (kg = kg + herhalingen, reps, sec, min, m = kg + meters)
// p: poses. s=schouder h=heup a/b=handen f/g=voeten (e/d=vaste elleboog, k=hoofd, w=gewicht)
const W = {
  warm: { naam: 'Warming-up', oef: ['roei', 'pullapart', 'armcirkel'] },
  A: { naam: 'Kracht A', sub: 'Kracht: trekken, duwen en dragen', oef: ['row', 'lat', 'bench', 'landmine', 'facepull', 'carry'] },
  B: { naam: 'Kracht B', sub: 'Explosief, schouders en onderarmen', oef: ['gooi', 'chop', 'cablerow', 'pushup', 'rotatie', 'pols', 'reverse'] },
  // ':1' achter een oefening kiest vast de kettlebellversie
  warmkort: { naam: 'Warming-up', oef: ['pullapart', 'armcirkel'] },
  warmkb: { naam: 'Warming-up', oef: ['armcirkel', 'hinge'] },
  K1: { naam: 'Kettlebell 1', sub: 'Hele lichaam: squat, trekken en duwen', oef: ['squat', 'row:1', 'bench:1', 'gooi:1', 'chop:1'] },
  K2: { naam: 'Kettlebell 2', sub: 'Benen, schouders en romp', oef: ['lunge', 'landmine:1', 'rdl', 'carry:1', 'twist'] },
  K3: { naam: 'Kettlebell 3', sub: 'Explosief en bovenlichaam', oef: ['cleanpress', 'gooi:1', 'row:1', 'pushup', 'pullover'] },
  buikA: { naam: 'Buik A', oef: ['cablecrunch', 'kneeraise', 'plank'] },
  buikB: { naam: 'Buik B', oef: ['crunchmachine', 'pallof', 'deadbug'] },
};
// Voor trainingen op tijd: per soort de oefeningen waaruit de app kiest
const TIJDEN = [30, 45, 60, 75, 90];
for (const t of TIJDEN) W['T' + t] = { naam: t + ' minuten', oef: [] };
const KEUZE = {
  gym: { explosief: ['gooi'], trek: ['row', 'lat', 'cablerow'], duw: ['bench', 'landmine', 'pushup'], benen: ['squat', 'rdl', 'lunge'],
    schouder: ['facepull', 'rotatie'], drager: ['carry'], arm: ['pols', 'reverse'], romp: ['chop', 'pallof', 'cablecrunch', 'deadbug', 'kneeraise', 'plank', 'crunchmachine'] },
  kb: { explosief: ['gooi:1', 'cleanpress'], trek: ['row:1', 'pullover'], duw: ['bench:1', 'landmine:1', 'pushup'], benen: ['squat', 'rdl', 'lunge'],
    drager: ['carry:1'], arm: ['reverse:1', 'pols:1'], romp: ['twist', 'chop:1', 'deadbug', 'plank'] },
};
// Belangrijkste eerst: bij weinig tijd valt de achterkant af
const PLEKKEN = ['explosief', 'trek', 'duw', 'benen', 'romp', 'trek', 'schouder', 'duw', 'romp', 'benen', 'drager', 'arm', 'trek', 'duw', 'romp', 'arm', 'schouder', 'benen', 'romp', 'explosief'];
const VOLGORDE = ['explosief', 'trek', 'duw', 'benen', 'schouder', 'drager', 'arm', 'romp'];
const sta = { s: [98, 50], h: [98, 92], f: [111, 138], g: [85, 138] };
const voet = { f: [105, 138], g: [95, 138] };
const buk = { h: [82, 93], s: [121, 82], ...voet };
const zit = { h: [84, 106], f: [118, 138], g: [112, 138] };
const O = {
  roei: { sets: 1, lo: 5, hi: 5, t: 'min', rust: 0, v: [
    { naam: 'Roeien of crosstrainer', tip: 'Rustig tempo, je moet nog kunnen praten.', zoek: 'roeimachine techniek',
      p: [{ h: [104, 118], s: [114, 78], a: [146, 92], f: [130, 116] }, { h: [84, 118], s: [74, 78], a: [94, 92], f: [130, 116] }], x: ['kabel 176 96', 'lijn 50 126 180 126'] }] },
  pullapart: { sets: 2, lo: 15, hi: 15, t: 'reps', rust: 30, v: [
    { naam: 'Band pull-aparts', tip: 'Armen gestrekt. Trek de band uit elkaar en knijp je schouderbladen samen.', zoek: 'band pull apart',
      p: [{ ...sta, a: [116, 58], b: [80, 58], e: [116, 66], d: [80, 66] }, { ...sta, a: [136, 50], b: [60, 50] }], x: ['band'] }] },
  armcirkel: { sets: 1, lo: 10, hi: 10, t: 'reps', per: 'per kant', rust: 0, v: [
    { naam: 'Armcirkels en borstrotaties', tip: 'Eerst 10 cirkels per kant, daarna 10 keer rustig draaien vanuit je bovenrug.', zoek: 'arm circles thoracic rotation warm up',
      p: [[0, -9], [9, 0], [0, 9], [-9, 0]].map(([x, y]) => ({ ...sta, a: [128 + x, 48 + y], b: [68 - x, 48 + y] })) }] },
  row: { sets: 3, lo: 8, hi: 10, t: 'kg', per: 'per arm', rust: 75, v: [
    { naam: 'Dumbbell row', tip: 'Rug recht. Trek je elleboog langs je lijf naar je heup.', zoek: 'one arm dumbbell row',
      p: [{ h: [82, 91], s: [123, 84], a: [123, 121], b: [138, 108], f: [90, 138], g: [58, 106] }, { h: [82, 91], s: [123, 84], a: [107, 97], b: [138, 108], f: [90, 138], g: [58, 106] }], x: ['bank 50 154 109', 'db a'] },
    { naam: 'Kettlebell row', kg: 14, tip: 'Rug recht, vrije hand op je voorste been. Trek je elleboog naar je heup.', zoek: 'one arm kettlebell row',
      p: [{ h: [82, 93], s: [121, 80], a: [118, 116], b: [104, 110], f: [101, 138], g: [64, 138] }, { h: [82, 93], s: [121, 80], a: [104, 92], b: [104, 110], f: [101, 138], g: [64, 138] }], x: ['kb a'] }] },
  lat: { sets: 3, lo: 8, hi: 10, t: 'kg', rust: 75, v: [
    { naam: 'Lat pulldown', tip: 'Trek de stang naar je bovenborst. Schouders laag, niet achterover zwaaien.', zoek: 'lat pulldown',
      p: [{ ...zit, s: [84, 64], a: [98, 29] }, { ...zit, s: [80, 65], a: [100, 62] }], x: ['bank 66 104 111', 'kabel 98 4', 'stang'] },
    { naam: 'Pull-ups met band', t: 'reps', tip: 'Zet een voet of knie in de band. Trek je borst naar de stang en zak langzaam.', zoek: 'band assisted pull up',
      p: [{ s: [98, 54], h: [98, 96], a: [106, 17], f: [84, 134], g: [82, 130] }, { s: [94, 30], h: [94, 72], a: [106, 17], f: [80, 110], g: [78, 106], k: [98, 14] }], x: ['lijn 60 16 150 16'] }] },
  bench: { sets: 3, lo: 8, hi: 10, t: 'kg', rust: 90, v: [
    { naam: 'Bankdrukken met dumbbells', tip: 'Vlak of licht schuin. Schouderbladen in de bank, ellebogen niet wijd.', zoek: 'dumbbell bench press',
      p: [{ s: [70, 92], h: [112, 94], a: [72, 55], f: [136, 138] }, { s: [70, 92], h: [112, 94], a: [78, 82], f: [136, 138] }], x: ['bank 46 122 102', 'db a'] },
    { naam: 'Kettlebell floor press', kg: 14, tip: 'Laat je bovenarm rustig de vloer raken en duw weer uit.', zoek: 'kettlebell floor press',
      p: [{ s: [70, 128], h: [112, 130], a: [72, 91], f: [144, 138] }, { s: [70, 128], h: [112, 130], a: [84, 114], f: [144, 138] }], x: ['kbop a'] }] },
  landmine: { sets: 3, lo: 8, hi: 8, t: 'kg', per: 'per arm', rust: 75, v: [
    { naam: 'Landmine press', tip: 'Duw schuin naar voren en omhoog. Buik aangespannen, niet hol trekken.', zoek: 'single arm landmine press',
      p: [{ ...sta, a: [114, 56] }, { ...sta, s: [101, 50], a: [130, 27] }], x: ['stok 188 138'] },
    { naam: 'Half-kneeling kettlebell press', kg: 10, tip: 'Eén knie op de grond. Bil aanspannen en recht omhoog duwen.', zoek: 'half kneeling kettlebell press',
      p: [{ s: [96, 66], h: [96, 108], a: [110, 62], f: [122, 138], g: [70, 138] }, { s: [96, 66], h: [96, 108], a: [101, 29], f: [122, 138], g: [70, 138] }], x: ['kbop a'] }] },
  facepull: { sets: 3, lo: 12, hi: 15, t: 'kg', rust: 60, v: [
    { naam: 'Face pulls', tip: 'Trek het touw naar je gezicht, ellebogen hoog. Licht en gecontroleerd.', zoek: 'cable face pull',
      p: [{ ...sta, a: [134, 42], bend: 1 }, { ...sta, a: [114, 38], bend: 1 }], x: ['kabel 184 38'] },
    { naam: 'Face pulls met band', t: 'reps', tip: 'Band op ooghoogte vastmaken. Ellebogen hoog, even vasthouden.', zoek: 'band face pull',
      p: [{ ...sta, a: [134, 42], bend: 1 }, { ...sta, a: [114, 38], bend: 1 }], x: ['kabel 184 38'] }] },
  carry: { sets: 3, lo: 30, hi: 40, t: 'm', rust: 75, v: [
    { naam: "Farmer's carry", tip: 'Loop rechtop met kleine passen. Schouders laag, zware dumbbells.', zoek: 'farmers carry dumbbell',
      p: [{ ...sta, a: [104, 86], b: [92, 86], f: [118, 138], g: [78, 138] }, { ...sta, a: [104, 86], b: [92, 86], f: [78, 138], g: [118, 138] }], x: ['db a', 'db b'] },
    { naam: "Farmer's carry kettlebell", kg: 14, tip: 'Met één kettlebell: blijf rechtop, hang niet naar één kant. Wissel van arm.', zoek: 'suitcase carry kettlebell',
      p: [{ ...sta, a: [102, 86], f: [118, 138], g: [78, 138] }, { ...sta, a: [102, 86], f: [78, 138], g: [118, 138] }], x: ['kb a'] }] },
  gooi: { sets: 4, lo: 5, hi: 5, t: 'kg', per: 'per kant', rust: 120, v: [
    { naam: 'Medicijnbal rotatiegooi', kg: 3, tip: 'Bal van 3 tot 5 kg. Draai vanuit je heup, zoals bij een swing, en gooi hard tegen de muur.', zoek: 'medicine ball rotational throw baseball',
      p: [{ ...sta, s: [92, 51], a: [72, 82], f: [118, 138], g: [76, 138] }, { ...sta, s: [104, 51], h: [100, 92], a: [138, 64], f: [118, 138], g: [80, 138] }], x: ['bal', 'lijn 182 20 182 138'] },
    { naam: 'Kettlebell swing', lo: 12, hi: 12, per: '', kg: 14, tip: 'Kracht komt uit je heupen, niet uit je armen. Rug recht.', zoek: 'kettlebell swing',
      p: [{ h: [82, 92], s: [118, 72], a: [92, 100], f: [104, 138], g: [96, 138] }, { ...sta, a: [135, 54] }], x: ['kbv a'] }] },
  chop: { sets: 3, lo: 10, hi: 10, t: 'kg', per: 'per kant', rust: 60, v: [
    { naam: 'Cable woodchop', tip: 'Van hoog naar laag. Armen bijna gestrekt, draai met je romp en heup mee.', zoek: 'high to low cable woodchop',
      p: [{ ...sta, s: [102, 50], a: [130, 25], f: [116, 138], g: [80, 138] }, { ...sta, s: [94, 52], a: [76, 84], f: [116, 138], g: [80, 138] }], x: ['kabel 186 8'] },
    { naam: 'Kettlebell halo', kg: 10, tip: 'Draai de kettlebell dicht om je hoofd. Ribben laag, romp stil.', zoek: 'kettlebell halo',
      p: [{ ...sta, a: [116, 40], b: [112, 42] }, { ...sta, a: [100, 26], b: [96, 26] }, { ...sta, a: [80, 40], b: [84, 42] }, { ...sta, a: [98, 46], b: [94, 46] }], x: ['kbop a'] }] },
  cablerow: { sets: 3, lo: 10, hi: 10, t: 'kg', rust: 75, v: [
    { naam: 'Seated cable row', tip: 'Borst vooruit. Trek naar je navel en knijp je schouderbladen samen.', zoek: 'seated cable row',
      p: [{ h: [78, 112], s: [84, 70], a: [118, 86], f: [124, 116] }, { h: [78, 112], s: [76, 70], a: [92, 92], f: [124, 116] }], x: ['bank 56 100 118', 'kabel 184 90', 'lijn 128 102 128 126'] },
    { naam: 'Kettlebell gorilla row', kg: 14, tip: 'Brede stand, rug recht. Trek om en om; de andere hand duwt op de tweede kettlebell.', zoek: 'gorilla row kettlebell',
      p: [0, 1, 0, 2].map(i => ({ h: [80, 88], s: [118, 78], a: i == 1 ? [100, 88] : [112, 115], b: i == 2 ? [106, 90] : [130, 114], f: [94, 138], g: [80, 138] })), x: ['kb a', 'kb b'] }] },
  pushup: { sets: 3, lo: 8, hi: 20, doel: 'max', t: 'reps', rust: 75, v: [
    { naam: 'Push-ups', tip: 'Stop als je nog 2 goede herhalingen over hebt. Lijf in één rechte lijn.', zoek: 'push up techniek',
      p: [{ s: [130, 101], h: [90, 113], a: [134, 137], f: [46, 136] }, { s: [135, 121], h: [94, 126], a: [134, 137], f: [46, 136] }] }] },
  rotatie: { sets: 2, lo: 15, hi: 15, t: 'kg', per: 'per arm', rust: 60, v: [
    { naam: 'Externe rotatie', tip: 'Licht gewicht. Elleboog tegen je zij, draai je onderarm rustig naar buiten.', zoek: 'cable external rotation shoulder',
      p: [{ ...sta, e: [110, 68], a: [93, 72] }, { ...sta, e: [110, 68], a: [128, 64] }], x: ['kabel 16 72'] },
    { naam: 'Externe rotatie, zijlig', tip: 'Lichte dumbbell. Elleboog op je zij, onderarm rustig omhoog draaien.', zoek: 'side lying external rotation dumbbell',
      p: [{ s: [70, 122], h: [112, 126], e: [87, 114], a: [98, 128], f: [158, 134] }, { s: [70, 122], h: [112, 126], e: [87, 114], a: [94, 96], f: [158, 134] }], x: ['db a'] }] },
  pols: { sets: 2, lo: 15, hi: 15, t: 'kg', rust: 60, v: [
    { naam: 'Pols curls', tip: 'Onderarm op je bovenbeen, handpalm omhoog. Beweeg alleen je pols.', zoek: 'seated dumbbell wrist curl',
      p: [{ ...zit, s: [86, 65], e: [92, 86], a: [110, 92], w: [118, 102] }, { ...zit, s: [86, 65], e: [92, 86], a: [110, 92], w: [118, 82] }], x: ['bank 66 100 111', 'db w'] },
    { naam: 'Pols curls kettlebell', kg: 10, tip: 'Onderarm op je bovenbeen, handpalm omhoog. Beweeg alleen je pols.', zoek: 'kettlebell wrist curl',
      p: [{ ...zit, s: [86, 65], e: [92, 86], a: [110, 92], w: [118, 100] }, { ...zit, s: [86, 65], e: [92, 86], a: [110, 92], w: [118, 82] }], x: ['bank 66 100 111', 'kb w'] }] },
  reverse: { sets: 2, lo: 15, hi: 15, t: 'kg', rust: 60, v: [
    { naam: 'Reverse curls', tip: 'Handpalmen naar beneden, polsen recht, ellebogen stil langs je lijf.', zoek: 'reverse curl dumbbell',
      p: [{ ...sta, e: [96, 69], a: [104, 86] }, { ...sta, e: [96, 69], a: [111, 57] }], x: ['db a'] },
    { naam: 'Reverse curls kettlebell', kg: 10, tip: 'Handpalmen naar beneden, polsen recht, ellebogen stil langs je lijf.', zoek: 'kettlebell reverse curl',
      p: [{ ...sta, e: [96, 69], a: [104, 86] }, { ...sta, e: [96, 69], a: [111, 57] }], x: ['kb a'] }] },
  hinge: { sets: 1, lo: 10, hi: 10, t: 'reps', rust: 0, v: [
    { naam: 'Heupscharnier zonder gewicht', tip: 'Duw je heupen naar achteren met een rechte rug en kom weer omhoog.', zoek: 'hip hinge exercise',
      p: [{ ...sta, ...voet, a: [106, 87] }, { ...buk, a: [100, 100] }] }] },
  squat: { sets: 3, lo: 8, hi: 12, t: 'kg', rust: 90, v: [
    { naam: 'Goblet squat', kg: 14, tip: 'Kettlebell tegen je borst. Zak tussen je heupen, borst omhoog, hele voet op de grond. Een dumbbell kan ook.', zoek: 'kettlebell goblet squat',
      p: [{ ...sta, ...voet, a: [113, 54] }, { h: [78, 114], s: [95, 76], ...voet, a: [111, 80] }], x: ['kb a'] }] },
  lunge: { sets: 3, lo: 8, hi: 8, t: 'kg', per: 'per been', rust: 90, v: [
    { naam: 'Reverse lunge', kg: 10, tip: 'Stap naar achteren en zak recht naar beneden. Duw jezelf omhoog met je voorste been. Een dumbbell kan ook.', zoek: 'kettlebell goblet reverse lunge',
      p: [{ ...sta, ...voet, a: [113, 54] }, { h: [92, 108], s: [94, 66], f: [116, 138], g: [66, 137], a: [109, 70] }], x: ['kb a'] }] },
  rdl: { sets: 3, lo: 10, hi: 12, t: 'kg', rust: 90, v: [
    { naam: 'Romanian deadlift', kg: 14, tip: 'Duw je heupen naar achteren, knieën licht gebogen. Gewicht dicht langs je benen, rug recht. Een dumbbell kan ook.', zoek: 'kettlebell romanian deadlift',
      p: [{ ...sta, ...voet, a: [108, 86] }, { ...buk, a: [116, 116] }], x: ['kb a'] }] },
  cleanpress: { sets: 3, lo: 6, hi: 6, t: 'kg', per: 'per arm', rust: 120, v: [
    { naam: 'Clean en press', kg: 10, tip: 'Haal de kettlebell met je heupen naar je schouder en duw hem recht omhoog. Laat hem dicht langs je lijf komen.', zoek: 'single arm kettlebell clean and press',
      p: [{ ...buk, a: [110, 116] }, { ...sta, ...voet, a: [112, 44] }, { ...sta, ...voet, a: [102, 24] }, { ...sta, ...voet, a: [112, 44] }], x: ['kbv a'] }] },
  twist: { sets: 3, lo: 10, hi: 10, t: 'kg', per: 'per kant', rust: 60, v: [
    { naam: 'Russian twist', kg: 10, tip: 'Leun iets achterover en draai vanuit je borst van links naar rechts. Rug lang, hakken op de grond.', zoek: 'kettlebell russian twist',
      p: [{ h: [84, 131], s: [66, 95], f: [124, 138], a: [100, 98] }, { h: [84, 131], s: [66, 95], f: [124, 138], a: [80, 113] }], x: ['kb a'] }] },
  pullover: { sets: 3, lo: 10, hi: 10, t: 'kg', rust: 60, v: [
    { naam: 'Kettlebell pullover', kg: 10, tip: 'Laat de kettlebell met bijna gestrekte armen achter je hoofd zakken. Onderrug blijft op de grond.', zoek: 'kettlebell pullover floor',
      p: [{ s: [70, 128], h: [112, 130], a: [74, 91], f: [144, 138] }, { s: [70, 128], h: [112, 130], a: [38, 109], f: [144, 138] }], x: ['kbv a'] }] },
  cablecrunch: { sets: 3, lo: 10, hi: 15, t: 'kg', rust: 60, v: [
    { naam: 'Cable crunch', tip: 'Rol je bovenlijf op en trek niet met je armen.', zoek: 'kneeling cable crunch',
      p: [{ h: [90, 110], s: [98, 69], a: [116, 54], f: [64, 137] }, { h: [90, 110], s: [120, 86], a: [140, 96], k: [135, 99], f: [64, 137] }], x: ['kabel 150 4'] }] },
  kneeraise: { sets: 3, lo: 8, hi: 12, t: 'reps', rust: 60, v: [
    { naam: 'Knee raise in kapiteinsstoel', tip: 'Kantel je bekken omhoog en zwaai niet. Zwaarder: benen meer strekken.', zoek: "captain's chair knee raise",
      p: [{ s: [92, 46], h: [92, 88], e: [94, 65], a: [112, 63], f: [94, 134] }, { s: [92, 46], h: [94, 87], e: [94, 65], a: [112, 63], f: [120, 104] }], x: ['lijn 80 34 80 138', 'lijn 80 71 118 71'] }] },
  plank: { sets: 3, lo: 20, hi: 45, t: 'sec', rust: 45, v: [
    { naam: 'Plank', tip: 'Span je billen en buik aan. Hou je lijf recht en adem door.', zoek: 'plank techniek',
      p: [{ s: [130, 112], h: [90, 120], e: [130, 132], a: [149, 135], f: [44, 136] }, { s: [130, 111], h: [90, 118], e: [130, 132], a: [149, 135], f: [44, 136] }] }] },
  crunchmachine: { sets: 3, lo: 10, hi: 15, t: 'kg', rust: 60, v: [
    { naam: 'Crunchmachine', tip: 'Rol je borst naar je bekken. Laat het gewicht langzaam zakken.', zoek: 'ab crunch machine',
      p: [{ ...zit, s: [80, 65], a: [98, 46] }, { ...zit, s: [106, 72], a: [128, 66], k: [120, 82] }], x: ['bank 64 104 112', 'lijn 66 56 66 112', 'kabel 60 28'] }] },
  pallof: { sets: 3, lo: 10, hi: 10, t: 'kg', per: 'per kant', rust: 45, v: [
    { naam: 'Pallof press', noot: 'Van bovenaf gezien', tip: 'De kabel komt van opzij. Duw recht naar voren en laat je romp niet meedraaien.', zoek: 'pallof press',
      p: [{ top: 1, a: [100, 82] }, { top: 1, a: [100, 56] }], x: ['kabel 14 78'] }] },
  deadbug: { sets: 3, lo: 8, hi: 8, t: 'reps', per: 'per kant', rust: 45, v: [
    { naam: 'Dead bug', tip: 'Hou je onderrug tegen de mat. Strek tegengestelde arm en been.', zoek: 'dead bug exercise',
      p: [0, 1, 0, 2].map(i => ({ s: [70, 128], h: [112, 130], a: i == 1 ? [36, 112] : [74, 91], b: i == 2 ? [36, 112] : [68, 91], f: i == 2 ? [159, 126] : [136, 106], g: i == 1 ? [159, 126] : [132, 104] })) }] },
};
