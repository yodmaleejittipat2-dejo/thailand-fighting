// The fight itself. Pure and deterministic: same state + same inputs = same result on
// every computer. Online play depends on this, so never use Math.random, Math.sin,
// Date or the screen in this file. Things to show or hear are only reported through ev().
const IN = { L: 1, R: 2, U: 4, D: 8, P: 16, K: 32, H: 64, S1: 128, S2: 256, S3: 512, T: 1024, X: 2048, B: 4096, V: 8192, Z: 16384 }, MASK = 16383, HOLD = 15 | 4096;
// a guard pressed just as the blow lands: nothing is lost and the attacker is left open. One press, one try. Z is set by the computer when a guard was not meant to be one of these.
const JUST = { win: 7, lock: 24, stun: 22, gain: 10 };
const ROUND_T = 60 * 60, WALL = 34, MAXD = 540;

// s startup, n active, r recovery, d damage, hs hit stun, bs block stun, kx push,
// box [x0,x1,y0,y1] in front of the fighter, lv m/l/h (guard height), ko launch [vx,vy], c chain level
const BASE = {
  jab: { a: 'jab', s: 4, n: 3, r: 8, d: 34, hs: 15, bs: 11, kx: 4, box: [10, 78, 92, 124], c: 1 },
  kick: { a: 'kick', s: 7, n: 4, r: 14, d: 58, hs: 18, bs: 13, kx: 5.4, box: [10, 92, 74, 116], c: 2 },
  heavy: { a: 'heavy', s: 10, n: 4, r: 18, d: 92, hs: 23, bs: 16, kx: 7, box: [6, 66, 80, 132], c: 3, vx: 3.6 },
  cjab: { a: 'cjab', s: 4, n: 3, r: 8, d: 30, hs: 14, bs: 10, kx: 4, box: [10, 76, 56, 88], c: 1, cr: 1 },
  ckick: { a: 'ckick', s: 6, n: 4, r: 12, d: 44, hs: 16, bs: 12, kx: 5, box: [10, 88, 0, 28], lv: 'l', c: 2, cr: 1 },
  sweep: { a: 'sweep', s: 9, n: 4, r: 22, d: 80, hs: 20, bs: 14, kx: 5, box: [6, 92, 0, 30], lv: 'l', c: 3, cr: 1, ko: [2.6, 5] },
  upper: { a: 'upper', s: 8, n: 6, r: 22, d: 88, hs: 20, bs: 15, kx: 4, box: [4, 54, 70, 176], c: 3, ko: [1.7, 10.4] },
  jpunch: { a: 'jpunch', s: 5, n: 9, r: 9, d: 56, hs: 17, bs: 12, kx: 4.4, box: [2, 58, 36, 92], lv: 'h', c: 1, air: 1 },
  jkick: { a: 'jkick', s: 7, n: 10, r: 9, d: 76, hs: 20, bs: 14, kx: 5.4, box: [0, 78, 40, 86], lv: 'h', c: 2, air: 1 },
  throw: { a: 'throw', s: 5, n: 2, r: 24, d: 120, c: 9, grab: 1 },
};
// skills any fighter can pick (three each) and ultimates (one each)
const SKILL = {
  shot: { a: 'cast', s: 13, n: 4, r: 21, d: 74, c: 4, shot: 'ball', chip: 1 },
  quake: { a: 'smash', s: 20, n: 5, r: 28, d: 116, hs: 26, bs: 20, kx: 7, box: [10, 108, 0, 90], c: 4, shot: 'quake', ko: [3, 7.5], chip: 1 },
  bomb: { a: 'toss', s: 15, n: 4, r: 22, d: 96, c: 4, shot: 'bomb', chip: 1 },
  lunge: { a: 'lunge', s: 11, n: 9, r: 20, d: 108, hs: 24, bs: 17, kx: 7, box: [0, 78, 60, 122], c: 4, vx: 11.5, ko: [3.6, 6], chip: 1 },
  knee: { a: 'knee', s: 9, n: 26, r: 13, d: 108, hs: 24, bs: 17, kx: 6, box: [0, 58, 56, 118], c: 4, vx: 7.4, vy: 6.6, fly: 1, ko: [3.4, 7], chip: 1 },
  rise: { a: 'rise2', s: 5, n: 14, r: 25, d: 122, hs: 24, bs: 16, kx: 4, box: [-6, 50, 60, 178], c: 4, vx: 2.4, vy: 10.4, fly: 1, inv: 9, ko: [2, 9.6], chip: 1 },
  spin: { a: 'spin', s: 6, n: 18, r: 22, d: 112, hs: 22, bs: 15, kx: 4, box: [-24, 62, 56, 158], c: 4, vx: 1.7, vy: 10.2, fly: 1, inv: 6, ko: [2, 9], chip: 1 },
  flip: { a: 'flip', s: 5, n: 15, r: 23, d: 116, hs: 23, bs: 15, kx: 4, box: [-10, 60, 40, 168], c: 4, vx: 3.4, vy: 10.6, fly: 1, inv: 7, ko: [2.4, 9.6], chip: 1 },
  roll: { a: 'roll', s: 8, n: 28, r: 14, d: 98, hs: 22, bs: 15, kx: 6, box: [-8, 40, 0, 74], c: 4, vx: 8, low: 1, cyc: 3, ko: [3, 6.4], chip: 1 },
  tornado: { a: 'tornado', s: 9, n: 30, r: 16, d: 44, hs: 20, bs: 13, kx: 2.2, box: [-30, 70, 60, 130], c: 4, vx: 4.6, keep: 1, multi: 10, cyc: 3, chip: 1 },
  tele: { a: 'tele', s: 22, n: 5, r: 20, d: 102, hs: 24, bs: 16, kx: 6, box: [0, 72, 40, 130], c: 4, warp: 11, ko: [3, 6.6], chip: 1 },
  parry: { a: 'parry', s: 3, n: 24, r: 17, d: 0, c: 4, parry: 1, cyc: 4 },
};
// moves that belong to special fighters: they call chess pieces in (see PIECE)
SKILL.knight = { a: 'knee', s: 13, n: 26, r: 22, d: 48, hs: 26, bs: 17, kx: 5, box: [0, 58, 56, 118], c: 4, vx: 7, vy: 6.4, fly: 1, ko: [3, 7.4], chip: 1, sum: ['knight', -46] };
SKILL.pawn = { a: 'cast', s: 13, n: 4, r: 21, d: 40, c: 4, shot: 'pawn', chip: 1 };
SKILL.castle = { a: 'tele', s: 24, n: 5, r: 26, d: 70, hs: 24, bs: 16, kx: 6, box: [0, 72, 40, 130], c: 4, warp: 11, ko: [3, 6.6], chip: 1, sum: ['rook', 26] };
// the healer's moves. Everything healed in a round shares one limit, HEALCAP.
const HEALCAP = 250;
SKILL.drink = { a: 'drink', s: 46, n: 3, r: 13, d: 0, c: 4, heal: 60, haste: 300, uses: 2 };
SKILL.takes = { a: 'takes', s: 8, n: 38, r: 16, d: 38, hs: 24, bs: 14, kx: 2, box: [0, 96, 56, 130], c: 4, vx: 4.4, keep: 1, multi: 13, cyc: 13, chip: 1, drain: .4 };
SKILL.muse = { a: 'muse', s: 7, n: 27, r: 24, d: 0, c: 4, absorb: 60 };
// The Rook: a costly bomb, a trade, and a wall that eats shots
const WALLCAP = 100;
SKILL.sac = { a: 'sac', s: 16, n: 4, r: 20, d: 90, c: 4, shot: 'rookbomb', cost: 25, chip: 1 };
SKILL.trade = { a: 'trade', s: 4, n: 18, r: 24, d: 0, c: 4, trade: 92 };
SKILL.wall = { a: 'wall', s: 14, n: 6, r: 14, d: 0, c: 4, sum: ['wall', 66] };
// Alion: a crystal horse he throws away, a saucer trip behind the opponent, and a dare
const DARECAP = 120, RAGE = 240;
SKILL.steed = { a: 'steed', s: 13, n: 24, r: 18, d: 0, c: 4, fly: 1, ride: 9.4, cost: 30 };
SKILL.saucer = { a: 'saucer', s: 33, n: 5, r: 24, d: 56, hs: 24, bs: 14, kx: 1.6, box: [0, 78, 60, 130], c: 4, warp: 24, away: 1, dizzy: 50, chip: 1 };
SKILL.dare = { a: 'dare', s: 5, n: 24, r: 22, d: 0, c: 4, dare: 84, sip: 40 };
const awayAt = m => Math.max(1, m.warp - 12), gone = p => { if (p.st !== 'atk') return false; const m = moveOf(p.id, p.mv); return !!m.away && p.t >= awayAt(m) && p.t < m.warp; };
// Nutri: clumsy luck, a deaf march with EGO over his head, and a red shadow of the opponent's own last skill
const EGOUP = 3, EGOHITS = 4, EGODMG = .04;
SKILL.flail = { a: 'flail', s: 11, n: 5, r: 21, d: 92, hs: 24, bs: 15, kx: 6, box: [0, 74, 30, 112], c: 4, chip: 1, var: [{ vx: 8.4, ko: [3.2, 6] }, { d: 88, box: [10, 112, 84, 128], kx: 8, hs: 27 }, { d: 82, box: [4, 90, 44, 112], ko: [1.8, 8.8] }] };
SKILL.ego = { a: 'ego', s: 36, n: 4, r: 21, d: 74, hs: 26, bs: 18, kx: 13, box: [6, 92, 56, 126], c: 4, arm: 1, march: 3.3, chip: 1 };
SKILL.copy = { a: 'copy', s: 17, n: 4, r: 19, d: 0, c: 4, copy: .8 };
// Phupha: a drone that reads the opponent, a run that ends behind them, a trap, and a gauge that wakes him up
const SPY = { calm: .95, awake: 1.15, tag: 1.2, most: 1.25, time: 360, tagged: 300, scan: 35, guard: 8, slip: 20, trap: 15, hit: 4 }, TRAP = { arm: 60, life: 420, r: 27, hold: 50 };
SKILL.scan = { a: 'scan', s: 15, n: 4, r: 15, d: 30, c: 4, shot: 'drone', chip: 1 };
SKILL.blitz = { a: 'blitz', s: 44, n: 4, r: 21, d: 94, hs: 25, bs: 17, kx: 5, box: [-96, 14, 40, 128], c: 4, run: 11.4, back: 1, ko: [3, 6.4], chip: 1 };
SKILL.trap = { a: 'trap', s: 15, n: 4, r: 9, d: 0, c: 4, trap: 1 };
// Mickey: a laugh nobody asked for, toy blocks out of the sky, and whatever is heavy and nearby. Annoy him and he boils over
const HEAT = { time: 420, hit: 7, blocked: 6, miss: 4, dmg: 1.12 }, BRICK = { warn: 30, fall: 10, stay: 190, gap: 12, x: [92, 150, 208] };
SKILL.joke = { a: 'joke', s: 18, n: 8, r: 30, d: 34, hs: 34, bs: 15, kx: 4, box: [4, 128, 20, 150], c: 4, chip: 1, sap: 10 };
SKILL.bricks = { a: 'bricks', s: 17, n: 4, r: 17, d: 0, c: 4, bricks: 1 };
SKILL.hurl = { a: 'hurl', s: 31, n: 4, r: 24, d: 74, c: 4, shot: 'chair', chip: 1, hurl: 1 };
// Garfild: a mask that reads repeats until it cracks, a thought planted without a sign, a clip run backwards, and an empty double
const VEIL = { crack: 260, bare: 600, read: .8, gain: 4, dmg: 1.1, hurt: 1.08, spd: 1.13 }, MIND = { life: 360, far: 270, walk: 42 }, TAPE = { step: 30, back: .5, most: 60, cap: 180 }, DECOY = { arm: 12, life: 300, fuse: 7, r: 92 };
SKILL.mind = { a: 'mind', s: 16, n: 4, r: 16, d: 0, c: 4, mind: 1 };
SKILL.rewind = { a: 'rewind', s: 17, n: 4, r: 14, d: 0, c: 4, tape: 1 };
SKILL.decoy = { a: 'decoy', s: 12, n: 4, r: 18, d: 0, c: 4, decoy: 1 };
// AK: the noisier the fight, the louder he gets. A shout that takes skills away, a run that ends at the wall, and three English words
const LOUD = { act: 3, skill: 9, big: 16, hit: 2, mid: 40, top: 80, reach: [130, 200, 290], dmg: [44, 60, 78], gag: [150, 180, 220] }, WORDS = { near: 230, wave: 34, go: 240, stop: 170, far: 320 };
SKILL.shh = { a: 'shh', s: 18, n: 6, r: 24, d: 0, c: 4, shh: 1, chip: 1 };
SKILL.boom = { a: 'boom', s: 15, n: 22, r: 24, d: 84, hs: 24, bs: 17, kx: 8, box: [-6, 66, 24, 116], c: 4, vx: 12, keep: 1, ram: 1, ko: [8.4, 4.6], chip: 1 };
SKILL.word = { a: 'word', s: 17, n: 4, r: 16, d: 0, c: 4, word: 1 };
// Nava: plays every bruise for the crowd, kicks a rattan ball that comes back, fishes people in, and builds things out of one chair
const DRAMA = { rest: 480, gain: 12, ko: [6.6, 5.8] }, BALL = { d: [54, 68, 86], v: [6.6, 8.2, 9.8], life: 420, near: 66 }, HOOK = { v: 14, far: 345, pull: 12, gap: 68, max: 34, fish: 26, cap: 130 }, GEAR = { plank: 360, spring: 420, sling: 190, shots: [44, 84, 124] };
SKILL.takraw = { a: 'takraw', s: 21, n: 4, r: 18, d: 0, c: 4, takraw: 1 };
SKILL.rod = { a: 'rod', s: 19, n: 70, r: 17, d: 0, c: 4, rod: 1 };
SKILL.fix = { a: 'fix', s: 27, n: 4, r: 13, d: 0, c: 4, fix: 1 };
// Dekdee: three clean cuts that keep bleeding, a needle in the neck from the front or (holding down) from behind, and a clear sheet nobody notices until they are in it
const BLEED = { time: 180, every: 30, d: 5 }, NEEDLE = { go: 8, v: 12, near: 106, slip: 20, far: 330 }, FILM = { at: 66, arm: 34, life: 540, h: 92, hold: 84, again: 34 };
SKILL.slash = { a: 'slash', s: 8, n: 30, r: 17, d: 34, hs: 24, bs: 14, kx: 1.8, box: [0, 94, 50, 132], c: 4, vx: 4.2, keep: 1, multi: 10, cyc: 10, chip: 1, bleed: 1 };
SKILL.needle = { a: 'needle', s: 26, n: 4, r: 20, d: 40, hs: 24, bs: 14, kx: .6, box: [0, 112, 60, 132], c: 4, needle: 1, dizzy: 62, slump: 1, chip: 1 };
SKILL.snare = { a: 'snare', s: 16, n: 4, r: 11, d: 0, c: 4, snare: 1 };
// Rian: a saw that grinds through a guard and leaves frost behind, a wire nobody sees until it pulls, and a cold mist he is never where you hit him in
const FROST = { saw: 150, mist: 14, slow: .7 }, WIRE = { v: 21, far: 285, pull: 20, gap: 78, max: 22, stun: 50, again: 20 }, MIST = { life: 300, r: 100, in: 20, t0: 100, go: 109, hit: 116, end: 138, d: 72 };
SKILL.saw = { a: 'saw', s: 15, n: 36, r: 20, d: 27, hs: 24, bs: 15, kx: 1.3, box: [0, 104, 44, 128], c: 4, vx: 3.9, keep: 1, multi: 9, cyc: 9, chip: 1, cp: .25, frost: FROST.saw, grind: 1 };
SKILL.wire = { a: 'wire', s: 15, n: 50, r: 15, d: 0, c: 4, wire: 1 };
SKILL.mist = { a: 'mist', s: 17, n: 4, r: 12, d: 0, c: 4, mist: 1 };
// Kru.Thon: says the truth to your face, through a flowered spittoon. each lesson that lands clears his own head, and a clear head hits harder
const SAGE = { hit: 30, beat: 7, wake: 45, soft: 180, more: 1.08, lost: 90 }, OWAT = { d: 66, big: 80 }, WAKE = { wait: 7, reach: 176, d: 70, big: 86 }, LECT = { at: [2, 11, 19, 27, 38], d: [20, 14, 20, 14, 30], big: 1.2, reach: 92, sap: 3 };
SKILL.preach = { a: 'preach', s: 16, n: 10, r: 20, d: 0, c: 4, preach: 1 };
SKILL.awaken = { a: 'awaken', s: 3, n: 30, r: 22, d: 0, c: 4, awaken: 1 };
SKILL.lecture = { a: 'lecture', s: 9, n: 44, r: 15, d: 0, c: 4, lecture: 1 };
// Silken: soft, quick and alone. never plays the same note twice: five different hits in a row and the next skill is bigger
const SILK = { notes: 5, slow: 84, slowbig: 140, quick: 5, hum: 240, humbig: 330, cap: 150 }, FLUR = { n: 8, more: 11, gap: 5, d: 10, last: 24 }, MIRA = { in_: 11, hit: 16, far: 300, d: 46, big: 64, inv: 20 }, HUMS = { every: 10, hp: 10, big: 15 };
SKILL.flurry = { a: 'flurry', s: 14, n: 42, r: 15, d: 0, c: 4, flurry: 1 };
SKILL.mirage = { a: 'mirage', s: 9, n: 22, r: 15, d: 0, c: 4, mirage: 1 };
SKILL.hums = { a: 'hums', s: 14, n: 60, r: 8, d: 0, c: 4, hums: 1 };
// Kain-9: says it straight. smoke gathers while he fights, and the next thing he does comes out of it
const SMOKE = { hit: 8, hard: 13, kalm: 30 }, RAP = { from: 72, v: 17, d: 54, big: 76 }, BOOM = { gap: 17, r: [92, 136], more: 34, d: [24, 44], big: 1.3 }, KALM = { wait: 9, d: 62, big: 84, reach: 190 }, SCARE = { life: 240, dmg: .85 };
SKILL.rap = { a: 'rap', s: 14, n: 12, r: 17, d: 0, c: 4, rap: 1 };
SKILL.boombap = { a: 'boombap', s: 13, n: 20, r: 15, d: 0, c: 4, boombap: 1 };
SKILL.kalm = { a: 'kalm', s: 3, n: 30, r: 20, d: 0, c: 4, kalm: 1 };
// PO.Surachai: whoever commands the three of them. what he says comes true, and the dome is nearly finished
const FUND = { hit: 9, hard: 15, curse: 16 }, VOW = { life: 300, reach: 360, back: 7, legs: 46, drain: 35, d: [0, 30, 26, 36] }, DOME = { fall: 32, stay: 30, d: 66, big: 1.3, w: 62, bigw: 92, pin: 40 }, MASTER = { life: 62, d: 56, at: 24, keys: [18, 23, 28, 33, 38], snake: 20 };
SKILL.curse = { a: 'curse', s: 22, n: 4, r: 18, d: 0, c: 4, curse: 1 };
SKILL.dome = { a: 'dome', s: 20, n: 4, r: 22, d: 0, c: 4, dome: 1 };
SKILL.callup = { a: 'callup', s: 17, n: 4, r: 22, d: 0, c: 4, callup: 1 };
// Kru.A: soft voice, real code, and a very large snake. hit him often enough and the soft voice stops
const PATIENCE = { hit: 11, hard: 19, time: 420, more: 1.25 }, LOOP = { near: -10, far: 176, high: 50, at: [8, 20, 32], more: [8, 20, 32, 44], d: 17, out: 42 }, SNAKE = { v: 6.6, life: 84, d: 38, bind: 46 };
SKILL.pyprint = { a: 'pyprint', s: 15, n: 4, r: 18, d: 0, c: 4, pyprint: 1 };
SKILL.pyloop = { a: 'pyloop', s: 20, n: 66, r: 18, d: 0, c: 4, pyloop: 1 };
SKILL.pysnake = { a: 'pysnake', s: 17, n: 4, r: 22, d: 0, c: 4, pysnake: 1 };
// Kru.Top: everybody sits up when he says so. kind until somebody is stubborn, and then not kind at all
const NAUGHTY = { same: 16, guard: 7, hitme: 4, strict: 300, dmg: 1.1, warm: 6, cap: 80, slow: 7 }, SETUP = { reach: 150, d: 24, pin: 40, ready: 420 }, TYPE = { n: 8, more: 12, gap: 5, fast: 4, d: 12, last: 20 }, REDO = { erase: 210, d: 56, big: 1.3, dizzy: 38 };
SKILL.setup = { a: 'setup', s: 19, n: 5, r: 20, d: 0, c: 4, setup: 1 };
SKILL.typing = { a: 'typing', s: 13, n: 49, r: 14, d: 0, c: 4, typing: 1 };
SKILL.redo = { a: 'redo', s: 15, n: 6, r: 22, d: 0, c: 4, redo: 1 };
// Kru.Don: turns blows aside with one hand, holds on to the arm that threw them, and gives the force back; loses like a teacher
const AURA = { deflect: 34, trap: 30, turn: 40, hit: 6, more: 1.5 }, STICK = { at: [7, 14, 21, 28], more: [7, 14, 21, 28, 35, 42], d: 17, push: 42, pin: 30, gap: 60 }, ECHO = { back: .4, palm: 40 };
SKILL.flow = { a: 'flow', s: 4, n: 30, r: 16, d: 0, c: 4, flow: 1 };
SKILL.stick = { a: 'stick', s: 13, n: 62, r: 16, d: 0, c: 4, stick: 1 };
SKILL.turn = { a: 'turn', s: 2, n: 13, r: 27, d: 0, c: 4, turn: 1 };
// Poom: never swings his arms, always has something sweet in his mouth, and holds on tight
const SUGAR = { spd: 1.12, run: 300, low: .9, crash: 120, hit: [9, 14] }, HUG = { v: 8.6, reach: 15, near: 76, tick: [5, 19, 33, 47], d: 21, out: 60, slam: 52, esc: 5 }, GUM = { v: 2.3, life: 235, y: 104, d: 30, stick: 72, glue: 240, walk: .5 }, STIFF = { v: 8.2, lean: 28, palm: 66 };
SKILL.hug = { a: 'hug', s: 16, n: 62, r: 20, d: 0, c: 4, hug: 1 };
SKILL.gum = { a: 'gum', s: 26, n: 4, r: 14, d: 0, c: 4, gum: 1 };
SKILL.stiff = { a: 'stiff', s: 44, n: 7, r: 19, d: 58, hs: 24, bs: 15, kx: 6, box: [0, 76, 50, 118], c: 4, chip: 1, stiff: 1 };
const HUMBLE = [0, 20, 34, 44, 58, 76, 96, 140, 166, 192]; // on one knee, looks up, rises, dusts off, salutes, bows, claps, offers a hand, hand on heart, at peace
const SHADESHOT = { chair: 'bomb', drone: 'ball', ball: 'ball', pawn: 'ball', quake: 'quake', bomb: 'bomb', rookbomb: 'bomb' };
const running = p => p.st === 'atk' && ((!!moveOf(p.id, p.mv).run && p.t >= 9) || blacking(p));
// rest after each skill, in ticks (60 = one second): the stronger the move, the longer the wait.
// Using one skill also holds the other two for a moment, so 1-2-3 cannot be mashed in a row.
const REST = { shot: 100, quake: 210, bomb: 190, lunge: 190, knee: 180, rise: 180, spin: 190, flip: 190, roll: 180, tornado: 240, tele: 260, parry: 180, knight: 270, pawn: 220, castle: 320, drink: 600, takes: 260, muse: 240, sac: 230, trade: 240, wall: 420, steed: 340, saucer: 310, dare: 240, flail: 180, ego: 300, copy: 260, scan: 200, blitz: 240, trap: 300, joke: 270, bricks: 360, hurl: 390, mind: 540, rewind: 600, decoy: 360, shh: 420, boom: 270, word: 360, takraw: 300, rod: 420, fix: 420, hug: 480, gum: 360, stiff: 300, flow: 360, stick: 420, turn: 420, setup: 540, typing: 420, redo: 450, pyprint: 300, pyloop: 450, pysnake: 510, curse: 480, dome: 420, callup: 540, rap: 420, boombap: 480, kalm: 480, preach: 360, awaken: 480, lecture: 420, flurry: 420, mirage: 420, hums: 600, slash: 240, needle: 340, snare: 330, saw: 270, wire: 360, mist: 450 }, HOLDOFF = 80;
const restOf = (id, i) => Math.round((REST[KIT[id].sk[i]] || 180) * (KIT[id].cd ?? 1));
const SKILL_INFO = { preach: ['โอวาทกระแทกหน้า', 'คำสอนสีทองพุ่งตรง ผลักและลดป้องกัน', 1], awaken: ['ตาสว่าง', 'ยกกระโถนรับ แล้วสวนด้วยคลื่นเสียง', 1], lecture: ['สอนสั่งด้วยเหตุผล', 'พุ่งฟาดสลับชี้หน้า ลดเกจไม้ตาย', 1], flurry: ['Rapid Flow Barrage', 'คลื่นเสียงรัว 8 จังหวะ', 1], mirage: ['Acoustic Mirage', 'สลายตัวไปโผล่ข้างหลัง ทำให้ช้าลง', 1], hums: ['Untouchable Solo', 'ฮัมเพลงฟื้นเลือด ล้างสถานะ ออกสกิลไวขึ้น', 1], rap: ['Raw Smoke Punchline', 'คลื่นเสียงดำระยะกลาง ผลักกระเด็น', 1], boombap: ['Gritty Boom-Bap', 'กระทืบสองจังหวะ ควันบังตา', 1], kalm: ['Cold Reality Counter', 'สลายเป็นควันแล้วฮุกสวน ทำให้เสียขวัญ', 1], curse: ['คำสาปหน้าเสาธง', 'ประกาศกฎ ใครทำผิดคำสาปเป็นจริง', 1], dome: ['โดมกำลังสร้าง', 'หลังคาโดมหล่นครอบ มีเงาบอกจุด', 1], callup: ['เรียกปรมาจารย์', 'สลับเรียกครูสามคนมาช่วยโจมตี', 1], pyprint: ['print()', 'ส่งโค้ดหนึ่งบรรทัดพุ่งใส่คู่แข่ง', 1], pyloop: ['while True:', 'ขังไว้ในลูป โดนซ้ำ 3 รอบ แล้ว break', 1], pysnake: ['import snake', 'เรียกงูเลื้อยไปรัดขา กระโดดหลบได้', 1], setup: ['Setup!!!', 'ตะโกน คู่แข่งตัวตรงค้าง สกิลถัดไปแรงขึ้น', 1], typing: ['พิมพ์สัมผัส', 'รัวนิ้ว ปุ่มแป้นพิมพ์พุ่งใส่ 8 ปุ่ม', 1], redo: ['พิมพ์ผิด แก้ใหม่!', 'ลบกระสุน แล้วผลักคู่แข่งออกไป', 1], flow: ['ปัดสายน้ำ', 'ปัดหมัดกับกระสุน แล้วกดแขนคู่แข่งค้างไว้', 1], stick: ['มือเกาะพันธนาการ', 'จับข้อมือ รัวหมัดสั้น แล้วผลัก', 1], turn: ['ยืมแรงสะท้อน', 'จังหวะแคบ ส่งแรงกลับไปหาคนต่อย', 1], hug: ['กอดรัดปีศาจ', 'พุ่งไปล็อกคอ กันไม่ได้ แต่กระโดดหรือหลบได้', 1], gum: ['ลูกโป่งหนึบ', 'โดนแล้วเท้าติดพื้น ตีให้แตกก่อนได้', 1], stiff: ['วิ่งแขนนิ่ง', 'วิ่งไปโขก กดถอยเพื่อแอ่นหลบแล้วสวน', 1], shot: ['ยิงพลัง', 'กระสุนพุ่งตรงไปข้างหน้า'], quake: ['ทุบพื้น', 'คลื่นพื้นดิน แรงแต่ช้า'], bomb: ['ขว้างระเบิด', 'ลอยโค้ง ตกแล้วระเบิด'], lunge: ['พุ่งโจมตี', 'พุ่งเร็วเข้าประชิด'], knee: ['กระโดดเข่า', 'พุ่งลอยไปข้างหน้า'], rise: ['พุ่งขึ้นฟ้า', 'สวนคนกระโดด ช่วงต้นไม่โดนตี'], spin: ['หมุนลอยตัว', 'หมุนตีรอบตัว'], flip: ['ตีลังกาเตะ', 'เตะโค้งขึ้นสูง'], roll: ['กลิ้งชน', 'ตัวเตี้ย ลอดกระสุนได้'], tornado: ['หมุนพายุ', 'ตีต่อเนื่อง 3 ครั้ง'], tele: ['วาร์ปหลัง', 'หายตัวไปโผล่ด้านหลัง'], parry: ['ตั้งรับสวน', 'ถ้าโดนตีจะสวนทันที'], knight: ['เรียกอัศวินม้า', 'เข่าลอย แล้วอัศวินม้าพุ่งโขกซ้ำ', 1], pawn: ['ขว้างเบี้ย', 'เบี้ยกลายเป็นนักรบต่อยซ้ำ', 1], castle: ['เข้าป้อม', 'ทิ้งเรือไว้ทุบ แล้วโผล่ข้างหลัง', 1], drink: ['ซดชูกำลัง', 'ฟื้นเลือดและเร็วขึ้น ยกละ 2 ครั้ง', 1], takes: ['กินรวบ', 'สามหมัด โดนแล้วดูดเลือด', 1], muse: ['เดินคิงเล่น', 'นั่งรับดาเมจเป็นเลือด แพ้จับทุ่ม', 1], sac: ['สละเรือ', 'เสียเลือด 25 ขว้างเรือไประเบิด', 1], trade: ['แลกหมาก', 'รับหมัดแล้วสวน ขโมยเกจ แพ้จับทุ่ม', 1], wall: ['กำแพงเบี้ย', 'กันกระสุน ฟื้นเลือดจากที่กันได้', 1], steed: ['ม้าสังเวย', 'เสียเลือด 30 ม้าระเบิด แล้วคลั่งตีแรงขึ้น', 1], saucer: ['วาร์ปดาวแดง', 'จานบินพาไปโผล่ข้างหลัง โดนแล้วมึน', 1], dare: ['เข้ามาสิ', 'ท้าให้ตีแล้วสวน ดูดเลือด แพ้จับทุ่ม', 1], flail: ['มั่วแต่โดน', 'สุ่ม 1 ใน 3 ท่า เลือกเองไม่ได้', 1], ego: ['EGO ไม่ฟัง!', 'อุดหูเดินใส่ ทนได้ 1 ครั้ง แพ้จับทุ่ม', 1], copy: ['เพิ่งเคยเล่น', 'เงาแดงใช้สกิลล่าสุดของคู่แข่ง แรง 80%', 1], scan: ['สืบข้อมูล', 'โดรนสแกน หมัดถัดไปแรงขึ้น 20%', 1], blitz: ['วิ่งเงา', 'วิ่งทะลุไปฟาดจากข้างหลัง', 1], trap: ['แผนซ้อนแผน', 'วางกับดักล็อกขา มีได้ทีละอัน', 1], joke: ['มุกแป้ก', 'หัวเราะใส่ ชะงักและเสียเกจ 10%', 1], bricks: ['บล็อกถล่ม', 'บล็อก 3 ก้อนตก แล้วเป็นกำแพงกันกระสุน', 1], hurl: ['ยกมาปา', 'ปาเก้าอี้ หัวร้อนแล้วปาตู้เย็นหรือหิน', 1], mind: ['เชิดใจ', 'ฝังความคิดเงียบ ๆ เขากดสกิลแล้วจะเดินเข้ามาเอง', 1], rewind: ['ย้อนคลิป', 'กลับไปจุดเมื่อ 2 วิก่อน คืนเลือดครึ่งหนึ่ง', 1], decoy: ['หน้ากากลวง', 'ทิ้งร่างปลอมไว้ ใครตีจะระเบิด', 1], shh: ['เงียบ!', 'ลบกระสุน โดนแล้วใช้สกิลไม่ได้ชั่วคราว', 1], boom: ['วิ่งระเบิด', 'พุ่งชน อัดติดกำแพงเจ็บเพิ่ม', 1], word: ['English Time', 'เฉย ๆ HELLO เดินหน้า GO ย่อ STOP', 1], takraw: ['ลูกตะกร้อ', 'เด้งกลับมาแล้วตีซ้ำได้ ยิ่งตีซ้ำยิ่งแรง', 1], rod: ['เบ็ดตกปลา', 'เกี่ยวเข้ามา พลาดได้ปลาหรือรองเท้าเก่า', 1], fix: ['ช่างเฉพาะหน้า', 'วนทำโล่ สปริง เครื่องยิงหนังสติ๊ก', 1], slash: ['คมมีดศัลยแพทย์', 'ฟันสามจังหวะ โดนแล้วเลือดไหลต่อเนื่อง', 1], needle: ['เข็มยาสลบซุ่มโจมตี', 'พุ่งแทงให้มึน กดย่อค้างไว้จะอ้อมหลัง', 1], snare: ['ม่านพลาสติกปิดตาย', 'ม่านใสที่มองแทบไม่เห็น เดินชนแล้วล้ม', 1], saw: ['เลื่อยไฟฟ้าไร้หยดเลือด', 'บดสี่จังหวะ ทะลุการ์ดบางส่วน แล้วเดินช้า', 1], wire: ['ลวดสลิงกระชากเงา', 'ลวดบางคล้องจากระยะกลาง ดึงมาให้มึน', 1], mist: ['หมอกเย็นอำพรางกาย', 'ใครตีในหมอกโดนแทงจากข้างหลัง แพ้จับทุ่ม', 1] };
const ULT_INFO = { truth: ['บทเรียนแห่งสัจธรรม', 'กระโถนทองยักษ์ครอบ แล้วฟาดให้ตื่น', 1], symph: ['Legendary Rhythm: Solo Symphony', 'ฟันจนมองไม่เห็น แล้วดีดนิ้วผ่าพระจันทร์', 1], cypher: ['Pitch-Black Cypher: Raw Truth', 'ตรอกใต้ดิน กดให้ตรงจังหวะ แล้วไมค์ยักษ์หล่นทับ', 1], opening: ['พิธีเปิดโดม', 'สามปรมาจารย์บุก แล้วโดมยักษ์หล่นทับ', 1], king: ['KING PYTHON', 'งูราชารัด ฟาด แล้วพุ่งทะลุพื้น', 1], exam: ['ทดสอบพิมพ์เร็ว!', 'แป้นพิมพ์ยักษ์กระแทกรัว ปิดด้วยปุ่ม Enter', 1], rule: ['ทั้งห้องฟังครู!', 'มือยักษ์สองข้างชักเชือกคุมคู่แข่ง', 1], goo: ['หลุดคราบมนุษย์!', 'กลืนลูกอมทั้งกำ แล้วปล่อยเงาปีศาจออกมา', 1], rush: ['คอมโบไม่ยั้ง', 'พุ่งเข้าไปตีรัว 7 ครั้ง'], beam: ['ลำแสงยักษ์', 'ยิงลำแสงเต็มจอ'], quake: ['แผ่นดินไหว', 'ทุบพื้นสามครั้งรอบตัว'], volley: ['พายุกระสุน', 'ยิงพลังรัว 7 ลูก'], mate: ['รุกฆาต', 'เสกหมากทั้งกระดานรุมต่อย', 1], promo: ['เลื่อนขั้น', 'เบี้ยกลายเป็นควีน คอยรักษาและยิงช่วย', 1], shock: ['ช็อกทั้งกระดาน', 'กรีดร้องจนตัวแข็ง แล้วเรือยักษ์ถล่ม', 1], abduct: ['ยานแม่รุกฆาต', 'ยานแม่ดูดขึ้นฟ้า รัวหมากพลังงาน แล้วทุ่ม', 1], cage: ['มงกุฎข้าคนเดียว', 'มงกุฎยักษ์ครอบเป็นกรง แล้วระเบิด', 1], blackout: ['เลิกเก็บอาการ', 'ดับไฟ วิ่งฟันรอบทิศ แล้วต่อยหมัดเดียว', 1], tantrum: ['อย่ามาปั่น!', 'ปาทุกอย่างรอบตัว แล้วฟาดด้วยรถบัส', 1], unmask: ['ถอดหน้ากาก', 'ตัดต่อฉากให้โดนทุกมุม แล้วต่อยด้วยหน้าจริง', 1], noise: ['เงียบทั้งสนาม', 'สูดลม ตะโกน วิ่งชน แล้วตะโกนใส่หน้า', 1], rig: ['ซ่อมได้หมด!', 'เกี่ยวมาขึ้นเครื่องประกอบเอง แล้ววอลเลย์อัด', 1], room: ['ห้องเชือดปิดบัญชี', 'พุ่งเข้าจับหนึ่งครั้ง กัน กระโดด หรือหลบได้', 1], cold: ['ห้องเย็นปิดบัญชีสีชาด', 'พุ่งเข้าจับหนึ่งครั้ง กัน กระโดด หรือหลบได้', 1] };
const SHOT_LOOK = { ball: 'ลูกไฟ', star: 'ดาวกระจาย', orb: 'ลูกแก้ว', wave: 'คลื่นเสี้ยว', fist: 'หมัดพลัง', bolt: 'สายฟ้า', heart: 'หัวใจ', note: 'ตัวโน้ต', card: 'ไพ่', skull: 'กะโหลก' };
const ULT = {
  rush: { rush: 1, seq: [['jab', 7], ['kick', 8], ['jab', 6], ['heavy', 8], ['kick', 8], ['jab', 6], ['upper', 26]], d: 38, last: 118, c: 5 },
  quake: { quake: 1, seq: [['smash', 30], ['smash', 30], ['smash', 46]], d: 84, last: 140, c: 5 },
  volley: { volley: 1, seq: [['cast', 11], ['cast', 11], ['cast', 11], ['cast', 11], ['cast', 11], ['cast', 11], ['cast', 40]], d: 50, last: 104, c: 5 },
  beam: { beam: 1, seq: [['beam', 22], ['beam', 6], ['beam', 6], ['beam', 6], ['beam', 6], ['beam', 6], ['beam', 6], ['beam', 6], ['beam', 34]], d: 34, last: 104, c: 5 },
};
ULT.mate = { mate: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
ULT.promo = { promo: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
// chess pieces that fight for their owner. f: [from tick, picture], hit: [tick, ticks, box, damage, launch]
const PIECE = {
  pawn: { life: 66, f: [[0, 'p1'], [9, 'p2'], [13, 'p3'], [18, 'p4'], [27, 'p5'], [42, 'p6']], hit: [[18, 5, [-12, 88, 16, 104], 28], [27, 6, [-12, 78, 16, 130], 34, [2, 5.6]]] },
  knight: { life: 50, f: [[0, 'n1'], [7, 'n2'], [18, 'n3'], [30, 'n4']], go: [0, 28, 8.4], hop: [6, 12], hit: [[9, 18, [-14, 80, 6, 126], 40, [4, 7.6]]] },
  bishop: { life: 50, f: [[0, 'b1'], [7, 'b2'], [15, 'b3'], [31, 'b4']], go: [6, 16, 8], hit: [[15, 8, [0, 164, 20, 112], 58, [3, 6]]] },
  rook: { life: 54, f: [[0, 't6'], [9, 'r4'], [14, 'r3'], [28, 'r4']], hit: [[14, 6, [-20, 100, 0, 108], 40, [3, 6.4]]] },
  tower: { life: 60, f: [[0, 'r1'], [14, 'r2'], [26, 'r3'], [38, 'r4']], drop: 14, hit: [[14, 4, [-84, 84, 0, 140], 60], [26, 5, [-30, 104, 0, 110], 50]] },
  queen: { life: 50, f: [[0, 'q1'], [7, 'q2'], [15, 'q3'], [30, 'q4']], hit: [[15, 7, [0, 176, 16, 130], 60, [3, 6]]] },
  runner: { life: 46, f: [[0, 'w1'], [6, 'w3'], [12, 'w1'], [18, 'w3'], [24, 'w1'], [30, 'w3'], [37, 'w4']], go: [2, 36, 8.4], hit: [[4, 32, [-18, 26, 0, 60], 44, null]], then: 'regent' },
  regent: { life: 372, f: [[0, 'q1'], [12, 'q2'], [30, 'q3'], [76, 'q4'], [106, 'q3'], [176, 'q4'], [206, 'q3'], [276, 'q4'], [306, 'q3']], hit: [], fire: [88, 188, 288], mend: [12, 5] },
  steed: { life: 32, f: [[0, 'h1'], [4, 'h2'], [14, 'h3']], go: [0, 13, 9], burst: 14, crush: 1, hit: [[2, 12, [-50, 84, 0, 104], 88, [3.6, 8]], [14, 4, [-84, 104, 0, 112], 88, [3.6, 8]]] },
  wall: { life: 330, f: [[0, 'w1'], [9, 'w2'], [18, 'w3'], [316, 'w4']], hit: [[9, 7, [-50, 56, 0, 84], 34, null]], block: [54, 132, 3] },
  colossus: { life: 50, f: [[0, 'k1'], [14, 'k2'], [26, 'k3'], [36, 'k4']], drop: 14, hit: [[14, 4, [-96, 96, 0, 180], 62], [26, 5, [-40, 130, 0, 150], 46]] },
  doom: { life: 74, f: [[0, 'k1'], [18, 'k2'], [40, 'k4']], drop: 18, end: 1, hit: [[18, 6, [-140, 140, 0, 220], 180, [7, 12]]] },
  king: { end: 1, life: 112, f: [[0, 'k1'], [12, 'k2'], [26, 'k3'], [44, 'k4'], [70, 'k5']], hit: [[44, 8, [-30, 210, 0, 210], 220, [10, 11.5]]] },
};
// the ultimate as a score: [tick, piece, +1 owner's side / -1 behind the victim, distance]
const MATE = { slam: 28, end: 262, cut: 116, full: [[50, 'pawn', 1, 66], [57, 'pawn', -1, 66], [78, 'knight', 1, 168], [100, 'bishop', -1, 200], [120, 'tower', 1, 6], [148, 'queen', 1, 112], [170, 'king', 1, 142]], short: [[50, 'king', 1, 142]] };
const CAST = { call: 26, end: 66 };
ULT.shock = { shock: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const SHOCK = { hit: 26, end: 214, cut: 104, full: [[52, 'colossus', 1, 14], [74, 'colossus', -1, 14], [96, 'colossus', 1, 14], [126, 'doom', -1, 0]], short: [[48, 'colossus', 1, 14]] };
// the mothership: marks a spot, fires once, and only lifts whoever is still standing there
ULT.abduct = { abduct: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const ABD = { lock: 14, beam: 34, grab: 44, leap: 58, zap: [74, 82, 90, 98, 106, 114, 122], slam: 136, cut: 88, r: 56 };
const abducting = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').abduct;
// the giant crown: same rules as the mothership, but it drops and locks
ULT.cage = { cage: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const CAGE = { lock: 14, drop: 24, land: 38, grab: 46, sit: 54, snap: 80, rain: [88, 95, 102, 109, 116, 123, 130], stand: 140, boom: 156, end: 186, cut: 92, r: 50 };
const caging = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').cage;
// lights out: one dash decides it, then cuts from both sides and a single punch he never shows anyone
ULT.blackout = { blackout: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const BLK = { rush: 28, grab: 44, cuts: [58, 68, 78, 88, 98, 108, 118], stand: 126, punch: 160, end: 204, cut: 90, reach: 330 };
const blacking = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').blackout;
// everything in reach, then a bus
ULT.tantrum = { tantrum: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const TAN = { yell: 28, grab: 44, toss: [60, 69, 78, 87, 96, 105, 114], lift: 122, slam: 164, end: 214, cut: 90, reach: 320 };
const raging = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').tantrum;
// action, seven cuts from seven angles, and one take with his own face
ULT.unmask = { movie: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const MOV = { act: 28, grab: 44, cuts: [60, 74, 88, 102, 116, 130, 144], face: 154, punch: 190, end: 232, cut: 90, reach: 320 };
const filming = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').movie;
// one breath in, one word out
ULT.noise = { noise: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const NOI = { act: 36, grab: 52, runs: [66, 76, 86, 96, 106, 116, 126], stand: 134, cup: 142, blast: 182, end: 250, cut: 98, reach: 330 };
const roaring = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').noise;
// cast, reel in, strap them onto whatever this is, and volley
ULT.rig = { rig: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const RIG = { cast: 30, grab: 46, build: 62, hits: [78, 88, 98, 108, 118, 128, 138], away: 146, run: 160, shoot: 182, goal: 190, end: 262, cut: 92, reach: 330 };
const rigging = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').rig;
// one run at them, then hangs the room around them, and takes his time
ULT.room = { room: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const ROOM = { act: 26, v: 22, grab: 56, tie: 76, walk: 100, step: 16, raise: 164, swing: 172, face: 192, leap: 222, chop: 232, end: 304, cut: 104, low: .25, far: 172, near: 96, fill: .75 }; // can be guarded, jumped or dodged like every other ultimate
const rooming = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').room;
// the same run as the other room, but this one is a freezer and they hang head down in it
ULT.cold = { cold: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const COLD = { act: 26, v: 22, grab: 56, shut: 72, hang: 88, walk: 106, step: 17, show: 157, cuts: [186, 200, 214], start: 228, rev: 246, chop: 272, end: 346, cut: 104, low: .25, far: 168, near: 88, fill: .75 };
const chilling = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').cold;
// swallows the lot, and what lives inside him comes out to do the punching; his own arms still do not move
ULT.goo = { goo: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const GOO = { act: 32, grab: 48, rise: 66, hits: [80, 90, 100, 110, 120, 130, 140], blow: 150, pop: 200, end: 264, cut: 94, reach: 330 };
const gooey = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').goo;
const hugging = p => p.st === 'atk' && p.mv !== 'X' && !!moveOf(p.id, p.mv).hug && p.seq === 1;
// the lesson nobody forgets: words first, then a golden spittoon the size of a house, then he beats on it from outside until it bursts
// he may strike in time to hit harder, and whoever is inside may brace in time
ULT.truth = { truth: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const TRUTH = { act: 32, grab: 50, cut: 94, reach: 310, show: 16, near: 9, up: 1.3, dn: .55, back: 15, full: { words: [72, 86, 98, 107, 114], wd: 16, fall: 138, crash: 34, bangs: [160, 178, 193, 205, 215], bd: 17, hush: 226, blow: 268, last: 470, end: 322 }, brief: { words: [62, 74], wd: 36, fall: 92, crash: 34, bangs: [108, 122], bd: 38, hush: 0, blow: 140, last: 290, end: 192 } };
const truthing = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').truth, truOf = p => p.seq === 3 ? TRUTH.brief : TRUTH.full, flipLR = k => k & ~(IN.L | IN.R) | (k & IN.L ? IN.R : 0) | (k & IN.R ? IN.L : 0);
// he passes through somebody four times and nothing happens. then he snaps his fingers.
// each pass shows an arrow, and both of them may press it: him to cut deeper, the other to turn the blade
ULT.symph = { symph: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const SYM = { act: 32, grab: 50, cut: 96, reach: 320, side: 158, show: 21, up: 1.4, dn: .5, back: 15, full: { at: [92, 114, 136, 158], turn: 168, snap: 206, gap: 5, d: 40, end_: 236, end: 300, blow: 222 }, brief: { at: [80, 101], turn: 108, snap: 120, gap: 6, d: 70, end_: 140, end: 190, blow: 158 } };
const symphing = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').symph, symOf = p => p.seq === 3 ? SYM.brief : SYM.full, symDir = (p, i) => p.sdg >> i * 2 & 3; // left right up down
// one alley, one microphone. the whole thing plays once a match; after that he gets straight to the point.
// both of them can press along: attack on the beat hits harder, block on the beat hurts less
ULT.cypher = { cypher: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const CYP = { act: 32, grab: 50, cut: 96, reach: 320, side: 152, on: 8, late: 4, up: 1.5, dn: .5, full: { hits: [84, 102, 120, 138, 152, 162, 172, 182], beats: 4, d: 32, king: 190, hush: 206, fall: 228, slam: 240, end: 298, blow: 300 }, brief: { hits: [76, 94], beats: 2, d: 48, king: 999, hush: 999, fall: 104, slam: 116, end: 166, blow: 222 } };
const cyphering = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').cypher, cypOf = p => p.seq === 3 ? CYP.brief : CYP.full;
// the longest one in the game: three grandmasters, four columns, five million, one dome
ULT.opening = { opening: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const OPEN = { act: 36, grab: 54, call: 62, hits: [92, 106, 136, 166, 182, 200, 210, 220, 230], money: 236, hush: 282, fall: 318, drop: 330, done: 352, end: 412, cut: 100, reach: 330, side: 176 };
const opening = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').opening;
// four lines of code, and the last one is the snake
ULT.king = { king: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const KING = { act: 34, grab: 52, rise: 86, hits: [102, 116, 129, 141, 162, 180, 197, 213, 228], whip: 4, toss: 234, hang: 256, dive: 276, drop: 286, calm: 314, end: 354, cut: 98, reach: 330, side: 172 };
const kinging = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').king;
// the speed test. keys come up through the floor, faster and faster, and then somebody presses Enter
ULT.exam = { exam: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const EXAM = { act: 34, grab: 52, rise: 78, hits: [94, 110, 125, 138, 150, 161, 171, 180, 188, 195, 201, 206], hush: 212, slam: 236, drop: 246, stamp: 264, end: 322, cut: 98, reach: 330, side: 168 };
const examining = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').exam;
// raises one hand and everything in the room moves the way his fingers do
ULT.rule = { rule: 1, seq: [['x', 1]], d: 0, last: 0, c: 5 };
const RULE = { act: 32, grab: 50, bind: 70, hits: [84, 98, 112, 126, 140, 154, 168], clench: 182, slam: 200, end: 268, cut: 96, reach: 330 };
const ruling = p => p.st === 'atk' && p.mv === 'X' && !!moveOf(p.id, 'X').rule;
const WEAPON = { heavy: { a: 'wheavy', s: 13, r: 22, d: 104, box: [14, 122, 70, 130], hs: 24 }, upper: { a: 'wupper', s: 10, r: 25, d: 92, box: [4, 72, 70, 210] } };
const KIT = {};
// the dodge dash: untouchable while it moves, slips through people and shots. Two charges that refill.
const DODGE = { cost: 100, max: 200, inv: 13, go: 11, end: 18, act: 13 };
// stats 1..5 for power, speed, stamina, jump become the numbers the fight uses
const armed = D => D.look.weapon !== 'none' || !!(D.art && D.art.p.weapon);
// small corrections found by playing the fighters against each other thousands of times
const TUNE = { thon: [0.03, 45], silken: [-0.02, -5], kain9: [0.06, 20], posurachai: [0, 0], krua: [0.03, 25], krutop: [-0.03, -35], krudon: [0.09, -35], poom: [0.04, 20], rex: [0.05, 35], titan: [-0.01, 20], yuki: [0.03, 25], singh: [0, -5], fang: [-0.02, -10], nova: [0.02, 55], magnus: [-0.12, -65], haruki: [0.2, 55], therook: [-0.04, -5], alion: [0, -20], nutri: [-0.01, -10], phupha: [0.02, 5], mickey: [-0.03, -10], garfild: [0.05, 20], ak: [0.06, 40], nava: [-0.04, -15], dekdee: [0, -5], rian: [0.04, 10] };
// fun mode only: powers that were cut to keep fights fair, each with its own switch. un(p, key) asks if it is on.
const has = (D, ...s) => D.sk.some(q => s.includes(q));
const UNLOCKS = [
  ['nocd', 'สกิลไม่มีเวลาพัก', () => true], ['just', 'กันพอดีจังหวะง่ายขึ้นสองเท่า', () => true],
  ['ug', 'ไม้ตายกันและหลบไม่ได้', D => D.ult !== 'promo'], ['queen', 'ควีนไม่หายแม้เจ้าตัวล้ม', D => D.ult === 'promo'], ['exec', 'ไม้ตายฆ่าทันทีถ้าเลือดต่ำกว่า 25%', D => D.ult === 'abduct'],
  ['pure', 'พลังเดิมก่อนปรับสมดุล', D => (TUNE[D.id] || [0, 0]).some(v => v < 0)], ['free', 'สกิลไม่เสียเลือดตัวเอง', D => has(D, 'sac', 'steed')], ['many', 'ยิงหรือเรียกซ้ำได้ไม่จำกัด', D => has(D, 'shot', 'pawn', 'sac', 'knight', 'scan', 'hurl')],
  ['uses', 'ซดชูกำลังได้ไม่จำกัดครั้ง', D => has(D, 'drink')], ['nocap', 'ฟื้นเลือดไม่มีเพดาน', D => has(D, 'drink', 'takes', 'muse', 'wall', 'dare')], ['grab', 'ท่ารับและท่าทนกันจับทุ่มได้', D => has(D, 'muse', 'trade', 'dare', 'ego', 'parry', 'awaken')],
  ['steal', 'แลกหมากขโมยเกจทั้งหมด', D => has(D, 'trade')], ['wall', 'กำแพงเบี้ยไม่พังเพราะกระสุน', D => has(D, 'wall')], ['crush', 'ม้าสังเวยทะลุการป้องกัน', D => has(D, 'steed')], ['stun', 'วาร์ปมึนได้ทุกครั้ง', D => has(D, 'saucer')],
  ['boil', 'ร่างเอาจริงไม่มีวันหมด', D => has(D, 'joke')], ['keep', 'หัวร้อนแล้วยังป้องกันได้', D => has(D, 'joke')], ['heavy', 'ปาของหนักได้โดยไม่ต้องหัวร้อน', D => has(D, 'hurl')],
  ['calm', 'โหมดเอาจริงไม่มีวันหมด', D => has(D, 'scan')], ['known', 'รู้หมดแล้ว ติดตลอดทั้งยก', D => has(D, 'scan')], ['traps', 'วางกับดักได้ไม่จำกัด ทำงานทันที', D => has(D, 'trap')],
  ['clear', 'สติเต็มตลอด สกิลใหญ่ทุกครั้ง', D => has(D, 'preach')], ['lost', 'โดนไม้ตายแล้วสับสน 5 วินาที', D => has(D, 'preach')], ['empty', 'สอนสั่งลดเกจจนหมดหลอด', D => has(D, 'lecture')],
  ['score', 'โน้ตครบตลอด สกิลใหญ่ทุกครั้ง', D => has(D, 'flurry')], ['ghosted', 'วาร์ปแล้วอมตะจนจบท่า', D => has(D, 'mirage')], ['aegis', 'เกราะเสียงกันโดนขัดตอนฮัมเพลง', D => has(D, 'hums')],
  ['haze', 'ควันเต็มตลอด สกิลแรงทุกครั้ง', D => has(D, 'rap')], ['rawgb', 'Punchline แตกการป้องกันทุกครั้ง', D => has(D, 'rap')], ['chill', 'เคาน์เตอร์ตั้งรับนานสองเท่า', D => has(D, 'kalm')],
  ['budget', 'งบโดมเต็มตลอด โดมเต็มหลังทุกครั้ง', D => has(D, 'dome')], ['decree', 'คำสาปเป็นจริงทันที ไม่ต้องรอทำผิด', D => has(D, 'curse')], ['council', 'เรียกปรมาจารย์มาพร้อมกันสามคน', D => has(D, 'callup')],
  ['temper', 'หมดความอดทนตลอดเวลา', D => has(D, 'pyprint')], ['lines', 'print() ยิงทีละ 3 บรรทัด', D => has(D, 'pyprint')], ['forever', 'ลูปวน 8 รอบก่อน break', D => has(D, 'pyloop')], ['nest', 'เรียกงูได้ไม่จำกัดตัว', D => has(D, 'pysnake')],
  ['strict', 'โหมดดุไม่มีวันหมด', D => has(D, 'setup')], ['posture', 'Setup!!! ค้างนานขึ้นและกันไม่ได้', D => has(D, 'setup')], ['wpm', 'พิมพ์สัมผัสรัว 24 ปุ่ม', D => has(D, 'typing')], ['zero', 'แก้ใหม่! มึนทุกครั้งที่โดน', D => has(D, 'redo')],
  ['voice', 'ออร่าบัญชาเต็มตลอด', D => has(D, 'flow')], ['river', 'ปัดสายน้ำตั้งรับนานสองเท่า', D => has(D, 'flow')], ['hands', 'มือเกาะรัวหมัดไม่ยั้ง', D => has(D, 'stick')], ['echo', 'สะท้อนดาเมจกลับทั้งหมด', D => has(D, 'turn')],
  ['sweet', 'น้ำตาลพุ่งทั้งยก ไม่มีน้ำตาลตก', D => has(D, 'hug')], ['grip', 'กอดรัดแล้วดิ้นไม่หลุด', D => has(D, 'hug')], ['glue', 'หมากฝรั่งติดเท้านาน 4 วินาที', D => has(D, 'gum')], ['tank', 'วิ่งแขนนิ่งไม่ชะงัก', D => has(D, 'stiff')],
  ['ouch', 'เจ็บเวอร์ได้ทุกครั้ง ไม่ต้องรอ', D => has(D, 'takraw')], ['hot', 'ลูกตะกร้อแรงสุดตั้งแต่ลูกแรก', D => has(D, 'takraw')], ['lake', 'ตกได้ปลาทุกครั้ง ฟื้นไม่จำกัด', D => has(D, 'rod')], ['shop', 'ช่างสร้างครบสามอย่างพร้อมกัน', D => has(D, 'fix')],
  ['mega', 'ตะโกนดังสุดทุกครั้ง', D => has(D, 'shh')], ['gag', 'โดนเงียบ! แล้วใช้สกิลไม่ได้ทั้งยก', D => has(D, 'shh')], ['crash', 'ชนกำแพงเจ็บสามเท่า', D => has(D, 'boom')], ['hello', 'HELLO ทะลุการป้องกัน', D => has(D, 'word')],
  ['seed', 'เชิดใจไม่หมดเวลาและไม่หลุดตอนโดนตี', D => has(D, 'mind')], ['bare', 'ร่างหน้าจริงไม่มีวันหมด', D => has(D, 'mind')], ['tape', 'ย้อนคลิปคืนเลือดครบทั้งหมด', D => has(D, 'rewind')], ['decoys', 'วางร่างปลอมได้ไม่จำกัด', D => has(D, 'decoy')],
  ['armor', 'EGO ทนหมัดได้ไม่จำกัด', D => has(D, 'ego')], ['crown', 'มงกุฎอีโก้ไม่มีวันลด', D => has(D, 'ego')], ['whole', 'เงาแดงแรงเต็ม 100%', D => has(D, 'copy')],
  ['drip', 'เลือดไหลไม่หยุดทั้งยก', D => has(D, 'slash')], ['sleep', 'เข็มยาสลบมึนได้ทุกครั้ง', D => has(D, 'needle')], ['films', 'ขึงม่านพลาสติกได้ไม่จำกัด', D => has(D, 'snare')], ['butcher', 'ห้องเชือดจบทันทีทุกครั้ง', D => D.ult === 'room'],
  ['rime', 'เยือกแข็งตลอดทั้งยก', D => has(D, 'saw')], ['snag', 'ลวดสลิงมึนได้ทุกครั้ง', D => has(D, 'wire')], ['fog', 'หมอกสวนกลับได้ไม่จำกัด', D => has(D, 'mist')], ['freezer', 'ห้องเย็นจบทันทีทุกครั้ง', D => D.ult === 'cold'],
];
const unlocksOf = D => UNLOCKS.filter(u => u[2](D)), un = (p, q) => !!(KIT[p.id].un && KIT[p.id].un[q]);
function kitOf(D, raw) {
  const [td, th] = raw ? [0, 0] : TUNE[D.id] || [0, 0];
  const [pw, sp, st, ju] = D.stats, sc = D.body.sc, big = sc > 1.06;
  return { sc, dmg: Math.round((.85 + pw * .05 + td) * 100) / 100, walk: 1.75 + sp * .32, back: 1.5 + sp * .27, dash: 6.2 + sp * .78, hp: Math.round(820 + st * 60 + th), jump: 10.6 + ju * .36, jx: 2.6 + ju * .34, slow: sp <= 1 ? 1 : 0, wp: armed(D) ? 1 : 0, sk: D.sk.slice(), ult: D.ult, arm: big && pw >= 4 ? 1 : 0, ego: D.sk.includes('ego') ? 1 : 0, spy: D.sk.includes('scan') ? 1 : 0, hot: D.sk.includes('joke') ? 1 : 0, veil: D.sk.includes('mind') ? 1 : 0, loud: D.sk.includes('shh') ? 1 : 0, hand: D.sk.includes('fix') ? 1 : 0, candy: D.sk.includes('hug') ? 1 : 0, guru: D.sk.includes('flow') ? 1 : 0, typ: D.sk.includes('setup') ? 1 : 0, py: D.sk.includes('pyprint') ? 1 : 0, hm: D.sk.includes('curse') ? 1 : 0, kain: D.sk.includes('rap') ? 1 : 0, silk: D.sk.includes('flurry') ? 1 : 0, sage: D.sk.includes('preach') ? 1 : 0, fogs: D.sk.includes('mist') ? 1 : 0, mt: D.ult === 'room' ? ROOM.fill : D.ult === 'cold' ? COLD.fill : 1, mv: {} };
}
// fun mode: a fighter's numbers multiplied by whatever the player dialled in. Never used online.
const FUNKEYS = { hp: [.25, 5], dmg: [.25, 5], spd: [.5, 2.5], as: [.5, 2.5], jmp: [.5, 3], sc: [.5, 1.8], mt: [0, 5], cd: [0, 3] }, FUNFLAGS = ['full', 'iron', 'reg'];
function funKit(D, f) {
  const k = kitOf(D, f.u_pure && unlocksOf(D).some(u => u[0] === 'pure')), v = q => Number.isFinite(f[q]) ? Math.max(FUNKEYS[q][0], Math.min(FUNKEYS[q][1], f[q])) : 1, j = Math.sqrt(v('jmp'));
  k.hp = Math.max(1, Math.round(k.hp * v('hp'))); k.dmg *= v('dmg'); for (const q of ['walk', 'back', 'dash']) k[q] *= v('spd'); k.jump *= j; k.jx *= j; k.sc *= v('sc'); k.as = v('as'); k.mt *= v('mt'); k.cd = v('cd'); k.tiny = k.sc < .78 ? 1 : 0; for (const q of FUNFLAGS) k[q] = f[q] ? 1 : 0; k.un = {}; for (const [q] of unlocksOf(D)) if (f['u_' + q]) k.un[q] = 1; return k;
}
function moveOf(id, mv) {
  const k = KIT[id], c = k.mv[mv]; if (c) return c; let m;
  if (mv === 'X') m = ULT[k.ult]; else if (mv[0] === 'S') { m = SKILL[k.sk[+mv[1]]]; if (k.arm && m.a === 'smash') m = { ...m, arm: 1 }; }
  else { m = BASE[mv]; if (k.wp && WEAPON[mv]) m = { ...m, ...WEAPON[mv] }; if (k.slow && !m.air) m = { ...m, s: m.s + k.slow, r: m.r + k.slow }; }
  if (k.as && k.as !== 1 && mv !== 'X') m = { ...m, s: Math.max(2, Math.round(m.s / k.as)), r: Math.max(3, Math.round(m.r / k.as)), ...(m.warp ? { warp: Math.max(2, Math.round(m.warp / k.as)) } : {}) };
  return k.mv[mv] = m;
}
const SHOTS = { sermon: { vx: 8.6, y: 92, w: 30, h: 26, life: 44, d: 66, hs: 30, bs: 16, kx: 7.2, fz: 8, c: 3 }, wavelet: { vx: 11.4, y: 100, w: 16, h: 18, life: 21, d: 10, hs: 15, bs: 9, kx: .7, fz: 2, c: 2 }, crest: { vx: 11.4, y: 100, w: 22, h: 40, life: 22, d: 24, hs: 21, bs: 13, kx: 7.4, fz: 8, c: 3 }, code: { vx: 8.2, y: 102, w: 36, h: 26, life: 62, d: 56, hs: 19, bs: 13, kx: 5, fz: 8, c: 3 }, key: { vx: 10.4, y: 98, w: 13, h: 18, life: 30, d: 12, hs: 13, bs: 8, kx: 1.1, fz: 2, c: 2 }, enter: { vx: 10.4, y: 98, w: 16, h: 22, life: 36, d: 24, hs: 20, bs: 12, kx: 7, fz: 8 }, stone: { vx: 8.4, vy: 1.4, g: .07, y: 76, w: 9, h: 14, life: 90, d: 26, hs: 14, bs: 9, kx: 3, r: 4, tiny: 1 }, ball: { vx: 6.6, y: 104, w: 18, h: 18, life: 96, d: 72, hs: 19, bs: 14, kx: 5 }, quake: { vx: 6.2, y: 14, w: 20, h: 44, life: 44, d: 70, hs: 22, bs: 16, kx: 5, ko: [2, 7] }, bomb: { vx: 4.4, vy: 6.4, g: .32, y: 118, w: 14, h: 18, life: 90, d: 96, hs: 24, bs: 17, kx: 5, ko: [2.4, 8] }, pawn: { vx: 7.4, y: 98, w: 16, h: 26, life: 34, d: 40, hs: 34, bs: 16, kx: 2, calls: 'pawn' }, rookbomb: { vx: 5.6, vy: 5.2, g: .34, y: 118, w: 18, h: 30, life: 90, d: 96, hs: 26, bs: 18, kx: 3, ko: [2.2, 9], one: 1, r: 74 }, chair: { vx: 6.4, vy: 3.4, g: .24, y: 132, w: 20, h: 44, life: 90, d: 74, hs: 24, bs: 17, kx: 5, ko: [2.6, 6.4], one: 1, r: 40, big: 1 }, fridge: { vx: 6.2, vy: 3.2, g: .23, y: 146, w: 30, h: 74, life: 90, d: 98, hs: 27, bs: 21, kx: 7, ko: [3.8, 8], one: 1, r: 62, big: 1 }, rock: { vx: 5.8, vy: 3.8, g: .25, y: 146, w: 42, h: 66, life: 90, d: 98, hs: 27, bs: 21, kx: 7, ko: [3.8, 8], one: 1, r: 70, big: 1 }, drone: { vx: 4.3, y: 110, w: 17, h: 26, life: 100, d: 30, hs: 15, bs: 9, kx: 1.4, one: 1, scan: 1 }, laser: { vx: 13, y: 104, w: 34, h: 14, life: 80, d: 44, hs: 22, bs: 15, kx: 4 } };

function newFighter(id, x, d) { return { id, x, y: 0, vx: 0, vy: 0, d, st: 'idle', t: 0, mv: '', hit: 0, hp: KIT[id].hp, m: 0, stun: 0, cmb: 0, cd: 0, inv: 0, pi: 0, b: '', bt: 0, df: 0, db: 0, jh: 0, arm: 0, seq: 0, wins: 0, ch: 0, dg: DODGE.max, dd: 0, ad: 0, hl: 0, uk: 0, sp: 0, rk: 0, wl: 0, rg: 0, dz: 0, wx: 0, eg: 0, ec: 0, ls: 0, nf: 0, aw: 0, tg: 0, c0: 0, c1: 0, c2: 0, ht: 0, fu: 0, dr: 0, sh: 0, gz: 0, sg: 0, su: 0, sd: 0, gm: 0, au: 0, ny: 0, ka: 0, rdy: 0, lk: 0, rp: 0, up: 0, pa: 0, pb: 0, sn: 0, fd: 0, cu: 0, cw: 0, cn: 0, hv: 0, od: 0, bk: 0, smo: 0, sca: 0, cyp: 0, bjd: -1, tap: 0, pf: 0, nts: 0, lmv: 0, slo: 0, hum: 0, sdg: 0, arw: 0, syp: 0, sat: 0, sof: 0, cnf: 0, trp: 0, pg: 0, pgl: 0, jst: 0, vo: 0, mu: 0, go: 0, sl: 0, wb: 0, bl: 0, fr: 0, im: 0, bf: 0, mk: 0, lm: '', rc: 0, r0: x, r1: x, r2: x, r3: x, h0: KIT[id].hp, h1: KIT[id].hp, h2: KIT[id].hp, h3: KIT[id].hp }; }
function newMatch(a, b, o = {}) { return { f: 0, seed: o.seed || 1, ph: 'intro', pt: 0, tm: ROUND_T, rd: 1, hs: 0, sf: 0, sfo: 0, train: !!o.train, best: o.best || 2, win: -1, p: [newFighter(a, 385, 1), newFighter(b, 615, -1)], pr: [], sm: [] }; }
const cloneState = S => ({ ...S, p: [{ ...S.p[0] }, { ...S.p[1] }], pr: S.pr.map(q => ({ ...q })), sm: S.sm.map(q => ({ ...q })) });
function checksum(S) { let h = (S.f | 0) + S.sm.length * 7; for (const p of S.p) for (const v of [p.x * 16, p.y * 16, p.hp, p.m, p.t, p.stun, p.dg, p.hl, p.rg, p.wx, p.eg * 4 + p.ec, p.nf + p.aw * 3 + p.tg * 5, p.c0 + p.c1 * 3 + p.c2 * 7, p.ht + p.fu * 3, p.im + p.bf * 3 + p.mk * 5, p.r3 * 16 + p.h3, p.vo + p.mu * 3 + p.go * 5 + p.sl * 7 + p.wb * 11 + p.bl * 13 + p.fr * 17, p.dr + p.sh * 3 + p.gz * 1009, p.sg * 7 + p.su * 3 + p.sd * 5 + p.gm * 11 + p.au * 13, p.ny + p.ka * 3 + p.rdy * 5 + p.lk * 7 + p.rp * 11 + p.up * 13, p.pa + p.pb * 3 + p.sn * 7, p.fd + p.cu * 103 + p.cw * 3 + p.cn * 5 + p.hv * 7 + p.od * 11 + p.bk * 13, p.smo + p.sca * 3 + p.cyp * 5 + p.bjd * 7 + p.pf * 11 + p.tap * 13, p.nts + p.lmv * 3 + p.slo * 5 + p.hum * 7 + p.sdg * 11 + p.arw * 13 + p.syp * 17 + p.pg * 19 + p.pgl * 23 + p.sat * 29 + p.sof * 31 + p.cnf * 37 + p.trp * 41]) h = (h * 31 + Math.round(v)) | 0; return h; }

const GRAV = .56, FREE = { idle: 1, walk: 1, wback: 1, crouch: 1, guard: 1, cguard: 1 };
const set = (p, st, t = 0) => { p.st = st; p.t = t; };
const sc = p => KIT[p.id].sc;
const isDown = p => p.st === 'crouch' || p.st === 'cguard' || p.st === 'cblock' || p.st === 'churt' || (p.st === 'atk' && moveOf(p.id, p.mv).cr);

function readInput(p, raw) {
  const press = raw & ~p.pi, F = p.d > 0 ? IN.R : IN.L, B = p.d > 0 ? IN.L : IN.R;
  if (p.bt > 0) p.bt--; if (p.df > 0) p.df--; if (p.db > 0) p.db--;
  let b = '';
  if (press & IN.X) b = 'X'; else if (press & IN.V) b = 'V';
  else if (press & IN.S1) b = 'S0'; else if (press & IN.S2) b = 'S1'; else if (press & IN.S3) b = 'S2';
  else if (press & IN.T) b = 'throw';
  else if (press & IN.H) b = 'H'; else if (press & IN.K) b = 'K'; else if (press & IN.P) b = 'P';
  if (press & F) { if (p.df > 0) { b = b || 'dash'; p.df = 0; } else p.df = 13; }
  if (press & B) { if (p.db > 0) { b = b || 'hop'; p.db = 0; } else p.db = 13; }
  if (b) { p.b = b; p.bt = 7; } if (press & IN.B && !p.pgl && !(raw & IN.Z)) { p.pg = un(p, 'just') ? JUST.win * 2 : JUST.win; p.pgl = JUST.lock; }
  p.tap |= press; p.pi = raw;
}
// pride: grows with every hit landed, shrinks when he has to guard, gone when he is floored
function pride(S, p, n, ev) { if (n < 0 && un(p, 'crown')) return; const was = p.eg; p.eg = n < 0 ? Math.max(0, p.eg + n) : Math.min(EGOUP, p.eg + n); p.ec = 0; if (p.eg !== was) ev('pride', { x: p.x, y: p.y, w: S.p.indexOf(p), n: p.eg, was }); }
// being hit, being blocked and missing all wind him up; at 100 he stops guarding and starts lifting furniture
function heat(S, p, n, ev) { if (!KIT[p.id].hot || p.fu > 0 || p.hp <= 0) return; p.ht = Math.min(100, p.ht + n); if (p.ht >= 100) { p.ht = 0; p.fu = HEAT.time; ev('fury', { x: p.x, y: p.y, w: S.p.indexOf(p) }); } }
// every blow lands on the mask too; when it gives way he fights as himself for a while
function crack(S, v, n, ev) { if (!KIT[v.id].veil || v.bf > 0 || v.hp <= 0) return; v.mk += n; if (v.mk >= VEIL.crack) { v.mk = 0; v.bf = VEIL.bare; ev('unmask', { x: v.x, y: v.y, w: S.p.indexOf(v), d: v.d }); } }
const louder = (p, n) => { if (KIT[p.id].loud) p.vo = Math.min(100, p.vo + n); };
const loose = p => p.fu > 0 && !un(p, 'keep');
// what he has learned: at 100 he stops holding back for a while
function learn(S, p, n, ev) { if (!KIT[p.id].spy || p.aw > 0 || p.hp <= 0) return; p.nf = Math.min(100, p.nf + n); if (p.nf >= 100) { p.nf = 0; p.aw = SPY.time; ev('awake', { x: p.x, y: p.y, w: S.p.indexOf(p) }); } }
// pressing the same thing again and again, or hiding behind a guard, is what he calls being stubborn
function naughty(S, t, n, ev) { if (!KIT[t.id].typ || t.ka > 0 || t.hp <= 0) return; t.ny = Math.min(100, t.ny + n); if (t.ny >= 100) { t.ny = 0; t.ka = NAUGHTY.strict; ev('strict', { x: t.x, y: t.y, w: S.p.indexOf(t) }); } }
function lessons(S, p, mv, ev) { const t = S.p[1 - S.p.indexOf(p)]; if (!KIT[t.id].typ || mv === 'X') return; let k = 0; for (let i = 0; i < mv.length; i++) k = (k * 7 + mv.charCodeAt(i)) % 997; if (k === p.lk) { p.rp = Math.min(9, p.rp + 1); naughty(S, t, NAUGHTY.same, ev); } else p.rp = 0; p.lk = k; }
function begin(S, p, mv, ev) {
  if (mv[0] === 'S') { p.ls = +mv[1] + 1; if (!un(p, 'nocd')) for (let i = 0; i < 3; i++) p['c' + i] = Math.max(p['c' + i], i === p.ls - 1 ? restOf(p.id, i) : Math.round(HOLDOFF * (KIT[p.id].cd ?? 1))); }
  const m = moveOf(p.id, mv);
  lessons(S, p, mv, ev);
  louder(S.p[1 - S.p.indexOf(p)], mv === 'X' ? LOUD.big : m.c === 4 ? LOUD.skill : LOUD.act);
  set(p, 'atk'); p.mv = mv; p.hit = 0; p.seq = 0; p.b = ''; p.bt = 0; p.arm = m.arm || 0; p.inv = m.inv || 0;
  if (!m.air) p.vx = 0;
  if (mv === 'X') { p.m = 0; S.sf = 46; S.sfo = S.p.indexOf(p); p.inv = 14; ev('super', { x: p.x, y: p.y, w: S.sfo }); }
  else if (!m.mind) ev('whoosh', { x: p.x, y: p.y, c: m.c, sp: m.c === 4 ? m.a : '' });
}
// Shift: burst toward the held direction, or away from the opponent when nothing is held
function dodge(S, p, raw, ev) {
  if (p.b !== 'V' || !p.bt || p.dg < DODGE.cost || (p.y > 0 && p.ad)) return false;
  const F = p.d > 0 ? IN.R : IN.L, B = p.d > 0 ? IN.L : IN.R; if (p.y > 0) p.ad = 1;
  set(p, 'dodge'); p.dd = raw & F ? 1 : raw & B ? -1 : p.y > 0 ? 1 : -1; p.dg -= DODGE.cost; p.mv = ''; p.b = ''; p.bt = 0; p.hit = 0; p.arm = 0; p.inv = DODGE.inv; p.vy = 0; p.ch = 0;
  p.vx = KIT[p.id].dash * 1.18 * p.d * p.dd; ev('dodge', { x: p.x, y: p.y, w: S.p.indexOf(p), dir: p.d * p.dd }); return true;
}
// turn a buffered button into a move, if the fighter may act (or may cancel up the chain)
function tryAct(S, p, raw, ev, lvl) {
  if (!p.bt) return false;
  const b = p.b, down = raw & IN.D, air = p.y > 0; if (b === 'V') return lvl > 3 ? false : dodge(S, p, raw, ev);
  let mv = '';
  if (b === 'X') { if (p.m >= 100 && !air) mv = 'X'; }
  else if (b[0] === 'S') { if (!air) mv = b; }
  else if (b === 'throw') { if (!air && !lvl) mv = 'throw'; }
  else if (air) { if (b === 'P') mv = 'jpunch'; else if (b === 'K' || b === 'H') mv = 'jkick'; }
  else if (b === 'P') { mv = down ? 'cjab' : 'jab'; if (lvl === 1 && p.ch >= 1) mv = down ? 'ckick' : 'kick'; else if (lvl === 2) mv = down ? 'sweep' : 'heavy'; } else if (b === 'K') mv = down ? 'ckick' : 'kick';
  else if (b === 'H') { const F = p.d > 0 ? IN.R : IN.L; mv = down ? (raw & F ? 'sweep' : 'upper') : 'heavy'; }
  if (!mv) return false;
  if (mv[0] === 'S' && p.mu > 0) { p.bt = 0; ev('gagged', { x: p.x, y: p.y, w: S.p.indexOf(p) }); return false; }
  if (mv[0] === 'S' && p['c' + mv[1]] > 0) { if (p['c' + mv[1]] > p.bt) { p.bt = 0; ev('cool', { w: S.p.indexOf(p), i: +mv[1], x: p.x, y: p.y, n: p['c' + mv[1]] }); } return false; }
  if (mv[0] === 'S') { const u = moveOf(p.id, mv).uses; if (u && !un(p, 'uses') && p.uk >= u) { p.bt = 0; ev('empty', { x: p.x, y: p.y }); return false; } }
  if (lvl) { const c = moveOf(p.id, mv).c; if (!(c > lvl || (c === 1 && lvl === 1))) return false; }
  if (mv[0] === 'S' && p.im > 0) { p.im = 0; p.bt = 0; p.b = ''; set(p, 'puppet'); p.mv = ''; p.hit = 0; p.arm = 0; p.vx = 0; ev('strings', { x: p.x, y: p.y, w: S.p.indexOf(p) }); return true; } // the skill never comes out: the legs start walking
  const ch = lvl === 1 && moveOf(p.id, mv).c === 1 ? p.ch + 1 : 0; begin(S, p, mv, ev); p.ch = ch; return true;
}
function control(S, p, o, raw, ev) {
  const k = KIT[p.id], F = p.d > 0 ? IN.R : IN.L, B = p.d > 0 ? IN.L : IN.R; if (p.dg < DODGE.max) p.dg++; if (p.pg > 0) p.pg--; if (p.pgl > 0) p.pgl--; if (p.c0 > 0) p.c0--; if (p.c1 > 0) p.c1--; if (p.c2 > 0) p.c2--; if (k.full && p.st !== 'atk') p.m = 100; if (k.reg && S.ph === 'fight' && p.hp > 0 && S.f % 20 === 0) p.hp = Math.min(k.hp, p.hp + Math.ceil(k.hp * .008)); const fast = (p.sd > 0 ? SUGAR.low : 1) * (p.gm > 0 ? GUM.walk : 1) * (p.sp > 0 ? 1.3 : p.aw > 0 ? 1.2 : p.bf > 0 ? VEIL.spd : p.go > 0 ? 1.28 : p.su > 0 ? SUGAR.spd : 1); if (p.go > 0) p.go--; if (p.bl > 0) { if (--p.bl % BLEED.every === 0 && S.ph === 'fight' && p.hp > 1) { p.hp = Math.max(1, p.hp - BLEED.d); ev('bleed', { x: p.x, y: p.y, n: BLEED.d, w: S.p.indexOf(p) }); } if (p.bl === 0 && un(o, 'drip')) p.bl = BLEED.time; } if (p.dr > 0) p.dr--; if (p.sh > 0 && --p.sh === 0) ev('plankoff', { x: p.x, w: S.p.indexOf(p) }); if (p.mu > 0 && !un(o, 'gag') && --p.mu === 0) ev('ungag', { x: p.x, y: p.y }); if (p.im > 0 && !un(o, 'seed')) p.im--; if (k.veil) { if (p.bf > 0 && !un(p, 'bare') && --p.bf === 0) { p.mk = 0; ev('veiled', { x: p.x, y: p.y }); } if (++p.rc >= TAPE.step) { p.rc = 0; p.r3 = p.r2; p.r2 = p.r1; p.r1 = p.r0; p.r0 = p.x; p.h3 = p.h2; p.h2 = p.h1; p.h1 = p.h0; p.h0 = p.hp; } } if (p.fu > 0 && !un(p, 'boil') && --p.fu === 0) ev('cooled', { x: p.x, y: p.y }); if (p.aw > 0 && !un(p, 'calm') && --p.aw === 0) ev('calm', { x: p.x, y: p.y }); if (p.tg > 0 && !un(o, 'known')) p.tg--; if (p.sp > 0) p.sp--; const slow = p.rk > 0 ? .6 : p.slo > 0 ? .78 : p.sl > 0 ? .6 : p.fr > 0 ? FROST.slow : 1; if (p.fr > 0 && !un(o, 'rime')) p.fr--; if (p.sl > 0) p.sl--; if (p.rk > 0) p.rk--; if (p.rg > 0) p.rg--;
  if (p.su > 0 && !un(p, 'sweet') && --p.su === 0) { p.sd = SUGAR.crash; ev('crash', { x: p.x, y: p.y, w: S.p.indexOf(p) }); } else if (p.sd > 0) p.sd--;
  if (k.guru && un(p, 'voice')) p.au = 100; if (k.sage && un(p, 'clear')) p.sat = 100; if (p.sof > 0) p.sof--; if (p.cnf > 0 && FREE[p.st]) p.cnf--; if (k.silk && un(p, 'score')) p.nts = SILK.notes; if (p.slo > 0) p.slo--; if (p.hum > 0) p.hum--; if (k.kain && un(p, 'haze')) p.smo = 100; if (p.sca > 0) p.sca--; if (k.hm && un(p, 'budget')) p.fd = 100; if (p.hv > 0 && (--p.hv === 0 || p.st !== 'hurt')) p.hv = 0; if (p.cu) vow(S, p, o, ev);
  if (p.up > 0 && (--p.up === 0 || p.st !== 'hurt')) p.up = 0; if (p.rdy > 0) p.rdy--; if (p.sn > 0 && (--p.sn === 0 || p.st !== 'hurt')) p.sn = 0; if (k.py) { if (un(p, 'temper')) p.pb = 60; if (p.pb > 0) p.pb--; } if (k.typ) { if (un(p, 'strict')) p.ka = 2; if (p.ka > 0 && !examining(p) && --p.ka === 0) ev('kind', { x: p.x, y: p.y, w: S.p.indexOf(p) }); }
  if (p.gm > 0) { p.gm--; raw &= ~IN.U; if (p.bt && (p.b === 'dash' || p.b === 'hop' || p.b === 'V')) { p.bt = 0; ev('yank', { x: p.x, w: S.p.indexOf(p) }); } } // shoes glued down: no jumping, no dashing, no dodging
  if (FREE[p.st]) {
    p.cmb = 0; p.cd = 0; p.ad = 0; p.dz = 0;
    const d = o.x >= p.x ? 1 : -1; if (d !== p.d) { p.d = d; }
    if (tryAct(S, p, raw, ev, 0)) return;
    if (p.bt && p.b === 'dash') { set(p, 'dash'); p.bt = 0; p.vx = k.dash * (fast > 1 ? 1.15 : slow < 1 ? .75 : 1) * p.d; ev('step', { x: p.x }); return; }
    if (p.bt && p.b === 'hop') { set(p, 'back'); p.bt = 0; p.vx = -k.dash * .92 * p.d; p.inv = 6; ev('step', { x: p.x }); return; }
    if (raw & IN.U) { set(p, 'pre'); p.vx = (raw & F ? 1 : raw & B ? -1 : 0) * p.d * k.jx; return; }
    if (raw & IN.B && !loose(p)) { const g = raw & IN.D ? 'cguard' : 'guard'; if (k.ego && p.eg && p.st !== 'guard' && p.st !== 'cguard') pride(S, p, -1, ev); if (p.st !== g) set(p, g); p.vx = 0; return; }
    if (raw & IN.D) { if (p.st !== 'crouch') set(p, 'crouch'); p.vx = 0; return; }
    if (raw & F && !(raw & B)) { if (p.st !== 'walk') set(p, 'walk'); p.vx = k.walk * fast * slow * p.d; }
    else if (raw & B && !(raw & F)) { if (p.st !== 'wback') set(p, 'wback'); p.vx = -k.back * fast * slow * p.d; }
    else { if (p.st !== 'idle') set(p, 'idle'); p.vx = 0; }
    return;
  }
  if (p.st === 'held') { p.vx = 0; if (!hugging(o)) set(p, 'idle'); return; }
  if (p.st === 'hello') { p.vx = 0; if (p.t >= WORDS.wave) set(p, 'idle'); return; }
  if (p.st === 'puppet') { const gap = Math.abs(o.x - p.x); p.d = o.x >= p.x ? 1 : -1; p.vx = gap > 64 ? k.walk * .95 * p.d : 0; if (p.t >= MIND.walk) { set(p, 'idle'); p.vx = 0; } return; }
  if (p.st === 'caged') { if (!caging(o) && !blacking(o) && !raging(o) && !filming(o) && !roaring(o) && !gooey(o) && !truthing(o) && !symphing(o) && !cyphering(o) && !opening(o) && !kinging(o) && !examining(o) && !ruling(o) && !rigging(o) && !rooming(o) && !chilling(o)) set(p, 'idle'); return; }
  if (p.st === 'netted') { p.vx *= .86; if (p.t >= p.stun) { set(p, 'idle'); p.vx = 0; p.jh = 0; } return; } // rolled up in plastic: open to everything until he is out
  if (p.st === 'float') { if (!abducting(o)) { set(p, 'fly'); p.vy = 0; } return; }
  if (p.st === 'pre') { if (p.t >= 4) { set(p, 'air'); p.vy = k.jump; p.y = .1; ev('jump', { x: p.x }); } return; }
  if (p.st === 'air') { tryAct(S, p, raw, ev, 0); return; }
  if (p.st === 'dash') { p.vx *= .93; if (p.t > 5 && tryAct(S, p, raw, ev, 0)) return; if (p.t > 15) { set(p, 'idle'); p.vx = 0; } return; }
  if (p.st === 'dodge') {
    if (p.t >= DODGE.go) p.vx *= .66;
    if (p.t >= DODGE.act) { const d = o.x >= p.x ? 1 : -1; if (p.bt && p.b !== 'V') { if (d !== p.d) { p.d = d; p.dd = -p.dd; } if (tryAct(S, p, raw, ev, 0)) return; } }
    if (p.t >= DODGE.end) { if (p.y > 0) set(p, 'air'); else { set(p, 'idle'); p.vx = 0; } } return;
  }
  if (p.st === 'back') { p.vx *= .9; if (p.t > 18) { set(p, 'idle'); p.vx = 0; } return; }
  if (p.st === 'atk') attack(S, p, o, raw, ev);
  else if (p.st === 'hurt' || p.st === 'gut' || p.st === 'churt' || p.st === 'block' || p.st === 'cblock') {
    p.vx *= .84;
    if (p.t >= p.stun) { set(p, (raw & IN.D) ? 'crouch' : 'idle'); p.vx = 0; p.jh = 0; }
    else if (p.st === 'block' || p.st === 'cblock') p.st = raw & IN.D ? 'cblock' : 'block';
  }
  else if (p.st === 'lie') { p.vx *= .8; if (p.hp > 0 && p.t > (S.ph === 'fight' ? 26 : 9999)) { set(p, 'rise'); p.inv = 26; } }
  else if (p.st === 'rise') { p.vx = 0; if (p.t > 17) { set(p, 'idle'); p.jh = 0; p.cmb = 0; p.cd = 0; } }
  else if (p.st === 'land') { p.vx *= .7; if (p.t >= p.stun) set(p, 'idle'); }
}
function attack(S, p, o, raw, ev) {
  const m = moveOf(p.id, p.mv), t = p.t;
  if (p.mv === 'X') return superMove(S, p, o, m, ev);
  if (p.hit && t > 2 && p.t <= m.s + m.n + 9 && !m.air && m.c < 5 && !(p.y > 0) && tryAct(S, p, raw, ev, m.c)) return;
  if (m.run && !p.seq) { // through them and out the other side; if they were never reached he only skids
    if (t >= m.s - 36) { p.vx = m.run * p.d; const past = (p.x - o.x) * p.d, wall = (p.d > 0 ? p.x >= WORLD - WALL - 6 : p.x <= WALL + 6); if (past > 46 || (wall && past > -70)) { p.seq = 1; p.t = m.s - 6; p.vx = 2 * p.d; return; } if (t >= m.s - 7) { p.seq = 2; p.t = m.s + m.n; p.vx = 4 * p.d; return; } }
  } else if (m.run) p.vx *= .82;
  if (m.trap && t === m.s) { const w = S.p.indexOf(p); if (!un(p, 'traps')) S.sm = S.sm.filter(q => !(q.w === w && q.k === 'trap')); else if (S.sm.filter(q => q.k === 'trap').length > 11) S.sm.shift(); S.sm.push({ k: 'trap', x: Math.max(WALL, Math.min(WORLD - WALL, p.x + 40 * p.d)), y: 0, d: p.d, w, t: un(p, 'traps') ? TRAP.arm : 0, h: 0, u: 0 }); ev('trapset', { x: p.x + 40 * p.d, w }); }
  if (m.takraw && t === m.s) { const w = S.p.indexOf(p); S.sm = S.sm.filter(q => !(q.k === 'ball' && q.w === w)); const n = un(p, 'hot') ? 3 : 1; S.sm.push({ k: 'ball', x: p.x + 34 * p.d, y: 124, vx: BALL.v[n - 1] * p.d, vy: 1.2, d: p.d, w, t: 0, h: 0, u: 0, z: 0, m: n }); ev('kickball', { x: p.x + 34 * p.d, y: 124, w, n }); }
  if (m.hug) hug(S, p, o, m, ev);
  if (m.stick) stick(S, p, o, m, ev);
  if (m.setup || m.typing || m.redo) teach(S, p, o, m, ev);
  if (m.pyprint || m.pyloop || m.pysnake) code(S, p, o, m, ev);
  if (m.preach || m.awaken || m.lecture) sermonize(S, p, o, m, ev);
  if (m.flurry || m.mirage || m.hums) melody(S, p, o, m, ev);
  if (m.rap || m.boombap || m.kalm) spit(S, p, o, m, ev);
  if (m.curse || m.dome || m.callup) order(S, p, o, m, ev);
  if (m.flow && !p.seq) { if (t === 1) p.rc = 0; if (t === m.s) ev('ready_', { x: p.x, w: S.p.indexOf(p) }); if (t === m.s + m.n - 1 && un(p, 'river') && p.rc < 30) { p.rc++; p.t--; } }
  if (m.gum && t === m.s) { const w = S.p.indexOf(p); if (!un(p, 'many')) S.sm = S.sm.filter(q => !(q.k === 'gum' && q.w === w)); S.sm.push({ k: 'gum', x: p.x + 34 * p.d, y: GUM.y, d: p.d, vx: GUM.v * p.d, w, t: 0, h: 0, u: 0 }); ev('gumblow', { x: p.x + 34 * p.d, w }); }
  if (m.stiff) stiff(S, p, o, m, raw, ev);
  if (m.rod) rod(S, p, o, m, ev);
  if (m.needle) needle(S, p, o, m, raw, ev);
  if (m.mist && p.seq) return ambush(S, p, o, ev);
  if (m.wire) wire(S, p, o, m, ev);
  if (m.grind) { if (t === 3) ev('revup', { x: p.x, w: S.p.indexOf(p) }); if (t >= m.s && t < m.s + m.n && (t - m.s) % m.multi === 0) ev('grind', { x: p.x, y: p.y, d: p.d, i: (t - m.s) / m.multi | 0, w: S.p.indexOf(p) }); }
  if (m.mist && t === m.s) { const w = S.p.indexOf(p); S.sm = S.sm.filter(q => !(q.w === w && q.k === 'mist')); S.sm.push({ k: 'mist', x: p.x, y: 0, d: p.d, w, t: 0, h: 0, u: 0 }); ev('mistset', { x: p.x, w }); }
  if (m.bleed && t >= m.s && t < m.s + m.n && (t - m.s) % m.multi === 0) ev('slash', { x: p.x, y: p.y, d: p.d, i: (t - m.s) / m.multi | 0, w: S.p.indexOf(p) });
  if (m.snare && t === m.s) { const w = S.p.indexOf(p), x = Math.max(WALL + 8, Math.min(WORLD - WALL - 8, p.x + FILM.at * p.d)); if (!un(p, 'films')) S.sm = S.sm.filter(q => !(q.w === w && q.k === 'film')); else if (S.sm.filter(q => q.k === 'film').length > 9) S.sm.splice(S.sm.findIndex(q => q.k === 'film'), 1); S.sm.push({ k: 'film', x, y: 0, d: p.d, w, t: 0, h: 0, u: 0, m: o.x }); ev('filmset', { x, w }); }
  if (m.fix && t === m.s) build(S, p, o, raw, ev); if (m.fix && t < m.s && t > 2 && t % 8 === 0) ev('hammer', { x: p.x + 44 * p.d, w: S.p.indexOf(p) });
  if (m.shh) {
    if (t === m.s) { p.seq = un(p, 'mega') || p.vo >= LOUD.top ? 3 : p.vo >= LOUD.mid ? 2 : 1; p.vo = 0; const R = LOUD.reach[p.seq - 1]; let n = 0; for (const q of S.pr) { const a = (q.x - p.x) * p.d; if (q.w !== S.p.indexOf(p) && a > -30 && a < R + 60) { q.dead = 1; n++; ev('erase', { x: q.x, y: q.y }); } } S.pr = S.pr.filter(q => !q.dead); for (const q of S.sm) if (q.k === 'ball' && q.w !== S.p.indexOf(p) && (q.x - p.x) * p.d > -30 && (q.x - p.x) * p.d < R) { q.dead = 1; ev('erase', { x: q.x, y: q.y }); } ev('shh', { x: p.x, y: p.y, w: S.p.indexOf(p), n: p.seq, d: p.d }); }
    if (t >= m.s && t < m.s + m.n && !p.hit) { const i = p.seq - 1, a = (o.x - p.x) * p.d; if (a > -30 && a < LOUD.reach[i] + 21 * sc(o) && o.y < 120) { p.hit = strike(S, p, o, { d: LOUD.dmg[i], hs: 25 + i * 3, bs: 17, kx: 7 + i * 1.5, c: 4, chip: 1, fz: 9 + i * 2 }, o.x, o.y + 96, ev); if (p.hit === 1 && o.hp > 0) { o.mu = LOUD.gag[i]; o.bt = 0; ev('gag', { x: o.x, y: o.y, w: S.p.indexOf(o) }); } } }
  }
  if (m.ram) { if (t === m.s) ev('ram', { x: p.x, w: S.p.indexOf(p), d: p.d }); if (p.hit && t > m.s && t < m.s + m.n) { p.t = m.s + m.n; p.vx *= .12; } }
  if (m.word) {
    if (t === 1) p.seq = raw & IN.D ? 2 : raw & (p.d > 0 ? IN.R : IN.L) ? 1 : 0;
    if (t === m.s) { const a = (o.x - p.x) * p.d, w = S.p.indexOf(p), open = !(o.inv > 0) && o.st !== 'dodge' && o.st !== 'lie' && o.st !== 'rise' && o.st !== 'fly' && o.hp > 0 && !(o.st === 'atk' && o.mv === 'X'); ev('word', { x: p.x, w, n: p.seq, d: p.d });
      if (p.seq === 1) p.go = WORDS.go; else if (p.seq === 2) { if (open && a > -40 && a < WORDS.far) { o.sl = WORDS.stop; ev('slowed', { x: o.x, y: o.y, w: 1 - w }); } }
      else if (open && a > -20 && a < WORDS.near && o.y <= 0) { const g = (o.st === 'guard' || o.st === 'cguard' || o.st === 'block' || o.st === 'cblock') && !un(p, 'hello'); if (g) ev('block', { x: o.x, y: 110, w: 1 - w }); else if (FREE[o.st] || o.st === 'atk' || o.st === 'dash' || o.st === 'land') { set(o, 'hello'); o.mv = ''; o.arm = 0; o.vx = 0; o.bt = 0; o.hit = 0; ev('hi', { x: o.x, w: 1 - w }); } } }
  }
  if (m.mind && t === m.s && o.hp > 0) { const ok = Math.abs(o.x - p.x) < MIND.far && o.y <= 0 && !(o.inv > 0) && o.st !== 'lie' && o.st !== 'rise'; if (ok) { o.im = MIND.life; ev('plant', { w: S.p.indexOf(p) }); } }
  if (m.tape && t === m.s) { const lost = p.h3 - p.hp, x1 = Math.max(WALL, Math.min(WORLD - WALL, p.r3)); ev('rewind', { x: p.x, x1, w: S.p.indexOf(p) }); if (lost > 0) heal(S, p, un(p, 'tape') ? lost : Math.min(TAPE.most, lost * TAPE.back), ev, un(p, 'tape') ? 1e9 : TAPE.cap); p.x = x1; p.inv = 10; p.d = o.x >= p.x ? 1 : -1; p.rc = 0; p.r0 = p.r1 = p.r2 = p.r3 = p.x; p.h0 = p.h1 = p.h2 = p.h3 = p.hp; }
  if (m.decoy && t === m.s) { const w = S.p.indexOf(p); if (!un(p, 'decoys')) S.sm = S.sm.filter(q => !(q.w === w && q.k === 'decoy')); else if (S.sm.filter(q => q.k === 'decoy').length > 9) S.sm.splice(S.sm.findIndex(q => q.k === 'decoy'), 1); S.sm.push({ k: 'decoy', x: p.x, y: 0, d: p.d, w, t: 0, h: 0, u: 0, m: p.bf > 0 ? 1 : 0 }); p.vx = -7.6 * p.d; p.vy = 4; p.y = .1; p.inv = 8; ev('decoy', { x: p.x, w }); }
  if (m.hurl && t === 1) p.seq = p.fu > 0 || un(p, 'heavy') ? 1 + ((S.f >> 2) & 1) : 0;
  if (m.bricks && t === m.s) { ev('notai', { x: p.x, w: S.p.indexOf(p), n: 1 }); BRICK.x.forEach((dx, i) => { const x = p.x + dx * p.d; if (x > WALL && x < WORLD - WALL) S.sm.push({ k: 'brick', x, y: 260, d: p.d, w: S.p.indexOf(p), t: -i * BRICK.gap, h: 0, u: 0, m: i + 1 }); }); }
  if (m.march) { // fingers in his ears, straight at them
    if (t === 4) { ev('shout', { x: p.x, w: S.p.indexOf(p), n: p.eg }); }
    if (!p.seq) { p.vx = t > 7 ? m.march * p.d : 0; if (t >= 12 && t < m.s - 4 && (Math.abs(o.x - p.x) < 80 || t >= m.s - 6)) { p.seq = 1; p.t = m.s - 4; p.vx = 0; return; } } else { p.vx *= .5; if (t >= m.s + m.n) p.arm = 0; }
  }
  if (m.var && t === 1) { p.seq = (Math.imul(S.f + p.hp * 7 + 3, 0x9E3779B1) >>> 13) % 3; ev('luck', { x: p.x, n: p.seq }); }
  if (m.var && t === m.s && m.var[p.seq].vx) p.vx = m.var[p.seq].vx * p.d; if (m.var && t > m.s) p.vx *= .86;
  if (m.copy && t === m.s && (un(p, 'many') || !S.sm.some(q => q.w === S.p.indexOf(p) && q.k === 'shade'))) { const z = shadeOf(o.id, o.ls), x = z.vy && Math.abs(o.x - p.x) < 260 ? o.x - 62 * p.d : p.x + 34 * p.d; S.sm.push({ k: 'shade', x, y: 0, vy: 0, d: p.d, w: S.p.indexOf(p), t: z.from || 0, h: 0, u: 0, m: o.ls }); ev('shade', { x, w: S.p.indexOf(p), first: o.ls ? 0 : 1 }); }
  if (m.ride) ride(S, p, o, m, ev); if (m.dare && t === m.s + m.n && !p.seq) { p.m = Math.min(100, p.m + 8); ev('taunt', { x: p.x, w: S.p.indexOf(p) }); }
  if (m.away && t === awayAt(m)) { const side = o.x >= p.x ? 1 : -1; p.wx = Math.max(WALL, Math.min(WORLD - WALL, o.x + side * 58)); ev('mark', { x: p.wx, w: S.p.indexOf(p) }); }
  if (m.heal && t === m.s) { p.uk++; p.sp = m.haste; heal(S, p, m.heal, ev); ev('haste', { x: p.x, w: S.p.indexOf(p) }); }
  if (p.sp > 0 && !m.fly && !m.air && t > m.s + m.n && S.f % 3 === 0) p.t++;
  if (t === m.s) {
    if (m.vx) p.vx = m.vx * p.d; if (m.vy) { p.vy = m.vy; p.y = .1; }
    if (m.cost && !un(p, 'free') && p.hp > 1 && !S.pr.some(q => q.w === S.p.indexOf(p) && q.k === m.shot)) { p.hp = Math.max(1, p.hp - m.cost); ev('cost', { x: p.x, y: p.y, n: m.cost, w: S.p.indexOf(p) }); }
    if (m.shot) shoot(S, p, m.hurl ? ['chair', 'fridge', 'rock'][p.seq] : m.shot, 0, ev); if (m.sum && !m.warp) call(S, p, m.sum[0], p.x + m.sum[1] * p.d, p.d, 0, ev);
  }
  if (m.warp && t === m.warp) { if (m.sum) call(S, p, m.sum[0], p.x + m.sum[1] * p.d, p.d, 0, ev); const side = o.x >= p.x ? 1 : -1; ev('warp', { x: p.x, y: p.y }); p.x = m.away ? p.wx : Math.max(WALL, Math.min(WORLD - WALL, o.x + side * 58)); p.d = o.x >= p.x ? 1 : -1; ev('warp', { x: p.x, y: p.y, w: 1 }); }
  if (gone(p)) p.inv = 2;
  if (m.warp && t > m.warp - 5 && t < m.warp + 4) p.inv = 2;
  if (m.multi && p.hit && t > m.s && (t - m.s) % m.multi === 0) p.hit = 0;
  if (m.vx && !m.fly && t > m.s + m.n) p.vx *= .75;
  else if (m.vx && !m.fly && !m.low && !m.keep && t > m.s) p.vx *= .88;
  if (m.air) { if (t >= m.s + m.n + m.r) set(p, 'air'); return; }
  if (!m.fly && t >= m.s + m.n + m.r) { if (!p.hit && (m.box || m.grab)) heat(S, p, m.c > 1 ? HEAT.miss : 1, ev); set(p, raw & IN.D ? 'crouch' : 'idle'); p.vx = 0; }
}
function superMove(S, p, o, m, ev) {
  // each seq step replays a normal strike; p.seq counts steps, p.stun holds the step clock
  if (m.mate) return mate(S, p, o, ev);
  if (m.shock) return shock(S, p, o, ev);
  if (m.abduct) return abduct(S, p, o, ev);
  if (m.cage) return cage(S, p, o, ev);
  if (m.blackout) return blackout(S, p, o, ev);
  if (m.tantrum) return tantrum(S, p, o, ev);
  if (m.movie) return movie(S, p, o, ev);
  if (m.noise) return noise_(S, p, o, ev);
  if (m.rig) return rig(S, p, o, ev);
  if (m.goo) return goo(S, p, o, ev);
  if (m.rule) return rule(S, p, o, ev);
  if (m.exam) return exam(S, p, o, ev);
  if (m.king) return king(S, p, o, ev);
  if (m.truth) return lesson9(S, p, o, ev);
  if (m.symph) return symphony(S, p, o, ev);
  if (m.cypher) return cypher(S, p, o, ev);
  if (m.opening) return ceremony(S, p, o, ev);
  if (m.room) return room(S, p, o, ev);
  if (m.cold) return cold(S, p, o, ev);
  if (m.promo) { p.vx = 0; if (p.t < CAST.call) p.inv = Math.max(p.inv, 2); if (p.t === CAST.call) call(S, p, 'runner', p.x + 40 * p.d, p.d, 0, ev); if (p.t >= CAST.end) set(p, 'idle'); return; }
  if (p.t < 5) { p.stun = 0; return; }
  const step = m.seq[p.seq]; if (!step) { set(p, 'idle'); p.vx = 0; return; }
  if (p.stun === 0) {
    p.hit = 0; if (p.seq) ev('whoosh', { x: p.x, y: p.y, c: 3 });
    if (m.volley) shoot(S, p, 'ball', p.seq, ev, p.seq === m.seq.length - 1 ? m.last : m.d);
    if (m.quake) ev('quake', { x: p.x + p.d * 90 });
  }
  if (m.rush) { const gap = Math.abs(o.x - p.x); p.vx = gap > 70 ? p.d * (p.seq ? 6 : 11) : 0; if (!p.seq && !p.hit && gap > 78 && p.t < 26) { p.stun = 1; p.t++; return; } }
  else p.vx = m.quake ? p.d * 1.5 : 0;
  if (m.beam && p.stun === 0 && p.seq === 1) ev('beam', { x: p.x, w: S.p.indexOf(p) });
  p.stun++;
  if (p.stun > step[1]) { p.seq++; p.stun = 0; }
}
function ride(S, p, o, m, ev) { // gallop at them, then jump off and let the horse blow up
  const t = p.t; if (t <= m.s || p.seq) return; p.vx = m.ride * p.d; const ahead = (o.x - p.x) * p.d;
  if (t >= m.s + m.n || (ahead > -20 && ahead < 100) || p.x <= WALL + 4 || p.x >= WORLD - WALL - 4) { p.seq = 1; call(S, p, 'steed', p.x + 40 * p.d, p.d, 0, ev); p.vx = -4 * p.d; p.vy = 6.8; p.y = .1; p.rg = RAGE; ev('rage', { x: p.x, w: S.p.indexOf(p) }); }
}
// what the shadow does: the same move at 80%, or a heavy punch when the skill is not an attack
const shades = {};
function shadeOf(id, ls) {
  const k = KIT[id], sk = ls ? k.sk[ls - 1] : '', key = sk || 'none'; if (shades[key]) return shades[key]; const m = SKILL[sk], q = SKILL.copy.copy; let z;
  if (m && m.run) z = { mv: 1, s: 11, n: 18, r: 8, d: m.d * q, hs: 25, bs: 16, kx: 5, box: [0, 90, 40, 128], vx: 10.5, ko: m.ko };
  else if (m && m.ride) z = { mv: 1, s: 13, n: 24, r: 8, d: 88 * q, hs: 28, bs: 18, kx: 6, box: [0, 100, 0, 104], vx: 9, ko: [3.6, 8] };
  else if (m && m.shot) z = { mv: 1, s: m.s, n: m.n, r: m.r, d: m.d * q, hs: m.hs, bs: m.bs, kx: m.kx, box: m.box, ko: m.ko, shot: SHADESHOT[m.shot], sd: SHOTS[m.shot].d * q };
  else if (m && m.box && !m.march) z = { ...m, mv: 1, d: m.d * q, from: m.warp ? m.warp : 0 };
  else z = { ...BASE.heavy, mv: 0, d: BASE.heavy.d * q };
  return shades[key] = z;
}
function shadeStep(S, q, live, ev) {
  const v = S.p[1 - q.w], z = shadeOf(v.id, q.m), t = ++q.t, up = un(S.p[q.w], 'whole') ? 1 / SKILL.copy.copy : 1, act = t >= z.s && t < z.s + z.n;
  if (t === z.s && z.vy) q.vy = z.vy; if (act && z.vx) q.x += z.vx * q.d; if (z.vy && t >= z.s) { q.y = Math.max(0, q.y + q.vy); q.vy -= GRAV; }
  if (!z.shot && !z.vy && t < z.s && Math.abs(v.x - q.x) > 62) q.x += 5 * q.d; q.x = Math.max(WALL, Math.min(WORLD - WALL, q.x));
  if (t === z.s && z.shot) { const s = SHOTS[z.shot]; S.pr.push({ x: q.x + q.d * 52, y: s.y, vx: s.vx * q.d, vy: s.vy || 0, w: q.w, k: z.shot, t: 0, d: Math.round(z.sd * up), o: q.d, id: S.p[q.w].id, sup: 0 }); ev('shot', { x: q.x, k: z.shot }); }
  if (z.multi && q.h && (t - z.s) % z.multi === 0) q.h = 0;
  if (live && act && z.box && !q.h) { const b = z.box, a = q.d > 0 ? [q.x + b[0], q.x + b[1], q.y + b[2], q.y + b[3]] : [q.x - b[1], q.x - b[0], q.y + b[2], q.y + b[3]], h = hurtBox(v); if (hits(a, h) && strike(S, S.p[q.w], v, { d: z.d * up, hs: z.hs || 24, bs: z.bs || 15, kx: z.kx || 5, ko: z.ko, c: 4, chip: 1 }, Math.max(a[0], Math.min(a[1], v.x)), (Math.max(a[2], h[2]) + Math.min(a[3], h[3])) / 2, ev, { o: q.d })) q.h = 1; }
  if (t > z.s + z.n + z.r) q.dead = 1;
}
function brickStep(S, q, live, ev) { // a shadow, a fall, then a block that soaks up one shot
  const v = S.p[1 - q.w]; if (++q.t < 1) return; if (q.t === 1) ev('shade2', { x: q.x }); const u = (q.t - BRICK.warn) / BRICK.fall; q.y = u <= 0 ? 260 : u >= 1 ? 0 : 260 * (1 - u * u);
  if (q.t === BRICK.warn + BRICK.fall) ev('thud', { x: q.x, m: q.m });
  if (live && !q.h && q.t >= BRICK.warn + 4 && q.t < BRICK.warn + BRICK.fall + 4 && hits([q.x - 26, q.x + 26, q.y, q.y + 50], hurtBox(v)) && strike(S, S.p[q.w], v, { d: 42, hs: 24, bs: 16, kx: 3, c: 4, chip: 1 }, q.x, q.y + 30, ev, { o: q.d })) q.h = 1;
  if (q.t > BRICK.warn + BRICK.fall) for (const r of S.pr) if (!r.dead && r.w !== q.w && Math.abs(r.x - q.x) < 24 + Math.abs(r.vx) / 2 && r.y < 118) { r.dead = 1; q.dead = 1; ev('crumble', { x: q.x, m: q.m }); return; }
  if (q.t > BRICK.warn + BRICK.fall + BRICK.stay) { q.dead = 1; ev('crumble', { x: q.x, m: q.m }); }
}
function decoyStep(S, q, live, ev) { // an empty double: whoever swings at it is standing next to a bomb
  const v = S.p[1 - q.w]; q.t++; if (q.h) { if (q.t >= q.h + DECOY.fuse) { q.dead = 1; ev('pop', { x: q.x, w: q.w, m: q.m }); if (live && Math.abs(v.x - q.x) < DECOY.r + 21 * sc(v) && v.y < 120) strike(S, S.p[q.w], v, { d: 84, hs: 26, bs: 18, kx: 6, ko: [3, 7.4], c: 4, chip: 1 }, v.x, 80, ev, { o: v.x >= q.x ? 1 : -1 }); } return; }
  if (q.t > DECOY.life) { q.dead = 1; ev('popoff', { x: q.x }); return; } if (!live || q.t < DECOY.arm) return;
  for (const r of S.pr) if (!r.dead && r.w !== q.w && Math.abs(r.x - q.x) < 24 + Math.abs(r.vx) / 2 && r.y < 150) { r.dead = 1; q.h = q.t; ev('fooled', { x: q.x, y: r.y, w: q.w }); return; }
  if (v.st !== 'atk' || v.mv === 'X') return; let m = moveOf(v.id, v.mv); if (m.var) m = { ...m, ...m.var[v.seq] }; if (v.t < m.s || v.t >= m.s + m.n) return; const s = sc(v), b = m.grab ? [0, 78, 0, 130] : m.box; if (!b) return;
  if (hits(v.d > 0 ? [v.x + b[0] * s, v.x + b[1] * s, v.y + b[2] * s, v.y + b[3] * s] : [v.x - b[1] * s, v.x - b[0] * s, v.y + b[2] * s, v.y + b[3] * s], [q.x - 20, q.x + 20, 0, 132])) { q.h = q.t; S.hs = 6; ev('fooled', { x: q.x, y: 90, w: q.w }); }
}
// the line flies out at chest height; p.wx is the hook. seq 0 out, 1 caught, 2 coming back empty, 3 a fish, 4 a boot
function rod(S, p, o, m, ev) {
  const t = p.t, w = S.p.indexOf(p), done = k => { p.seq = k; p.t = m.s + m.n; }; if (t < m.s || p.seq > 2 || t >= m.s + m.n) return;
  if (t === m.s) { p.wx = p.x + 40 * p.d; ev('cast', { x: p.x, w }); }
  if (p.seq === 0) {
    p.wx += HOOK.v * p.d; if (!p.hit && Math.abs(o.x - p.wx) < 24 + 12 * sc(o) && o.y < 92) { const r = strike(S, p, o, { d: 34, hs: 40, bs: 15, kx: .2, c: 4, chip: 1, fz: 7 }, o.x, o.y + 92, ev); if (r) { p.hit = r; p.seq = r === 1 && (o.st === 'hurt' || o.st === 'gut' || o.st === 'churt') ? 1 : 2; p.rc = 0; if (p.seq === 1) ev('hooked', { x: o.x, w: 1 - w }); } }
    if (p.seq === 0 && (Math.abs(p.wx - p.x) > HOOK.far || p.wx < 8 || p.wx > WORLD - 8)) p.seq = 2;
  } else if (p.seq === 1) {
    const gap = (o.x - p.x) * p.d; p.rc++; if ((o.st !== 'hurt' && o.st !== 'gut' && o.st !== 'churt') || p.rc > HOOK.max) { done(1); return; } o.t = 0; o.vx = 0; o.stun = 29; p.wx = o.x; if (gap > HOOK.gap) o.x -= Math.min(HOOK.pull, gap - HOOK.gap + 1) * p.d; else done(1);
  } else { p.wx -= 19 * p.d; if ((p.wx - p.x) * p.d < 44) { if (p.hit) return done(2); const fish = un(p, 'lake') || (Math.imul(S.f + p.hp * 5 + 11, 0x9E3779B1) >>> 15) & 1; ev('catch', { x: p.x, w, n: fish ? 1 : 0 }); if (fish) heal(S, p, HOOK.fish, ev, un(p, 'lake') ? 1e9 : HOOK.cap); done(fish ? 3 : 4); } }
}
// one chair, three ideas, always in the same order
function build(S, p, o, raw, ev) {
  const w = S.p.indexOf(p), all = un(p, 'shop'), put = (k, x, t = 0) => { S.sm = S.sm.filter(q => !(q.w === w && q.k === k)); S.sm.push({ k, x: Math.max(WALL, Math.min(WORLD - WALL, x)), y: 0, d: p.d, w, t, h: 0, u: 0 }); }, g = p.gz; p.gz = (g + 1) % 3; ev('built', { x: p.x, w, n: all ? 3 : g });
  if (g === 0 || all) p.sh = GEAR.plank;
  if (g === 2 || all) put('sling', p.x + 46 * p.d);
  if (g === 1 || all) { put('spring', p.x); const F = raw & (p.d > 0 ? IN.R : IN.L), B = raw & (p.d > 0 ? IN.L : IN.R); set(p, 'air'); p.mv = ''; p.y = .1; p.vy = 14.4; p.vx = (B ? -3.2 : F ? 4.6 : 2.4) * p.d; p.inv = 12; p.ad = 0; ev('boing', { x: p.x, w }); }
}
const swinging = (p, x, y) => { if (p.st !== 'atk' || p.mv === 'X') return false; let m = moveOf(p.id, p.mv); if (m.var) m = { ...m, ...m.var[p.seq] }; const b = m.box; return !!b && p.t >= m.s - 1 && p.t < m.s + m.n + 2 && (x - p.x) * p.d > -26 && (x - p.x) * p.d < b[1] + 24 && y > p.y - 10 && y < p.y + 190; };
function ballStep(S, q, live, ev) { // a rally: whoever swings at it owns it
  const own = S.p[q.w], v = S.p[1 - q.w]; q.t++; q.x += q.vx; q.y += q.vy; q.vy -= .2; if (q.y < 13) { q.y = 13; q.vy = Math.abs(q.vy) * .74; if (q.z) { q.vx *= .8; q.b = (q.b || 0) + 1; if (q.b > 3) q.dead = 1; } else if (q.vy < 2.6) q.vy = 2.6; ev('bounce', { x: q.x, w: q.w }); }
  if (q.x < 16 || q.x > WORLD - 16) { q.x = Math.max(16, Math.min(WORLD - 16, q.x)); q.vx = -q.vx * .8; q.z = 1; ev('bounce', { x: q.x, w: q.w }); } if (q.t > BALL.life) q.dead = 1; if (!live || q.dead) { if (q.dead) ev('ballgone', { x: q.x, y: q.y }); return; }
  const shoot_ = (p, w, n) => { q.w = w; q.m = n; q.d = p.d; q.vx = BALL.v[n - 1] * p.d; q.vy = 1.6; q.y = Math.max(70, Math.min(130, q.y)); q.z = 0; q.b = 0; q.h = 0; q.c = 14; S.hs = 5; p.hit = p.hit || 1; ev('kickball', { x: q.x, y: q.y, w, n, re: 1 }); };
  if (q.c > 0) q.c--; else { if (q.z && swinging(own, q.x, q.y)) return shoot_(own, q.w, Math.min(3, q.m + 1)); if (!q.h && swinging(v, q.x, q.y)) return shoot_(v, 1 - q.w, q.m); }
  if (!q.z && !q.h && hits([q.x - 14, q.x + 14, q.y - 14, q.y + 14], hurtBox(v))) { const n = q.m, r = strike(S, own, v, { d: BALL.d[n - 1], hs: 20 + n * 3, bs: 14, kx: 4 + n, ko: n === 3 ? [4.4, 7] : null, c: n === 3 ? 4 : 2, chip: 1, fz: 6 + n }, q.x, q.y, ev, { o: Math.sign(q.vx) || q.d, k: 'ball' }); if (r) { q.h = 1; if (n === 3) { q.dead = 1; ev('ballgone', { x: q.x, y: q.y }); return; } q.z = 1; q.b = 0; q.c = 8; const far = Math.abs(own.x - q.x); q.vx = -Math.sign(q.vx) * Math.max(3, Math.min(6.4, far / 40)); q.vy = 6.2; } }
}
function gearStep(S, q, live, ev) {
  const v = S.p[1 - q.w], own = S.p[q.w]; q.t++;
  if (q.k === 'spring') { if (q.h) { if (q.t > q.h + 30) q.dead = 1; return; } if (q.t > GEAR.spring) { q.dead = 1; ev('scrap', { x: q.x }); return; } if (live && q.t > 34 && v.y <= 0 && Math.abs(v.x - q.x) < 24 && !(v.st === 'dodge' && v.inv > 0) && v.st !== 'caged') { const r = strike(S, own, v, { d: 40, hs: 24, bs: 14, kx: 1, ko: [1.6, 11.5], c: 4, chip: 1 }, v.x, 30, ev, { o: q.d, k: 'spring' }); if (r) { q.h = q.t; ev('boing', { x: q.x, w: q.w }); } } return; }
  if (q.t > GEAR.sling) { q.dead = 1; ev('scrap', { x: q.x }); return; } if (!live) return;
  if (swinging(v, q.x, 50)) { q.dead = 1; v.hit = v.hit || 1; ev('scrap', { x: q.x, hit: 1 }); return; }
  q.d = v.x >= q.x ? 1 : -1; if (GEAR.shots.includes(q.t)) { const z = SHOTS.stone; S.pr.push({ x: q.x + q.d * 20, y: z.y, vx: z.vx * q.d, vy: z.vy, w: q.w, k: 'stone', t: 0, d: z.d, o: q.d, id: own.id, sup: 0 }); ev('sling', { x: q.x, w: q.w }); }
}
function rig(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p); p.vx = 0; p.inv = Math.max(p.inv, 2); const ahead = (o.x - p.x) * p.d;
  if (t === 1) p.wx = p.d; if (t === RIG.cast) ev('cast', { x: p.x, w, big: 1 });
  if (t >= RIG.cast && t < RIG.cast + 8 && !p.hit && (un(p, 'ug') || (ahead > -50 && ahead < RIG.reach && o.y < 100))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === RIG.grab) { const got = p.hit === 1 && !KIT[o.id].iron && o.hp > 0; p.seq = got ? 1 : 2; if (got) ev('hooked', { x: o.x, w: 1 - w }); }
  if (p.seq === 1) {
    const side = p.wx || 1, hold = () => { if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.y = t > RIG.build ? Math.min(44, (t - RIG.build) * 4) : 0; }, mid = Math.max(190, Math.min(WORLD - 190, p.x + side * 130)), to = (x, k) => { p.x += (Math.max(WALL, Math.min(WORLD - WALL, x)) - p.x) * k; };
    if (t < RIG.goal) { if (t === RIG.grab) p.r0 = mid; o.x += (p.r0 - o.x) * .16; hold(); p.d = o.x >= p.x ? 1 : -1; if (t < RIG.away) to(p.r0 - side * 116, .14); else if (t < RIG.run) to(p.r0 - side * 152, .22); else if (t < RIG.shoot) to(p.r0 - side * 92, .12); if (t > RIG.grab) p.d = side; }
    if (t === RIG.build) ev('rigup', { x: p.r0, w }); const i = RIG.hits.indexOf(t); if (i >= 0) { ev('hammer', { x: o.x, w, big: 1, i }); strike(S, p, o, { d: 34, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 2 }, o.x, o.y + 50 + i % 3 * 24, ev); hold(); }
    if (t === RIG.shoot) ev('volley', { x: p.x + side * 50, x1: o.x, y: 86, w }); if (t === RIG.goal) { strike(S, p, o, { d: 300, ko: [9, 9], c: 4, sup: 1, fz: 24 }, o.x, o.y + 80, ev); ev('mate', { x: o.x, y: 110, w, hit: 1 }); }
    if (t >= RIG.end) { set(p, 'idle'); p.seq = 0; } return;
  }
  if (t >= RIG.cut) { set(p, 'idle'); p.seq = 0; }
}
// seq 0 goes straight in, seq 1 disappears for a moment and comes up behind them
function needle(S, p, o, m, raw, ev) {
  const t = p.t, go = Math.min(NEEDLE.go, m.s >> 1), slip = Math.max(go + 1, Math.min(NEEDLE.slip, m.s - 5)); if (t === 1) p.seq = raw & IN.D ? 1 : 0; if (t >= m.s) { p.vx *= .7; return; } if (t < go) return;
  if (!p.seq) { const gap = (o.x - p.x) * p.d; if (t === go) ev('step', { x: p.x }); p.vx = NEEDLE.v * p.d; if (gap < NEEDLE.near && gap > -30) { p.t = m.s - 1; p.vx = 3 * p.d; } return; }
  if (p.seq === 2) { p.vx = 0; return; } p.inv = Math.max(p.inv, 2); if (t === go) ev('slink', { x: p.x, y: p.y }); if (t < slip) return;
  const side = o.x >= p.x ? 1 : -1, back = o.x + side * 84; if (Math.abs(o.x - p.x) > NEEDLE.far) p.x = Math.max(WALL, Math.min(WORLD - WALL, p.x + 200 * p.d)); else p.x = back < WALL || back > WORLD - WALL ? o.x - side * 84 : back;
  p.d = o.x >= p.x ? 1 : -1; p.t = m.s - 5; p.seq = 2; p.inv = 0; ev('slink', { x: p.x, y: p.y, w: 1 });
}
function filmStep(S, q, live, ev) { // hangs across the lane; walking, running or jumping low into it ends on the floor
  const v = S.p[1 - q.w], own = S.p[q.w], was = q.m; q.m = v.x; q.t++; if (q.h) { if (q.t > q.h + 26) q.dead = 1; return; } if (q.t > FILM.life) { q.dead = 1; ev('filmoff', { x: q.x }); return; }
  if (!live || q.t < FILM.arm || v.y > FILM.h || v.hp <= 0) return; const through = Math.abs(v.x - was) < 40 && (was - q.x) * (v.x - q.x) < 0; if (!through && Math.abs(v.x - q.x) > 9 + Math.abs(v.vx)) return;
  if ((v.st === 'dodge' && v.inv > 0) || v.st === 'lie' || v.st === 'rise' || v.st === 'fly' || v.st === 'caged' || v.st === 'float' || v.st === 'netted' || (v.st === 'atk' && v.mv === 'X') || gone(v)) return;
  const go = Math.sign(v.vx) || -q.d, held = v.dz, r = strike(S, own, v, { d: 34, hs: 20, bs: 14, kx: .2, c: 4, chip: 1, fz: 8 }, v.x, v.y + 60, ev, { o: go }); if (!r) return; q.h = q.t; q.u = go; if (r !== 1 || v.hp <= 0) { ev('filmoff', { x: q.x }); return; }
  if (v.st === 'hurt' || v.st === 'gut' || v.st === 'churt' || v.st === 'fly') { set(v, 'netted'); v.stun = held ? FILM.again : FILM.hold; v.dz = 1; v.jh = 0; v.d = -go; v.vx = go * 3; v.vy = Math.min(v.vy, 0); ev('netted', { x: v.x, y: v.y, w: 1 - q.w }); }
}
// out almost at once, back with somebody on the end of it
function wire(S, p, o, m, ev) {
  const t = p.t, w = S.p.indexOf(p), done = k => { p.seq = k; p.t = m.s + m.n; }; if (t < m.s || p.seq > 2 || t >= m.s + m.n) return;
  if (t === m.s) { p.wx = p.x + 50 * p.d; ev('lash', { x: p.x, w }); }
  if (p.seq === 0) {
    p.wx += WIRE.v * p.d; if (!p.hit && Math.abs(o.x - p.wx) < 24 + 12 * sc(o) && o.y < 84) { const r = strike(S, p, o, { d: 38, hs: 40, bs: 16, kx: .2, c: 4, chip: 1, fz: 7 }, o.x, o.y + 92, ev); if (r) { p.hit = r; p.rc = 0; p.seq = r === 1 && (o.st === 'hurt' || o.st === 'gut' || o.st === 'churt') ? 1 : 2; if (p.seq === 1) ev('snagged', { x: o.x, w: 1 - w }); } }
    if (p.seq === 0 && (Math.abs(p.wx - p.x) > WIRE.far || p.wx < 8 || p.wx > WORLD - 8)) p.seq = 2;
  } else if (p.seq === 1) {
    const gap = (o.x - p.x) * p.d; p.rc++; if (o.st !== 'hurt' && o.st !== 'gut' && o.st !== 'churt') { done(1); return; } o.t = 0; o.vx = 0; o.stun = 20; p.wx = o.x;
    if (gap > WIRE.gap && p.rc <= WIRE.max) o.x -= Math.min(WIRE.pull, gap - WIRE.gap + 1) * p.d; else { const held = o.dz && !un(p, 'snag'); o.stun = held ? WIRE.again : WIRE.stun; if (!held) { o.dz = 1; o.st = 'gut'; ev('dizzy', { x: o.x, y: o.y, w: 1 - w }); } done(1); }
  } else { p.wx -= 34 * p.d; if ((p.wx - p.x) * p.d < 50) done(2); }
}
const mistOf = (S, p) => S.sm.find(q => q.k === 'mist' && q.w === S.p.indexOf(p) && !q.h && q.t >= MIST.in && Math.abs(q.x - p.x) < MIST.r);
function mistStep(S, q, live) { const v = S.p[1 - q.w]; q.t++; if (q.h && q.t > q.h + 24) { q.dead = 1; return; } if (q.t > MIST.life) { q.dead = 1; return; } if (live && !q.h && q.t >= MIST.in && v.hp > 0 && v.y < 120 && Math.abs(v.x - q.x) < MIST.r) v.fr = Math.max(v.fr, FROST.mist); }
function ambush(S, p, o, ev) { // the blow went through mist; the answer comes from behind
  const t = p.t, w = S.p.indexOf(p); p.vx = 0; if (t < MIST.hit) p.inv = Math.max(p.inv, 2);
  if (t === MIST.go) { const side = o.x >= p.x ? 1 : -1, back = o.x + side * 86; p.x = back < WALL || back > WORLD - WALL ? o.x - side * 86 : back; p.d = o.x >= p.x ? 1 : -1; ev('slink', { x: p.x, y: 0, w: 1 }); }
  if (t === MIST.hit) { const a = (o.x - p.x) * p.d; if (a > -20 && a < 128 && o.y < 110) p.hit = strike(S, p, o, { d: MIST.d, hs: 28, bs: 16, kx: 3.4, c: 4, chip: 1, frost: FROST.saw, fz: 12 }, o.x, o.y + 96, ev); }
  if (t >= MIST.end) { set(p, 'idle'); p.seq = 0; }
}
function cold(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p); p.vx = 0; p.inv = Math.max(p.inv, 2);
  if (t === 1) ev('gloves', { x: p.x, w }); if (t === COLD.act) ev('stalk', { x: p.x, w });
  if (t >= COLD.act && t < COLD.grab && !p.hit) {
    const all = un(p, 'ug'); if (all || t === COLD.act) p.d = o.x >= p.x ? 1 : -1; if (t === COLD.act) p.rc = 0; const gap = (o.x - p.x) * p.d; if (gap > 60) p.x += Math.min(COLD.v, gap - 56) * p.d; else if (gap < -40) p.x += 9 * p.d; // one straight run: guard it, jump it, or slip past it
    if (gap > -40 && gap < 84 && (all || o.y < 84)) { if (all) { o.inv = 0; o.y = 0; o.vy = 0; } p.stun = o.hp; const r = strike(S, p, o, { d: 30, hs: 90, bs: 22, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 8 }, o.x, 96, ev); if (r) { p.hit = r; p.t = COLD.grab - 1; return; } }
    if (gap < 84 && ++p.rc > 5 && !all) { p.hit = 3; p.t = COLD.grab - 1; return; } // one reach, and it is over
  }
  if (t === COLD.grab) {
    const got = p.hit === 1 && !KIT[o.id].iron && o.hp > 0; p.seq = !got ? 2 : p.stun < KIT[o.id].hp * COLD.low || un(p, 'freezer') ? 3 : 1; p.wx = p.d;
    if (got) { p.r0 = Math.max(210, Math.min(WORLD - 210, (p.x + o.x) / 2)); ev('coldroom', { x: p.r0, w }); } else if (o.hp > 0) ev('whoosh', { x: p.x, y: 0, c: 4 });
  }
  if (p.seq === 1 || p.seq === 3) {
    const side = p.wx || 1, x0 = p.r0, hold = () => { if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.y = 0; }; if (t < COLD.chop) { hold(); o.x += (x0 - o.x) * .3; o.d = -side; } p.d = side;
    if (t < COLD.walk) p.x += (x0 - side * COLD.far - p.x) * .24;
    else if (t < COLD.show) { const k = (t - COLD.walk) / COLD.step, n = k | 0, u = Math.min(1, (k - n) * 1.5); p.x = x0 - side * (COLD.far - (COLD.far - COLD.near) * (n + u * u * (3 - 2 * u)) * COLD.step / (COLD.show - COLD.walk)); if ((t - COLD.walk) % COLD.step === 0) ev('coldstep', { x: p.x, w, d: side }); }
    if (t === COLD.shut) ev('doors', { x: x0, w }); if (t === COLD.hang) ev('hung', { x: x0, w: 1 - w }); if (t === COLD.show) ev('glint', { x: p.x, w });
    const i = COLD.cuts.indexOf(t); if (i >= 0) { strike(S, p, o, { d: 20, hs: 90, kx: .1, c: 4, sup: 1, sure: 1, keep: 1, fz: 7 }, o.x, 70 + i * 24, ev); hold(); ev('incise', { x: o.x, y: 66 + i * 26, d: side, i, w }); }
    if (t === COLD.start) ev('revup', { x: p.x, w, n: 1 }); if (t === COLD.rev) ev('revup', { x: p.x, w, n: 2 }); if (t >= COLD.rev && t < COLD.chop && t % 5 === 0) ev('rattle', { x: p.x, w });
    if (t >= COLD.chop - 8 && t < COLD.chop) p.x += (x0 - side * 62 - p.x) * .34;
    if (t === COLD.chop) { strike(S, p, o, { d: 262, kill: p.seq === 3 ? 1 : 0, ko: [8.5, 7], c: 4, sup: 1, sure: 1, fz: 26 }, o.x, 84, ev); ev('shatter', { x: x0, w, d: side }); ev('mate', { x: o.x, y: 84, w, hit: 1 }); if (o.hp > 0) o.fr = FROST.saw; }
    if (t >= COLD.end) { set(p, 'idle'); p.seq = 0; } return;
  }
  if (p.seq === 2 && p.hit === 1 && t === COLD.grab + 12 && o.hp > 0) strike(S, p, o, { d: 130, hs: 30, kx: 7, c: 4, sup: 1, sure: 1, fz: 12 }, o.x, 90, ev);
  if (t >= COLD.cut) { set(p, 'idle'); p.seq = 0; }
}
function room(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p); p.vx = 0; p.inv = Math.max(p.inv, 2);
  if (t === 1) ev('gloves', { x: p.x, w }); if (t === ROOM.act) ev('stalk', { x: p.x, w });
  if (t >= ROOM.act && t < ROOM.grab && !p.hit) { // no range, no guard, no dodge: he simply arrives
    const all = un(p, 'ug'); if (all || t === ROOM.act) p.d = o.x >= p.x ? 1 : -1; if (t === ROOM.act) p.rc = 0; const gap = (o.x - p.x) * p.d; if (gap > 60) p.x += Math.min(ROOM.v, gap - 56) * p.d; else if (gap < -40) p.x += 9 * p.d; // one straight run: guard it, jump it, or slip past it
    if (gap > -40 && gap < 84 && (all || o.y < 84)) { if (all) { o.inv = 0; o.y = 0; o.vy = 0; } p.stun = o.hp; const r = strike(S, p, o, { d: 30, hs: 90, bs: 22, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 8 }, o.x, 96, ev); if (r) { p.hit = r; p.t = ROOM.grab - 1; return; } }
    if (gap < 84 && ++p.rc > 5 && !all) { p.hit = 3; p.t = ROOM.grab - 1; return; } // one reach, and it is over
  }
  if (t === ROOM.grab) {
    const got = p.hit === 1 && !KIT[o.id].iron && o.hp > 0; p.seq = !got ? 2 : p.stun < KIT[o.id].hp * ROOM.low || un(p, 'butcher') ? 3 : 1; p.wx = p.d;
    if (got) { p.r0 = Math.max(210, Math.min(WORLD - 210, (p.x + o.x) / 2)); ev('roomup', { x: p.r0, w, n: p.seq }); } else if (o.hp > 0) ev('whoosh', { x: p.x, y: 0, c: 4 });
  }
  if (p.seq === 1 || p.seq === 3) {
    const side = p.wx || 1, x0 = p.r0; if (t < ROOM.chop) { if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.y = 0; o.x += (x0 - o.x) * .3; o.d = -side; }
    p.d = side; if (t < ROOM.walk) p.x += (x0 - side * ROOM.far - p.x) * .24;
    else if (t < ROOM.raise) { const k = (t - ROOM.walk) / ROOM.step, n = k | 0, u = Math.min(1, (k - n) * 1.5); p.x = x0 - side * (ROOM.far - (ROOM.far - ROOM.near) * (n + u * u * (3 - 2 * u)) * ROOM.step / (ROOM.raise - ROOM.walk)); if ((t - ROOM.walk) % ROOM.step === 0) ev('tread', { x: p.x, w, d: side }); }
    if (t === ROOM.tie) ev('tied', { x: x0, w: 1 - w }); if (t === ROOM.swing) { strike(S, p, o, { d: 40, hs: 90, kx: .1, c: 4, sup: 1, sure: 1, keep: 1, fz: 10 }, o.x, 78, ev); set(o, 'caged'); ev('crackpost', { x: x0, w, d: side }); } if (t === ROOM.face) ev('raise', { x: p.x, w }); if (t === ROOM.leap) ev('whoosh', { x: p.x, y: 0, c: 5 });
    if (t >= ROOM.leap && t < ROOM.chop) p.x += (x0 - side * 76 - p.x) * .3;
    if (t === ROOM.chop) { strike(S, p, o, { d: 225, kill: p.seq === 3 ? 1 : 0, ko: [8.5, 7], c: 4, sup: 1, sure: 1, fz: 24 }, o.x, 84, ev); ev('felled', { x: x0, w, d: side }); ev('mate', { x: o.x, y: 84, w, hit: 1 }); }
    if (t >= ROOM.end) { set(p, 'idle'); p.seq = 0; } return;
  }
  if (p.seq === 2 && p.hit === 1 && t === ROOM.grab + 12 && o.hp > 0) strike(S, p, o, { d: 130, hs: 30, kx: 7, c: 4, sup: 1, sure: 1, fz: 12 }, o.x, 90, ev); // somebody who cannot be tied up gets one plain swing
  if (t >= ROOM.cut) { set(p, 'idle'); p.seq = 0; }
}
function sati(S, p, n, ev) { if (!KIT[p.id].sage || p.sat >= 100) return; p.sat = Math.min(100, p.sat + n); if (p.sat >= 100) ev('clear9', { x: p.x, y: p.y, w: S.p.indexOf(p) }); }
const clearOf = p => { const k = p.sat >= 100 ? 1 : 0; if (k) p.sat = 0; return k; };
function sermonize(S, p, o, m, ev) {
  const t = p.t, w = S.p.indexOf(p), u = t - m.s;
  if (m.preach) { if (t === 3) ev('inhale9', { x: p.x, w }); if (u !== 0) return; p.pf = clearOf(p); S.pr.push({ x: p.x + p.d * 54, y: 92, vx: 8.6 * p.d, vy: 0, w, k: 'sermon', t: 0, d: p.pf ? OWAT.big : OWAT.d, o: p.d, id: p.id, sup: 0, big: p.pf, i: (S.f >> 3) % 6 }); ev('preach9', { x: p.x + p.d * 54, w, big: p.pf }); return; }
  if (m.awaken) { // somebody touched the pot: now it answers
    if (p.seq !== 1 || t !== m.s + m.n + WAKE.wait) return; p.seq = 2; p.d = o.x >= p.x ? 1 : -1; ev('gong9', { x: p.x + p.d * 40, w, big: p.pf }); if (Math.abs(o.x - p.x) > WAKE.reach || o.hp <= 0) return;
    strike(S, p, o, { d: p.pf ? WAKE.big : WAKE.d, hs: 26, kx: 5, ko: [4.8, 5.4], c: 4, gb: 1, fz: 13 }, o.x, o.y + 90, ev); return; }
  // five points, each with a reason: pot, finger, pot, finger, pot
  if (t === m.s) { p.pf = clearOf(p); p.rc = 0; ev('whoosh', { x: p.x, mv: 'S2' }); } if (u < 0 || u >= m.n) return; const gap = (o.x - p.x) * p.d; p.vx = gap > 58 ? (u < 10 ? 7.4 : 1.6) * p.d : 0; const i = LECT.at.indexOf(u); if (i < 0) return;
  ev('point9', { x: p.x + p.d * 52, y: 96, w, i }); if (gap < -12 || gap > LECT.reach || o.y > 96) return; const last = i === 4, all = un(p, 'empty');
  if (strike(S, p, o, { d: Math.round(LECT.d[i] * (p.pf ? LECT.big : 1)), hs: last ? 23 : 17, bs: last ? 15 : 12, kx: last ? 6.6 : .9, c: last ? 3 : 2, fz: last ? 9 : 4, chip: 1, sap: all ? 100 : Math.min(LECT.sap, Math.ceil(o.m)) }, o.x, i & 1 ? 112 : 92, ev) === 1) p.rc++;
}
function lesson9(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p), ahead = (o.x - p.x) * p.d; p.vx = 0; p.inv = Math.max(p.inv, 2);
  if (t === 1) { p.wx = p.d; p.arw = o.arw = 0; ev('inhale9', { x: p.x, w, big: 1 }); } if (t === TRUTH.act) ev('roar9', { x: p.x + p.d * 50, w, d: p.d });
  if (t >= TRUTH.act && t < TRUTH.act + 8 && !p.hit && (un(p, 'ug') || (ahead > -50 && ahead < TRUTH.reach && o.y < 100))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === TRUTH.grab) { p.seq = p.hit === 1 && !KIT[o.id].iron && o.hp > 0 ? (p.trp ? 3 : 1) : 2; if (p.seq !== 2) { p.trp = 1; p.r0 = Math.max(290, Math.min(WORLD - 290, p.x + (p.wx || 1) * 150)); ev('dark9', { x: o.x, w }); } }
  if (p.seq !== 1 && p.seq !== 3) { if (t >= TRUTH.cut) { set(p, 'idle'); p.seq = 0; } return; }
  const C = truOf(p), side = p.wx || 1, B = C.bangs, pin = () => { o.y = 0; set(o, 'caged'); o.vx = o.vy = 0; o.d = -side; };
  if (t < C.blow) { o.x += (p.r0 - o.x) * .3; if (o.y > 0) o.y = Math.max(0, o.y - 5); if (o.st !== 'caged') set(o, 'caged'); o.vx = o.vy = 0; o.d = -side; }
  // he rises while he talks and comes down with the pot. the height is set by hand, so gravity never lands him
  const top = C.fall - 12, up = t < TRUTH.grab ? 0 : t < top ? Math.min(1, (t - TRUTH.grab) / 14) : Math.max(0, 1 - (t - top) / 12); p.y = up > 0 ? Math.round(96 * (1 - (1 - up) ** 2)) : 0; p.vy = 0; p.x += (p.r0 - side * (t < top ? 128 : 150) - p.x) * .2; p.d = side;
  const i = C.words.indexOf(t); if (i >= 0) { ev('word9', { x: o.x, y: 90, w, i, n: C.words.length }); strike(S, p, o, { d: C.wd, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 2 }, o.x, 90, ev); pin(); }
  if (t === C.fall) { ev('crash9', { x: p.r0, w }); strike(S, p, o, { d: C.crash, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 8 }, o.x, 60, ev); pin(); }
  // one try per bang: pressed just before it counts, earlier is a miss
  for (const q of [p, o]) { if (!(q.tap & (q === p ? IN.P | IN.K | IN.H : IN.B))) continue; const k = B.findIndex(h => h >= t && t >= h - TRUTH.show); if (k < 0 || q.arw >> k * 2 & 3) continue; const ok = t >= B[k] - TRUTH.near; q.arw |= (ok ? 1 : 2) << k * 2; ev('beat9', { x: q.x, y: q.y, w: q === p ? w : 1 - w, ok: ok ? 1 : 0, me: q === p ? 1 : 0 }); }
  const k = B.indexOf(t); if (k >= 0) { const A = (p.arw >> k * 2 & 3) === 1, G = (o.arw >> k * 2 & 3) === 1; ev('bang9', { x: p.r0, w, i: k, a: A ? 1 : 0, g: G ? 1 : 0 }); strike(S, p, o, { d: Math.round(C.bd * (A ? TRUTH.up : 1) * (G ? TRUTH.dn : 1)), hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 2 }, o.x, 70, ev); pin(); }
  if (C.hush && t === C.hush) ev('hush99', { x: p.r0, w });
  if (t === C.blow) { const live_ = o.hp > 0; ev('burst9', { x: p.r0, w }); strike(S, p, o, { d: C.last, ko: [1.8, 7], c: 4, sup: 1, fz: 24 }, o.x, 60, ev, { o: side, k: 'pot' }); ev('mate', { x: o.x, y: 40, w, hit: 1 }); if (live_ && o.hp > 0) o.cnf = un(p, 'lost') ? 300 : SAGE.lost; if (live_) p.m = Math.min(100, p.m + TRUTH.back); }
  if (t >= C.end) { set(p, 'idle'); p.seq = 0; }
}
const noteOf = k => { let h = 1; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) % 9973; return h; };
function note9(S, p, key, ev) { if (!KIT[p.id].silk || !key) return; const h = noteOf(key); if (h === p.lmv) return; p.lmv = h; if (p.nts >= SILK.notes) return; p.nts++; ev(p.nts >= SILK.notes ? 'chord' : 'note9', { x: p.x, y: p.y, w: S.p.indexOf(p), n: p.nts }); }
const chordOf = p => { const k = p.nts >= SILK.notes ? 1 : 0; if (k) { p.nts = 0; p.lmv = 0; } return k; };
const DEBUFF = ['sca', 'slo', 'gm', 'tg', 'rk', 'sl', 'sd', 'mu', 'cu', 'im'];
function melody(S, p, o, m, ev) {
  if (p.t === 2 && p.hum > 0) p.t += SILK.quick; const t = p.t, w = S.p.indexOf(p), u = t - m.s;
  if (m.flurry) { // eight small ones and a big one, without breathing
    if (u < 0) return; if (u === 0) { p.pf = chordOf(p); p.rc = 0; ev('flow9', { x: p.x, w, big: p.pf }); } p.vx = u < m.n ? 1.1 * p.d : 0; const N = p.pf ? FLUR.more : FLUR.n, g = p.pf ? 4 : FLUR.gap; if (u % g || u / g >= N) return;
    const i = u / g, last = i === N - 1; S.pr.push({ x: p.x + p.d * 42, y: [104, 92, 112, 98, 88, 108][i % 6], vx: 11.4 * p.d, vy: 0, w, k: last ? 'crest' : 'wavelet', t: 0, d: last ? FLUR.last : FLUR.d, o: p.d, id: p.id, sup: 0, i }); ev('sing', { x: p.x + p.d * 42, i, w, last: last ? 1 : 0 }); return; }
  if (m.mirage) { // gone before it lands, and already standing on the other side
    if (u === 0) { p.pf = chordOf(p); const a = (o.x - p.x) * p.d, near = a > -20 && a < MIRA.far; p.r3 = Math.max(WALL, Math.min(WORLD - WALL, near ? o.x + 58 * p.d : p.x + 210 * p.d)); p.wx = near ? 1 : 0; p.inv = MIRA.inv; ev('gone9', { x: p.x, y: p.y, w, to: p.r3 }); }
    if (un(p, 'ghosted') && u > 0) p.inv = Math.max(p.inv, 2); if (u === MIRA.in_) { p.x = p.r3; p.d = o.x >= p.x ? 1 : -1; ev('here9', { x: p.x, w }); }
    if (u === MIRA.hit && !p.hit) { const a = (o.x - p.x) * p.d; if (a > -16 && a < 88 && o.y < 92) { p.hit = strike(S, p, o, { d: p.pf ? MIRA.big : MIRA.d, hs: 24, bs: 15, kx: 4.6, c: 3, chip: 1, fz: 9 }, o.x, 104, ev); if (p.hit === 1) o.slo = p.pf ? SILK.slowbig : SILK.slow; } } return; }
  if (u === 0) { p.pf = chordOf(p); for (const q of DEBUFF) p[q] = 0; if (un(p, 'aegis')) p.arm = 3; ev('hush9', { x: p.x, y: p.y, w, big: p.pf }); } if (u < 0 || u >= m.n) return; // stands there with his eyes shut. touch him and the song stops
  if (u % HUMS.every === HUMS.every - 1) { heal(S, p, p.pf ? HUMS.big : HUMS.hp, ev, SILK.cap); ev('humnote', { x: p.x, y: p.y, w, i: u / HUMS.every | 0 }); } if (u === m.n - 1) { p.hum = p.pf ? SILK.humbig : SILK.hum; ev('quick9', { x: p.x, y: p.y, w }); }
}
function symphony(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p), ahead = (o.x - p.x) * p.d; p.vx = 0; p.inv = Math.max(p.inv, 2);
  if (t === 1) { p.wx = p.d; p.arw = o.arw = 0; ev('strum', { x: p.x, w }); } if (t === SYM.act) ev('lift9', { x: p.x, w, d: p.d });
  if (t >= SYM.act && t < SYM.act + 8 && !p.hit && (un(p, 'ug') || (ahead > -50 && ahead < SYM.reach && o.y < 100))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === SYM.grab) { p.seq = p.hit === 1 && !KIT[o.id].iron && o.hp > 0 ? (p.syp ? 3 : 1) : 2; if (p.seq !== 2) { p.syp = 1; p.sdg = ((S.f * 73 + o.hp * 31 + (p.x | 0) * 7) >>> 0) % 256; p.r0 = Math.max(270, Math.min(WORLD - 270, p.x + (p.wx || 1) * SYM.side)); ev('float9', { x: o.x, w: 1 - w }); } }
  if (p.seq !== 1 && p.seq !== 3) { if (t >= SYM.cut) { set(p, 'idle'); p.seq = 0; } return; }
  const C = symOf(p), H = C.at, N = H.length, side = p.wx || 1;
  // arw keeps two bits per pass: 0 nothing yet, 1 right, 2 wrong
  for (const q of [p, o]) { const k = q.tap & 15; if (!k) continue; const i = H.findIndex(h => h > t && t >= h - SYM.show); if (i < 0 || q.arw >> i * 2 & 3) continue; const ok = k === 1 << symDir(p, i); q.arw |= (ok ? 1 : 2) << i * 2; ev('arrow9', { x: q.x, y: q.y, w: q === p ? w : 1 - w, ok: ok ? 1 : 0, me: q === p ? 1 : 0 }); }
  if (t < C.end_) { const up = t < SYM.grab + 6 ? 0 : 36; o.x += (p.r0 - o.x) * .34; o.y += (up - o.y) * .2; if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.d = -side; }
  // from one side to the other, N times
  let i = -1; for (const h of H) if (t >= h - 9) i++; const s = i < 0 ? -side : (i & 1 ? -side : side), to = p.r0 + s * SYM.side; if (t < C.turn) { p.x += (to - p.x) * (i < 0 ? .16 : .3); p.d = i < 0 ? side : s; } else { p.x += (p.r0 + (N & 1 ? side : -side) * SYM.side - p.x) * .3; p.d = N & 1 ? side : -side; }
  if (H.includes(t)) ev('pass9', { x: o.x, y: o.y, w, i: H.indexOf(t) }); if (t === C.turn) ev('silence', { x: o.x, w }); if (t === C.snap) ev('snap9', { x: p.x, y: p.y, w });
  const k = (t - C.snap) / C.gap; if (k >= 0 && k < N && k === (k | 0)) { const y = o.y, A = (p.arw >> k * 2 & 3) === 1, G = (o.arw >> k * 2 & 3) === 1; ev('cut9', { x: o.x, y: o.y, w, i: k, a: A ? 1 : 0, g: G ? 1 : 0 }); strike(S, p, o, { d: Math.round(C.d * (A ? SYM.up : 1) * (G ? SYM.dn : 1)), hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 2 }, o.x, o.y + 70, ev); o.y = y; set(o, 'caged'); o.vx = 0; o.vy = 0; }
  if (t === C.end_) { const live_ = o.hp > 0; strike(S, p, o, { d: C.blow, ko: [1.6, 6.4], c: 4, sup: 1, fz: 24 }, o.x, o.y + 60, ev, { o: side, k: 'moon' }); ev('mate', { x: o.x, y: o.y + 40, w, hit: 1 }); if (live_) p.m = Math.min(100, p.m + SYM.back); }
  if (t >= C.end) { set(p, 'idle'); p.seq = 0; }
}
function smoke(S, p, n, ev) { if (!KIT[p.id].kain || p.smo >= 100) return; p.smo = Math.min(100, p.smo + n); if (p.smo >= 100) ev('smoked', { x: p.x, y: p.y, w: S.p.indexOf(p) }); }
const drag9 = p => { const k = p.smo >= 100 ? 1 : 0; if (k) p.smo = 0; return k; };
function spit(S, p, o, m, ev) {
  const t = p.t, w = S.p.indexOf(p), u = t - m.s, a = (o.x - p.x) * p.d;
  if (m.rap) { // one straight line of sound. with the smoke behind it, hands up is not enough
    if (t === 6) ev('breathin', { x: p.x, w }); if (u === 0) { p.pf = drag9(p); ev('punch', { x: p.x, y: p.y, d: p.d, w, big: p.pf, n: S.f % 6 }); } if (u < 0 || u >= m.n || p.hit) return;
    const f = RAP.from + u * RAP.v * (p.pf ? 1.16 : 1); if (a > (u ? f - RAP.v * 2.2 : -12) && a < f && o.y < 92) p.hit = strike(S, p, o, { d: p.pf ? RAP.big : RAP.d, hs: 23, bs: 17, kx: p.pf ? 11 : 8.6, c: 3, chip: 1, gb: p.pf || un(p, 'rawgb') ? 1 : 0, fz: 9 }, o.x, 104, ev, { o: p.d, k: 'rapwave' }); return; }
  if (m.boombap) { // boom, then bap. only the ground shakes: be off it
    if (u !== 0 && u !== BOOM.gap) return; const i = u ? 1 : 0; if (!i) p.pf = drag9(p); const r = BOOM.r[i] + (p.pf ? BOOM.more : 0); ev('bapstomp', { x: p.x, w, i, r, big: p.pf });
    if (Math.abs(o.x - p.x) < r && o.y < 20) strike(S, p, o, { d: Math.round(BOOM.d[i] * (p.pf ? BOOM.big : 1)), hs: 27, bs: 17, kx: i ? 5 : .4, ...(i ? { ko: [4, 5.2] } : {}), c: i ? 4 : 2, chip: 1, fz: i ? 11 : 6 }, o.x, 40, ev, { o: o.x >= p.x ? 1 : -1, k: 'bap' }); return; }
  if (t === 1) p.rc = 0; if (t === m.s) ev('stillness', { x: p.x, w }); if (!p.seq && t === m.s + m.n - 1 && un(p, 'chill') && p.rc < 30) { p.rc++; p.t--; }
  if (p.seq !== 1 || t !== m.s + m.n + KALM.wait) return; p.seq = 2; const far = Math.abs(o.x - p.x); if (far > KALM.reach || o.hp <= 0) return; p.d = o.x >= p.x ? 1 : -1; p.x = Math.max(WALL, Math.min(WORLD - WALL, o.x - 64 * p.d)); ev('coldhit', { x: o.x, y: o.y + 104, w, big: p.pf });
  if (strike(S, p, o, { d: p.pf ? KALM.big : KALM.d, hs: 26, kx: 5, ko: [5.4, 4.8], c: 4, gb: 1, fz: 13 }, o.x, o.y + 104, ev) === 1) o.sca = SCARE.life;
}
function cypher(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p), ahead = (o.x - p.x) * p.d; p.vx = 0; p.inv = Math.max(p.inv, 2);
  if (t === 1) { p.wx = p.d; p.bjd = o.bjd = -1; ev('feedback', { x: p.x, w }); } if (t === CYP.act) ev('lashed', { x: p.x, w, d: p.d });
  if (t >= CYP.act && t < CYP.act + 8 && !p.hit && (un(p, 'ug') || (ahead > -50 && ahead < CYP.reach && o.y < 100))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === CYP.grab) { p.seq = p.hit === 1 && !KIT[o.id].iron && o.hp > 0 ? (p.cyp ? 3 : 1) : 2; if (p.seq !== 2) { p.cyp = 1; p.r0 = Math.max(250, Math.min(WORLD - 250, p.x + (p.wx || 1) * CYP.side)); ev('bound9', { x: o.x, w: 1 - w }); } }
  if (p.seq !== 1 && p.seq !== 3) { if (t >= CYP.cut) { set(p, 'idle'); p.seq = 0; } return; }
  const C = cypOf(p), H = C.hits, side = p.wx || 1;
  // pressing along. one answer per beat: too early counts as missing it
  for (const q of [p, o]) { if (!(q.tap & (q === p ? IN.P | IN.H | IN.K : IN.B))) continue; const i = H.findIndex((h, k) => k < C.beats && h > t); if (i < 0 || (q.bjd >> 1) >= i || (i && t - H[i - 1] < CYP.late) || t < H[0] - 24) continue; const ok = H[i] - t <= CYP.on ? 1 : 0; q.bjd = i * 2 + ok; ev(ok ? 'onbeat' : 'offbeat', { x: q.x + (q === p ? -side : side) * 64, y: q.y, w: q === p ? w : 1 - w, i }); }
  if (t < C.slam) { let i = -1; for (const q of H) if (t >= q) i++; const s = i < 0 ? 99 : t - H[i], up = t < CYP.grab + 8 ? 0 : t < C.fall ? 40 + (i >= 0 ? 20 * Math.max(0, 1 - s / 8) : 0) : Math.max(0, 40 - (t - C.fall) * 2), sway = i >= C.beats && t < C.king ? (i & 1 ? 24 : -24) : 0;
    o.x += (p.r0 + sway - o.x) * .34; o.y += (up - o.y) * .36; p.x += (Math.max(WALL, Math.min(WORLD - WALL, p.r0 - side * CYP.side)) - p.x) * .16; if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.d = -side; p.d = side; }
  const k = H.indexOf(t); if (k >= 0) { const y = o.y, b = k < C.beats, A = b && p.bjd === k * 2 + 1, G = b && o.bjd === k * 2 + 1; ev('verse', { x: o.x, y: o.y, w, i: k, a: A ? 1 : 0, g: G ? 1 : 0, b: b ? 1 : 0 }); strike(S, p, o, { d: Math.round(C.d * (A ? CYP.up : 1) * (G ? CYP.dn : 1)), hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 3 }, o.x, o.y + 70, ev); o.y = y; set(o, 'caged'); o.vx = 0; o.vy = 0; }
  if (t === C.king) ev('smokeking', { x: o.x, w }); if (t === C.hush) ev('silence', { x: o.x, w }); if (t === C.fall) ev('micfall', { x: p.r0, w });
  if (t === C.slam) { o.y = 0; strike(S, p, o, { d: C.blow, ko: [1.4, 7.2], c: 4, sup: 1, fz: 26 }, o.x, 60, ev); ev('mate', { x: o.x, y: 20, w, hit: 1 }); if (o.hp > 0) o.sca = SCARE.life; }
  if (t >= C.end) { set(p, 'idle'); p.seq = 0; }
}
function fund(S, p, n, ev) { if (!KIT[p.id].hm || p.fd >= 100) return; p.fd = Math.min(100, p.fd + n); if (p.fd >= 100) ev('funded', { x: p.x, y: p.y, w: S.p.indexOf(p) }); }
// the rule hangs over somebody's head. keep it and nothing happens; break it and it was true all along
function vow(S, p, o, ev) {
  if (S.ph !== 'fight' || p.hp <= 0 || KIT[o.id].iron) { p.cu = 0; return; } if (--p.cw <= 0) { p.cu = 0; ev('spared', { x: p.x, y: p.y, w: S.p.indexOf(p) }); return; }
  p.bk = p.st === 'wback' || p.st === 'back' ? p.bk + 1 : 0; const now = un(o, 'decree') && p.cw < VOW.life - 12 && (FREE[p.st] || p.st === 'air'), c = p.cu, w = S.p.indexOf(p);
  if (!(now || (c === 1 && p.bk >= VOW.back) || (c === 2 && p.st === 'atk' && p.mv[0] === 'S' && p.t <= 2) || (c === 3 && p.st === 'air' && p.y > 14))) return; if (p.inv > 0) return;
  p.cu = 0; p.cw = 0; p.bk = 0; fund(S, o, FUND.curse, ev); ev('cursed', { x: p.x, y: p.y, w, n: c }); if (c === 2) p.m = Math.max(0, p.m - VOW.drain);
  strike(S, o, p, c === 3 ? { d: VOW.d[3], ko: [.8, 3.2], c: 3, gb: 1, fz: 9 } : { d: VOW.d[c], hs: c === 1 ? VOW.legs : 26, kx: .1, c: 3, gb: 1, fz: 9 }, p.x, p.y + 100, ev, { o: -p.d, k: 'vow' }); if (c === 1 && p.hp > 0 && p.st === 'hurt') p.hv = p.stun; if (c === 3 && p.hp > 0) p.vy = Math.min(p.vy, -3);
}
function order(S, p, o, m, ev) {
  const t = p.t, w = S.p.indexOf(p), a = (o.x - p.x) * p.d;
  if (m.curse) { if (t === 3) ev('mic', { x: p.x, w }); if (t !== m.s) return; const n = 1 + p.cn % 3; p.cn++; ev('decree', { x: p.x, y: p.y, w, n, d: p.d }); if (a > -40 && a < VOW.reach && !(o.inv > 0) && o.hp > 0) { o.cu = n; o.cw = VOW.life; o.bk = 0; } return; }
  if (m.dome) { if (t !== m.s) return; const big = p.fd >= 100 ? 1 : 0; if (big) p.fd = 0; S.sm = S.sm.filter(q => !(q.k === 'dome' && q.w === w)); S.sm.push({ k: 'dome', x: Math.max(WALL, Math.min(WORLD - WALL, a > 0 && a < 380 ? o.x : p.x + 190 * p.d)), y: 0, d: p.d, w, t: 0, h: 0, u: 0, m: big }); ev('domecall', { x: p.x, w, big }); return; }
  if (t === 8) ev('snapcall', { x: p.x, w }); if (t !== m.s) return; const all = un(p, 'council'); S.sm = S.sm.filter(q => !(q.k === 'master' && q.w === w)); for (const n of all ? [0, 1, 2] : [p.od % 3]) { S.sm.push({ k: 'master', x: Math.max(WALL, Math.min(WORLD - WALL, p.x + (46 + (all ? n * 34 : 0)) * p.d)), y: 0, d: p.d, w, t: 0, h: 0, u: 0, m: n }); ev('master', { x: p.x + 46 * p.d, w, n }); } p.od++;
}
function domeStep(S, q, live, ev) {
  q.t++; const v = S.p[1 - q.w], own = S.p[q.w]; if (q.t === DOME.fall) { ev('domeland', { x: q.x, w: q.w, big: q.m }); if (live && Math.abs(v.x - q.x) < (q.m ? DOME.bigw : DOME.w) && v.y < 120) { const r = strike(S, own, v, { d: Math.round(DOME.d * (q.m ? DOME.big : 1)), hs: q.m ? 52 : DOME.pin, bs: 20, kx: .1, c: 4, chip: 1, fz: 12 }, v.x, 110, ev, { o: v.x >= own.x ? 1 : -1, k: 'dome' }); q.h = r === 1 ? 1 : 0; } } if (q.t > DOME.fall + DOME.stay) q.dead = 1;
}
function masterStep(S, q, live, ev) { // each of them knows one thing, and does it once
  q.t++; const v = S.p[1 - q.w], own = S.p[q.w], a = (v.x - q.x) * q.d; if (q.t > MASTER.life) { q.dead = 1; ev('masterout', { x: q.x, w: q.w, n: q.m }); return; } if (!live) return;
  if (q.m === 0) { if (q.t > 6 && q.t < MASTER.at && a > 66) q.x += Math.min(9, a - 62) * q.d; if (q.t === MASTER.at) { ev('masterhit', { x: q.x + 50 * q.d, w: q.w }); if (a > -20 && a < 108 && v.y < 100) strike(S, own, v, { d: MASTER.d, hs: 24, bs: 17, ko: [5.6, 5], c: 4, chip: 1, fz: 10 }, v.x, v.y + 100, ev, { o: q.d, k: 'master' }); } }
  else if (q.m === 1) { const i = MASTER.keys.indexOf(q.t); if (i >= 0) { const last = i === 4; S.pr.push({ x: q.x + q.d * 46, y: [98, 112, 88, 106, 96][i], vx: 10.4 * q.d, vy: 0, w: q.w, k: last ? 'enter' : 'key', t: 0, d: last ? 20 : 11, o: q.d, id: 'krutop', sup: 0, i }); ev('tap', { x: q.x + 46 * q.d, i, w: q.w, last: last ? 1 : 0 }); } }
  else if (q.t === MASTER.snake) { S.sm.push({ k: 'snake', x: q.x + 40 * q.d, y: 0, d: q.d, vx: SNAKE.v * q.d, w: q.w, t: 0, h: 0, u: 0, m: 0 }); ev('snakeout', { x: q.x + 40 * q.d, w: q.w }); }
}
function ceremony(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p), O = OPEN; p.vx = 0; p.inv = Math.max(p.inv, 2); const ahead = (o.x - p.x) * p.d;
  if (t === 1) { p.wx = p.d; ev('feedback', { x: p.x, w }); } if (t === O.act) ev('proclaim', { x: p.x, w, d: p.d });
  if (t >= O.act && t < O.act + 8 && !p.hit && (un(p, 'ug') || (ahead > -50 && ahead < O.reach && o.y < 100))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === O.grab) p.seq = p.hit === 1 && !KIT[o.id].iron && o.hp > 0 ? 1 : 2;
  if (p.seq !== 1) { if (t >= O.cut) { set(p, 'idle'); p.seq = 0; } return; }
  const side = p.wx || 1, H = O.hits; let i = -1; for (const q of H) if (t >= q) i++; if (t === O.grab) p.r0 = Math.max(280, Math.min(WORLD - 280, p.x + side * O.side)); if (t === O.call) ev('council', { x: p.x, w });
  if (t < O.drop) { const s = i < 0 ? 99 : t - H[i], up = t < O.call ? 0 : t < 130 ? 36 + (i >= 0 ? 22 * Math.max(0, 1 - s / 8) : 0) : t < 150 ? Math.max(0, 50 - (t - 130) * 12) : t < 194 ? 56 : t < O.money ? 0 : t < O.hush ? Math.min(26, (t - O.money) * 2) : t < O.fall ? 26 : 10; o.x += (p.r0 + (i === 3 ? 26 * side : i === 4 ? -20 * side : 0) - o.x) * .34; o.y += (up - o.y) * .42; p.x += (Math.max(WALL, Math.min(WORLD - WALL, p.r0 - side * 214)) - p.x) * .16; if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.d = -side; p.d = side; }
  const k = H.indexOf(t); if (k >= 0) { const y = o.y; ev(k < 2 ? 'donfist' : k === 2 ? 'topenter' : k < 5 ? 'abite' : 'column', { x: k > 4 ? p.r0 + [-118, 118, -60, 60][k - 5] : o.x, y: o.y, w, i: k, d: side }); strike(S, p, o, { d: k === 2 ? 46 : k < 5 ? 30 : 20, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: k === 2 ? 7 : k < 5 ? 4 : 2 }, o.x, o.y + 60, ev); o.y = y; set(o, 'caged'); o.vx = 0; o.vy = 0; }
  if (t === 130) ev('topdrop', { x: o.x, w }); if (t === O.money) ev('money', { x: o.x, w }); if (t === O.hush) ev('silence', { x: o.x, w }); if (t === O.fall) ev('domefall', { x: p.r0, w });
  if (t === O.drop) { o.y = 0; strike(S, p, o, { d: 300, ko: [1.2, 7.4], c: 4, sup: 1, fz: 32 }, o.x, 40, ev); ev('mate', { x: o.x, y: 20, w, hit: 1 }); } if (t === O.done) ev('opened', { x: p.r0, w });
  if (t >= O.end) { set(p, 'idle'); p.seq = 0; }
}
const lostIt = p => p.pb > 0 ? (p.pb = 0, PATIENCE.more) : 1; // the next thing he runs hits harder
function patience(S, p, n, ev) { if (!KIT[p.id].py || p.pb > 0 || p.hp <= 0) return; p.pa = Math.min(100, p.pa + n); if (p.pa >= 100) { p.pa = 0; p.pb = PATIENCE.time; ev('lostit', { x: p.x, y: p.y, w: S.p.indexOf(p), n: (S.f >> 2) % 4 }); } }
function code(S, p, o, m, ev) {
  const t = p.t, w = S.p.indexOf(p);
  if (m.pyprint) {
    if (t === 2) ev('coding', { x: p.x, w }); if (t !== m.s) return; const k = lostIt(p), N = un(p, 'lines') ? 3 : 1; for (let i = 0; i < N; i++) S.pr.push({ x: p.x + p.d * 54, y: (102 + (i ? i === 1 ? 34 : -34 : 0)) * sc(p), vx: SHOTS.code.vx * p.d, vy: 0, w, k: 'code', t: 0, d: Math.round(SHOTS.code.d * k), o: p.d, id: p.id, sup: 0, i: ((S.f >> 2) + i) % 5 }); ev('printed', { x: p.x + 54 * p.d, w, big: k > 1 ? 1 : 0 }); return;
  }
  if (m.pysnake) {
    if (t === 2) ev('coding', { x: p.x, w }); if (t !== m.s) return; const k = lostIt(p); if (!un(p, 'nest')) S.sm = S.sm.filter(q => !(q.k === 'snake' && q.w === w)); else if (S.sm.filter(q => q.k === 'snake').length > 7) return; S.sm.push({ k: 'snake', x: p.x + 40 * p.d, y: 0, d: p.d, vx: SNAKE.v * p.d, w, t: 0, h: 0, u: 0, m: k > 1 ? 1 : 0 }); ev('snakeout', { x: p.x + 40 * p.d, w }); return;
  }
  if (t === 2) ev('coding', { x: p.x, w }); if (t === m.s) ev('looping', { x: p.x + 84 * p.d, w, d: p.d }); if (t < m.s) return;
  if (!p.seq) { const a = (o.x - p.x) * p.d; if (t < m.s + 5) { if (a > LOOP.near && a < LOOP.far && o.y < LOOP.high) { const r = strike(S, p, o, { d: 18, hs: 30, bs: 15, kx: .1, c: 4, chip: 1, fz: 6 }, o.x, 90, ev); if (r) { p.hit = 0; if (r === 1 && o.hp > 0 && (o.st === 'hurt' || o.st === 'gut' || o.st === 'churt')) { p.seq = un(p, 'forever') ? 3 : p.pb > 0 ? 2 : 1; p.pb = 0; p.t = m.s + 6; ev('inloop', { x: o.x, w: 1 - w, n: p.seq }); } else { p.seq = 9; p.t = m.s + m.n; } } } } else { p.seq = 9; p.t = m.s + m.n; } return; }
  if (p.seq > 3 || t >= m.s + m.n) return; const u = t - m.s - 6, L = p.seq === 1 ? LOOP.at : LOOP.more, last = L[L.length - 1] + 12; if (o.st !== 'hurt' && o.st !== 'gut' && o.st !== 'churt') { p.seq = 9; p.t = m.s + m.n; return; }
  o.vx = 0; if (L.includes(u)) { if (p.seq === 3 && u === L[3] && p.rc < 4) { p.rc++; p.t -= 12; } ev('again_', { x: o.x, y: o.y, w, i: L.indexOf(u) }); strike(S, p, o, { d: LOOP.d, hs: 26, kx: .1, c: 2, fz: 3 }, o.x, 92, ev); o.vx = 0; if (o.st === 'gut') o.st = 'hurt'; }
  if (u === last) { strike(S, p, o, { d: LOOP.out, ko: [5.8, 5.4], c: 4, fz: 11 }, o.x, 96, ev); ev('broke', { x: o.x, y: o.y, w }); p.seq = 8; p.rc = 0; p.t = m.s + m.n; }
}
function snakeStep(S, q, live, ev) { // stays on the floor, so the way past it is over it
  const v = S.p[1 - q.w], own = S.p[q.w]; q.t++; q.x += q.vx; if (q.t > SNAKE.life || q.x < 6 || q.x > WORLD - 6) { q.dead = 1; ev('snakegone', { x: q.x, w: q.w }); return; } if (!live || v.y > 26 || Math.abs(v.x - q.x - q.d * 20) > 42) return;
  const r = strike(S, own, v, { d: Math.round(SNAKE.d * (q.m ? PATIENCE.more : 1)), hs: q.m ? 50 : SNAKE.bind, bs: 15, kx: .1, c: 4, chip: 1, fz: 7 }, v.x, 30, ev, { o: q.d, k: 'snake' }); if (!r) return; q.dead = 1; if (r === 1 && v.hp > 0 && (v.st === 'gut' || v.st === 'hurt')) { v.st = 'hurt'; v.sn = v.stun; v.vx = 0; ev('wrapped', { x: v.x, w: 1 - q.w }); } else ev('snakegone', { x: q.x, w: q.w });
}
function king(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p), K = KING; p.vx = 0; p.inv = Math.max(p.inv, 2); const ahead = (o.x - p.x) * p.d;
  if (t === 1) { p.wx = p.d; ev('editor', { x: p.x, w }); } if (t === K.act) ev('run', { x: p.x, w, d: p.d });
  if (t >= K.act && t < K.act + 8 && !p.hit && (un(p, 'ug') || (ahead > -50 && ahead < K.reach && o.y < 100))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === K.grab) p.seq = p.hit === 1 && !KIT[o.id].iron && o.hp > 0 ? 1 : 2;
  if (p.seq !== 1) { if (t >= K.cut) { set(p, 'idle'); p.seq = 0; } return; }
  const side = p.wx || 1, H = K.hits; let i = -1; for (const q of H) if (t >= q) i++; if (t === K.grab) { p.r0 = Math.max(270, Math.min(WORLD - 270, p.x + side * K.side)); ev('kingrise', { x: p.r0 + side * 34, w }); } if (t === K.rise) ev('kingroar', { x: p.r0, w });
  if (t < K.drop) { // squeezed in the air, then thrown from one side to the other, then up
    let X = p.r0, Y = 0; if (t >= K.rise && t < H[3] + 6) Y = 62; else if (t >= H[3] + 6 && t < K.toss) { const a = i <= 3 ? H[3] + 6 : H[i], b = H[Math.min(H.length - 1, i + 1)], u = b > a ? Math.min(1, (t - a) / Math.max(1, b - a - 3)) : 1, s = j => j < 4 ? 0 : j & 1 ? 92 : -92; X = p.r0 + s(i) + (s(i + 1 > 8 ? 8 : i + 1) - s(i)) * u; Y = (i <= 3 ? 62 * (1 - u) : 0) + 4 * 92 * u * (1 - u); } else if (t >= K.toss) { const u = Math.min(1, (t - K.toss) / 18); Y = 104 * u * (2 - u); }
    const f = t < K.rise ? .2 : t < H[3] + 6 ? .3 : .62; o.x += (X - o.x) * f; o.y += (Y - o.y) * (t < K.rise ? .3 : f); p.x += (Math.max(WALL, Math.min(WORLD - WALL, p.r0 - side * 204)) - p.x) * .16; if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.d = -side; p.d = side; }
  const k = H.indexOf(t); if (k >= 0) { const y = o.y, big = k >= K.whip; ev(big ? 'kingslam' : 'squeezed', { x: o.x, y: o.y, w, i: k }); strike(S, p, o, { d: big ? 42 : 24, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: big ? 4 : 2 }, o.x, o.y + 60, ev); o.y = y; set(o, 'caged'); o.vx = 0; o.vy = 0; }
  if (t === K.toss) ev('tossed', { x: o.x, w }); if (t === K.hang) ev('silence', { x: o.x, w }); if (t === K.dive) ev('kingdive', { x: o.x, w });
  if (t === K.drop) { o.y = 0; strike(S, p, o, { d: 300, ko: [1.4, 7.6], c: 4, sup: 1, fz: 28 }, o.x, 40, ev); ev('mate', { x: o.x, y: 20, w, hit: 1 }); } if (t === K.calm) ev('finished', { x: p.x, w });
  if (t >= K.end) { set(p, 'idle'); p.seq = 0; }
}
function teach(S, p, o, m, ev) {
  const t = p.t, w = S.p.indexOf(p), a = (o.x - p.x) * p.d;
  if (m.setup) {
    if (t === 4) ev('breathe', { x: p.x, w }); if (t === m.s) { p.rdy = SETUP.ready; p.c1 = 0; ev('setup', { x: p.x, y: p.y, w, d: p.d }); }
    if (t >= m.s && t < m.s + m.n && !p.hit && a > -30 && a < SETUP.reach + 21 * sc(o) && o.y < 44) { const sure = un(p, 'posture'); p.hit = strike(S, p, o, { d: SETUP.d, hs: sure ? 70 : SETUP.pin, bs: 15, kx: .1, c: 4, chip: 1, gb: sure ? 1 : 0, fz: 10 }, o.x, o.y + 104, ev); if (p.hit === 1 && o.hp > 0 && o.st === 'hurt') { o.up = o.stun; ev('upright', { x: o.x, y: o.y, w: 1 - w }); } }
    return;
  }
  if (m.typing) {
    if (t === m.s) { p.seq = un(p, 'wpm') ? 3 : p.rdy > 0 ? 2 : 1; p.rdy = 0; p.rc = 0; ev('typing', { x: p.x, w, n: p.seq }); }
    if (!p.seq || t < m.s || p.rc >= 99) return; const N = p.seq === 3 ? 24 : p.seq === 2 ? TYPE.more : TYPE.n, G = p.seq > 1 ? TYPE.fast : TYPE.gap, u = t - m.s; if (u % (p.seq === 3 ? 2 : G) === 0 && p.rc < N) { const i = p.rc++, last = i === N - 1; S.pr.push({ x: p.x + p.d * 46, y: [98, 112, 88, 106, 94, 116, 90, 102][i % 8] * sc(p), vx: 10.4 * p.d, vy: 0, w, k: last ? 'enter' : 'key', t: 0, d: last ? TYPE.last : TYPE.d, o: p.d, id: p.id, sup: 0, i }); ev('tap', { x: p.x + 46 * p.d, i, w, last: last ? 1 : 0 }); if (last) { p.rc = 99; p.t = m.s + m.n; } }
    return;
  }
  if (t === 3) ev('scold', { x: p.x, y: p.y, w, n: (S.f >> 2) % 5 });
  if (t === m.s) { p.seq = p.rdy > 0 ? 2 : 1; p.rdy = 0; let n = 0; for (const q of S.pr) { const b = (q.x - p.x) * p.d; if (q.w !== w && b > -30 && b < REDO.erase) { q.dead = 1; n++; ev('deleted', { x: q.x, y: q.y }); } } S.pr = S.pr.filter(q => !q.dead); for (const q of S.sm) if ((q.k === 'ball' || q.k === 'gum') && q.w !== w && (q.x - p.x) * p.d > -30 && (q.x - p.x) * p.d < REDO.erase) { q.dead = 1; ev('deleted', { x: q.x, y: q.y }); } ev('redo', { x: p.x + 62 * p.d, y: 100, w, d: p.d, big: p.seq - 1 }); }
  if (t >= m.s && t < m.s + m.n && !p.hit && a > -16 && a < 104 + 21 * sc(o) && o.y < 96) { const again = o.rp > 0 || un(p, 'zero'), big = p.seq === 2; p.hit = strike(S, p, o, { d: Math.round(REDO.d * (big ? REDO.big : 1)), hs: 25, bs: 18, kx: again ? 3 : 10, c: 4, chip: 1, fz: 11, ...(again ? { dizzy: REDO.dizzy } : {}) }, o.x, o.y + 100, ev); if (p.hit === 1 && again && o.hp > 0) ev('again', { x: o.x, y: o.y, w: 1 - w }); if (p.hit === 1) o.rp = 0; }
}
function exam(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p); p.vx = 0; p.inv = Math.max(p.inv, 2); const ahead = (o.x - p.x) * p.d;
  if (t === 1) p.wx = p.d; if (t === 6) ev('lightsout', { x: p.x, w }); if (t === EXAM.act) ev('setupbig', { x: p.x, w, d: p.d });
  if (t >= EXAM.act && t < EXAM.act + 8 && !p.hit && (un(p, 'ug') || (ahead > -50 && ahead < EXAM.reach && o.y < 100))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === EXAM.grab) p.seq = p.hit === 1 && !KIT[o.id].iron && o.hp > 0 ? 1 : 2;
  if (p.seq !== 1) { if (t >= EXAM.cut) { set(p, 'idle'); p.seq = 0; } return; }
  const side = p.wx || 1, H = EXAM.hits; let i = -1; for (const q of H) if (t >= q) i++;
  if (t === EXAM.grab) { p.r0 = Math.max(250, Math.min(WORLD - 250, p.x + side * EXAM.side)); ev('keyboard', { x: p.r0, w }); }
  const since = i < 0 ? 99 : t - H[i], hop = i < 0 ? 0 : 34 + Math.min(i, 9) * 4, sway = i < 4 ? 0 : (i & 1 ? 1 : -1) * 46;
  if (t < EXAM.drop) { const up = t < EXAM.rise ? 0 : t < H[0] ? 20 : t < EXAM.hush ? 24 + hop * Math.max(0, 1 - Math.abs(since - 5) / 9) : 70; o.x += (p.r0 + (t < EXAM.hush ? sway : 0) - o.x) * .34; p.x += (Math.max(WALL, Math.min(WORLD - WALL, p.r0 - side * 196)) - p.x) * .16; if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.y += (up - o.y) * .42; o.d = -side; p.d = side; }
  if (t === EXAM.rise) ev('ready3', { x: p.r0, w });
  const k = H.indexOf(t); if (k >= 0) { const y = o.y; ev('keyhit', { x: o.x, y: o.y + 50, w, i: k }); strike(S, p, o, { d: 26, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: k < 6 ? 2 : 1 }, o.x, o.y + 70, ev); o.y = y; set(o, 'caged'); o.vx = 0; o.vy = 0; }
  if (t === EXAM.hush) ev('silence', { x: o.x, w }); if (t === EXAM.slam) ev('pressing', { x: o.x, w });
  if (t === EXAM.drop) { o.y = 0; strike(S, p, o, { d: 300, ko: [1.6, 8.4], c: 4, sup: 1, fz: 26 }, o.x, 40, ev); ev('mate', { x: o.x, y: 20, w, hit: 1 }); } if (t === EXAM.stamp) ev('graded', { x: p.r0, w });
  if (t >= EXAM.end) { set(p, 'idle'); p.seq = 0; }
}
function command(S, p, n, ev) { const was = p.au; p.au = Math.min(100, p.au + n); if (was < 100 && p.au >= 100) ev('command', { x: p.x, y: p.y, w: S.p.indexOf(p) }); }
const spend = p => p.au >= 100 ? (p.au = 0, 1) : 0; // a full gauge makes the next skill hold longer and hit harder
// one hand turns it aside. the other is already on the arm
function deflect(S, a, v, h, x, y, ev, shot) {
  const m = moveOf(v.id, v.mv), w = S.p.indexOf(v); if (v.seq || v.t < m.s || v.t >= m.s + m.n) return 0; const open = !shot && !(a.st === 'atk' && a.mv === 'X'), big = m.kalm || m.awaken ? 0 : spend(v); v.seq = 1; v.t = m.s + m.n; if (!shot) v.d = a.x >= v.x ? 1 : -1;
  if (m.awaken) { v.inv = 24; S.hs = 12; v.pf = open ? clearOf(v) : 0; if (!open) v.seq = 2; sati(S, v, SAGE.wake, ev); ev('woke', { x: v.x + v.d * 30, y, w, shot: shot ? 1 : 0 }); if (open) { a.mv = ''; a.arm = 0; if (a.y > 0) { set(a, 'fly'); a.vx = -a.d * .6; a.vy = 2.4; } else { set(a, 'hurt'); a.stun = 24; a.vx = 0; } } return 2; } // enamel does not feel a thing
  if (m.kalm) { v.inv = 22; S.hs = 10; v.pf = open ? drag9(v) : 0; if (!open) v.seq = 2; smoke(S, v, SMOKE.kalm, ev); ev('dissolve', { x: v.x, y: v.y, w, shot: shot ? 1 : 0 }); if (open) { a.mv = ''; a.arm = 0; if (a.y > 0) { set(a, 'fly'); a.vx = -a.d * .6; a.vy = 2.4; } else { set(a, 'hurt'); a.stun = 24; a.vx = 0; } } return 2; } // he was never standing there
  if (m.flow) { v.t += 5; v.inv = 8; S.hs = 9; command(S, v, AURA.deflect, ev); ev('deflect', { x, y, w, big, shot: shot ? 1 : 0 }); if (open) { a.mv = ''; a.arm = 0; if (a.y > 0) { set(a, 'fly'); a.vx = -a.d * 2; a.vy = 3.6; } else { set(a, 'hurt'); a.stun = Math.round(STICK.pin * (big ? AURA.more : 1)); a.vx = 0; ev('pinned', { x: a.x, w: 1 - w }); } } return 2; }
  v.inv = 18; S.hs = 13; command(S, v, AURA.turn, ev); ev('turned', { x, y, w, big, shot: shot ? 1 : 0 }); if (!open) return 2; const back = Math.round((h.d * KIT[a.id].dmg * (un(v, 'echo') ? 1 : ECHO.back) + ECHO.palm) * (big ? AURA.more : 1)); a.inv = 0; if (a.st === 'dodge') set(a, 'idle'); strike(S, v, a, { d: back, hs: 26, kx: 6, ko: [7.4, 4.8], c: 4, fz: 12 }, a.x, 104, ev, { o: v.d, k: 'echo' }); return 2;
}
// takes hold of a wrist and does not let go until the last push. seq 1 normal, 2 with the gauge behind it
function stick(S, p, o, m, ev) {
  const t = p.t, w = S.p.indexOf(p); if (t < m.s) { p.vx = t > 3 ? 6.6 * p.d : 0; return; }
  if (!p.seq) { p.vx *= .6; const gap = (o.x - p.x) * p.d; if (t < m.s + 5) { if (gap > -20 && gap < 92 && o.y < 60) { const r = strike(S, p, o, { d: 20, hs: 34, bs: 14, kx: .1, c: 4, chip: 1, fz: 5 }, o.x, 100, ev); if (r) { p.hit = 0; if (r === 1 && o.hp > 0 && (o.st === 'hurt' || o.st === 'gut' || o.st === 'churt')) { p.seq = spend(p) || un(p, 'hands') ? 2 : 1; p.t = m.s + 6; command(S, p, AURA.trap, ev); ev('trapped', { x: o.x, w: 1 - w, n: p.seq }); } else { p.seq = 3; p.t = m.s + m.n; } } } } else { p.seq = 3; p.t = m.s + m.n; } return; }
  p.vx = 0; if (p.seq > 2 || t >= m.s + m.n) return; const u = t - m.s - 6, L = p.seq === 2 ? STICK.more : STICK.at, out = p.seq === 2 ? 52 : 37; if (o.st !== 'hurt' && o.st !== 'gut' && o.st !== 'churt') { p.seq = 3; p.t = m.s + m.n; return; }
  const to = p.x + STICK.gap * p.d; o.x += (Math.max(WALL, Math.min(WORLD - WALL, to)) - o.x) * .3; o.vx = 0;
  if (L.includes(u)) { ev('chain', { x: p.x, d: p.d, i: L.indexOf(u), w }); strike(S, p, o, { d: STICK.d, hs: 30, kx: .1, c: 2, fz: 2 }, o.x, 104, ev); o.vx = 0; } if (u === out) { strike(S, p, o, { d: STICK.push, ko: [6.8, 4.4], c: 4, fz: 11 }, o.x, 104, ev); ev('shove', { x: o.x, d: p.d, w }); p.t = m.s + m.n; p.seq = 4; }
}
function rule(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p); p.vx = 0; p.inv = Math.max(p.inv, 2); const ahead = (o.x - p.x) * p.d;
  if (t === 1) p.wx = p.d; if (t === 12) ev('hush', { x: p.x, w }); if (t === RULE.act) ev('strings', { x: p.x, w, d: p.d });
  if (t >= RULE.act && t < RULE.act + 8 && !p.hit && (un(p, 'ug') || (ahead > -50 && ahead < RULE.reach && o.y < 100))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === RULE.grab) p.seq = p.hit === 1 && !KIT[o.id].iron && o.hp > 0 ? 1 : 2;
  if (p.seq !== 1) { if (t >= RULE.cut) { set(p, 'idle'); p.seq = 0; } return; }
  const side = p.wx || 1; let i = -1; for (const q of RULE.hits) if (t >= q - 6) i++; const sway = i < 0 || t >= RULE.clench ? 0 : (i & 1 ? 1 : -1) * 74, up = t < RULE.bind ? 0 : t < RULE.clench ? Math.min(54, (t - RULE.bind) * 4) + (i < 0 ? 0 : (i % 3) * 9) : Math.min(118, 54 + (t - RULE.clench) * 7), hold = () => { if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.y += (up - o.y) * .4; };
  if (t < RULE.slam) { if (t === RULE.grab) { p.r0 = Math.max(240, Math.min(WORLD - 240, p.x + side * 176)); ev('hands_', { x: p.r0, w }); } o.x += (p.r0 + sway - o.x) * .26; p.x += (Math.max(WALL, Math.min(WORLD - WALL, p.r0 - side * 176)) - p.x) * .16; hold(); o.d = -side; p.d = side; }
  if (t === RULE.bind) ev('bound', { x: o.x, w: 1 - w }); const k = RULE.hits.indexOf(t); if (k >= 0) { ev('pull', { x: o.x, y: o.y + 70, w, i: k }); const y = o.y; strike(S, p, o, { d: 34, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 2 }, o.x, o.y + 80, ev); o.y = y; hold(); }
  if (t === RULE.clench) ev('clench', { x: p.x, w }); if (t === RULE.slam) { o.y = 0; strike(S, p, o, { d: 300, ko: [2.4, 9], c: 4, sup: 1, fz: 24 }, o.x, 40, ev); ev('mate', { x: o.x, y: 20, w, hit: 1 }); }
  if (t >= RULE.end) { set(p, 'idle'); p.seq = 0; }
}
function sweeten(S, p, n, ev) { if (p.su > 0 || p.sd > 0) return; p.sg = Math.min(100, p.sg + n); if (p.sg >= 100) { p.sg = 0; p.su = SUGAR.run; ev('sugar', { x: p.x, y: p.y, w: S.p.indexOf(p) }); } }
// in low with both arms out. seq 0 reaching, 1 holding on, 2 caught nobody, 3 thrown away
function hug(S, p, o, m, ev) {
  const t = p.t, w = S.p.indexOf(p); if (t < m.s) { p.vx = 0; if (t === 2) ev('creep', { x: p.x, w }); return; } if (p.seq > 1) { p.vx *= .7; return; }
  if (!p.seq) {
    const gap = (o.x - p.x) * p.d; p.vx = HUG.v * p.d; if (t === m.s) ev('step', { x: p.x });
    if (gap > -24 && gap < HUG.near && o.y <= 0 && o.hp > 0 && !(o.inv > 0) && (FREE[o.st] || o.st === 'dodge' || o.st === 'land' || o.st === 'dash' || o.st === 'puppet' || o.st === 'hello' || (o.st === 'atk' && o.mv !== 'X'))) { p.seq = 1; p.t = m.s; p.vx = 0; p.rc = 0; o.mv = ''; o.arm = 0; o.bt = 0; o.hit = 0; set(o, 'held'); ev('hugged', { x: o.x, w: 1 - w }); }
    else if (t >= m.s + HUG.reach) { p.seq = 2; p.t = m.s + m.n; } return;
  }
  const u = t - m.s, room = 27 * (sc(p) + sc(o)); p.vx = 0; if (o.st !== 'held') { p.seq = 2; p.t = m.s + m.n; return; } o.vx = 0; o.d = p.d; o.x = p.x + room * p.d; if (o.x < WALL || o.x > WORLD - WALL) { o.x = Math.max(WALL, Math.min(WORLD - WALL, o.x)); p.x = o.x - room * p.d; }
  if (o.bt && !un(p, 'grip')) { o.bt = 0; if (++p.rc >= HUG.esc) { set(o, 'back', 8); o.vx = 5 * p.d; set(p, 'back', 8); p.vx = -5 * p.d; ev('freed', { x: (p.x + o.x) / 2, w: 1 - w }); return; } ev('struggle', { x: o.x, w: 1 - w, n: p.rc }); }
  if (u === HUG.out) { p.seq = 3; p.t = m.s + m.n; o.inv = 0; strike(S, p, o, { d: HUG.slam, ko: [6.4, 7.2], c: 4, grab: 1 }, o.x, 90, ev); return; }
  if (HUG.tick.includes(u)) { o.inv = 0; strike(S, p, o, { d: HUG.d, hs: 60, kx: .01, c: 2, grab: 1, keep: 1, fz: 3 }, o.x, 104, ev); ev('squeeze', { x: o.x, w: 1 - w }); if (o.hp > 0 && o.st !== 'fly') { set(o, 'held'); o.vx = 0; } }
}
function gumStep(S, q, live, ev) { // drifts along at head height; anybody can pop it, only one of them wants to
  const v = S.p[1 - q.w], own = S.p[q.w], u = q.t % 80, bx = [q.x - 22, q.x + 22, q.y - 22, q.y + 22]; q.t++; q.x += q.vx; q.y = GUM.y + (u < 40 ? u : 80 - u) * .5 - 10;
  const pop = k => { q.dead = 1; ev('gumpop', { x: q.x, y: q.y, w: q.w, n: k }); }; if (q.t > GUM.life || q.x < 10 || q.x > WORLD - 10) return pop(0); if (!live) return;
  if (swinging(v, q.x, q.y)) { v.hit = v.hit || 1; return pop(1); } for (const r of S.pr) if (r.w !== q.w && !r.dead && Math.abs(r.x - q.x) < 30 && Math.abs(r.y - q.y) < 40) { r.dead = 1; return pop(1); }
  if (!hits(bx, hurtBox(v))) return; const r = strike(S, own, v, { d: GUM.d, hs: 17, bs: 12, kx: 1.2, c: 4, chip: 1, fz: 6 }, v.x, q.y, ev, { o: Math.sign(q.vx), k: 'gum' }); if (!r) return; pop(2); if (r === 1 && v.hp > 0) { v.gm = un(own, 'glue') ? GUM.glue : GUM.stick; v.bt = 0; ev('stuck', { x: v.x, w: 1 - q.w }); }
}
// seq 0 running with his arms at his sides, 1 stopped dead and bent over backwards, 2 something missed him, 3 nothing came
function stiff(S, p, o, m, raw, ev) {
  const t = p.t, w = S.p.indexOf(p), gap = (o.x - p.x) * p.d; if (t === 1 && !p.seq && un(p, 'tank')) p.arm = 9;
  if (!p.seq) { if (t < m.s - 3) { p.vx = t > 5 ? STIFF.v * p.d : 0; if (t === 6) ev('stiffrun', { x: p.x, w }); if (t > 9 && raw & (p.d > 0 ? IN.L : IN.R)) { p.seq = 1; p.t = 2; p.arm = 0; ev('brake', { x: p.x, w }); return; } if (t > 6 && gap < 92) p.t = m.s - 4; } else { p.vx = t < m.s + m.n && !p.hit ? 6.4 * p.d : p.vx * .7; if (t >= m.s + m.n) p.arm = 0; } return; }
  if (p.seq === 1) { p.vx *= .5; p.d = o.x >= p.x ? 1 : -1; if (t >= STIFF.lean) { p.seq = 3; p.t = m.s + m.n + 8; } return; } p.vx = p.seq === 2 && t < m.s + 3 ? 3.4 * p.d : p.vx * .6;
}
function goo(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p); p.vx = 0; p.inv = Math.max(p.inv, 2); const ahead = (o.x - p.x) * p.d;
  if (t === 1) p.wx = p.d; if (t === 14) ev('gulp', { x: p.x, w }); if (t === GOO.act) ev('gooout', { x: p.x, w, d: p.d });
  if (t >= GOO.act && t < GOO.act + 8 && !p.hit && (un(p, 'ug') || (ahead > -50 && ahead < GOO.reach && o.y < 100))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === GOO.grab) p.seq = p.hit === 1 && !KIT[o.id].iron && o.hp > 0 ? 1 : 2;
  if (p.seq !== 1) { if (t >= GOO.cut) { set(p, 'idle'); p.seq = 0; } return; }
  const side = p.wx || 1, up = t < GOO.rise ? 0 : t < GOO.blow ? Math.min(20, (t - GOO.rise) * 2) : Math.min(64, 20 + (t - GOO.blow) * 1.2), hold = () => { if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.y = up; };
  if (t < GOO.pop) { if (t === GOO.grab) { p.r0 = Math.max(170, Math.min(WORLD - 170, p.x + side * 150)); ev('goorise', { x: p.x, w }); } o.x += (p.r0 - o.x) * .16; p.x += (Math.max(WALL, Math.min(WORLD - WALL, p.r0 - side * 150)) - p.x) * .16; hold(); p.d = side; }
  const i = GOO.hits.indexOf(t); if (i >= 0) { ev('goohit', { x: o.x, y: o.y + 50 + i % 3 * 26, w, i, d: side }); strike(S, p, o, { d: 34, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 2 }, o.x, o.y + 50 + i % 3 * 26, ev); hold(); }
  if (t === GOO.blow) ev('bigblow', { x: o.x, w }); if (t === GOO.pop) { strike(S, p, o, { d: 300, ko: [5, 11], c: 4, sup: 1, fz: 24 }, o.x, o.y + 70, ev); ev('mate', { x: o.x, y: 130, w, hit: 1 }); }
  if (t >= GOO.end) { set(p, 'idle'); p.seq = 0; }
}
function noise_(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p); p.vx = 0; p.inv = Math.max(p.inv, 2); const ahead = (o.x - p.x) * p.d;
  if (t === 1) { p.wx = p.d; ev('inhale', { x: p.x, w }); } if (t > 4 && t < NOI.act && ahead > 90 && ahead < 420 && o.y <= 0 && o.st !== 'dodge' && o.st !== 'lie') o.x -= p.d * 1.7; // the breath drags everything closer
  if (t === NOI.act) ev('roar', { x: p.x, y: p.y, w, d: p.d, n: 2 });
  if (t >= NOI.act && t < NOI.act + 7 && !p.hit && (un(p, 'ug') || (ahead > -60 && ahead < NOI.reach && o.y < 100))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === NOI.grab) { const got = p.hit === 1 && !KIT[o.id].iron && o.hp > 0; p.seq = got ? 1 : 2; if (got) { o.mu = LOUD.gag[2]; ev('deafened', { x: o.x, w: 1 - w }); } }
  if (p.seq === 1) {
    const side = p.wx || 1, hold = () => { if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.y = 0; }, put = x => { p.x = Math.max(WALL, Math.min(WORLD - WALL, x)); }; if (t < NOI.blast) hold();
    if (t >= NOI.runs[0] - 6 && t < NOI.stand - 2) { const n = (t - NOI.runs[0] + 6) / 10 | 0, u = ((t - NOI.runs[0] + 6) % 10) / 9, dir = n % 2 ? -side : side; p.d = dir; put(o.x - dir * 140 + dir * 280 * u); }
    const i = NOI.runs.indexOf(t); if (i >= 0) { ev('bash', { x: o.x, y: 60 + i % 3 * 22, d: p.d, i, w }); strike(S, p, o, { d: 34, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 2 }, o.x, 64 + i % 3 * 22, ev); hold(); }
    if (t === NOI.stand) { const at = o.x - side * 62, far = at < WALL || at > WORLD - WALL; p.d = far ? -side : side; put(o.x - p.d * 62); ev('inhale', { x: p.x, w, n: 1 }); }
    if (t === NOI.cup) ev('roar', { x: p.x, y: p.y, w, d: p.d, n: 3 });
    if (t === NOI.blast) { strike(S, p, o, { d: 300, ko: [9.5, 7.5], c: 4, sup: 1, fz: 24 }, o.x, 104, ev); ev('mate', { x: o.x, y: 96, w, hit: 1 }); }
    if (t >= NOI.end) { set(p, 'idle'); p.seq = 0; } return;
  }
  if (t >= NOI.cut) { set(p, 'idle'); p.seq = 0; }
}
function movie(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p); p.vx = 0; p.inv = Math.max(p.inv, 2); const ahead = (o.x - p.x) * p.d;
  if (t === 1) p.wx = p.d; if (t === MOV.act) ev('action', { x: p.x, w });
  if (t >= MOV.act && t < MOV.act + 7 && !p.hit && (un(p, 'ug') || (ahead > -50 && ahead < MOV.reach && o.y < 90))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === MOV.grab) { const got = p.hit === 1 && !KIT[o.id].iron && o.hp > 0; p.seq = got ? 1 : 2; if (got) ev('rolling', { x: o.x, w }); }
  if (p.seq === 1) {
    const side = p.wx || 1, hold = () => { if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.y = 0; }, put = (dir, far) => { let at = o.x - dir * far; if (at < WALL || at > WORLD - WALL) { dir = -dir; at = o.x - dir * far; } p.x = at; p.d = dir; }; if (t < MOV.punch) hold();
    const j = MOV.cuts.indexOf(t + 7); if (j >= 0) { put(j % 2 ? -side : side, [66, 78, 74, 66, 50, 80, 72][j]); ev('splice', { x: o.x, i: j, w }); }
    const i = MOV.cuts.indexOf(t); if (i >= 0) { strike(S, p, o, { d: 34, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 2 }, o.x - p.d * 8, [108, 96, 100, 74, 118, 24, 96][i], ev); hold(); }
    if (t === MOV.face) { put(side, 76); ev('bareface', { x: p.x, w }); }
    if (t === MOV.punch) { strike(S, p, o, { d: 300, ko: [7.5, 9], c: 4, sup: 1, fz: 22 }, o.x, 100, ev); ev('mate', { x: o.x, y: 92, w, hit: 1 }); }
    if (t >= MOV.end) { set(p, 'idle'); p.seq = 0; } return;
  }
  if (t >= MOV.cut) { set(p, 'idle'); p.seq = 0; }
}
function tantrum(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p); p.vx = 0; p.inv = Math.max(p.inv, 2); const ahead = (o.x - p.x) * p.d;
  if (t === 16) ev('notai', { x: p.x, w, n: 3 }); if (t === TAN.yell) ev('scream', { x: p.x, y: p.y, w });
  if (t >= TAN.yell && t < TAN.yell + 7 && !p.hit && (un(p, 'ug') || (ahead > -50 && ahead < TAN.reach && o.y < 90))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === TAN.grab) { const got = p.hit === 1 && !KIT[o.id].iron && o.hp > 0; p.seq = got ? 1 : 2; if (got) ev('frozen', { x: o.x, w: 1 - w }); }
  if (p.seq === 1) {
    const hold = () => { if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.y = 0; }; if (t < TAN.slam) hold();
    const near = Math.max(WALL, Math.min(WORLD - WALL, o.x - p.d * 170)); if (t < TAN.lift) p.x += (near - p.x) * .1;
    const j = TAN.toss.indexOf(t + 9); if (j >= 0) ev('fling', { x: p.x + 30 * p.d, y: 128, x1: o.x, y1: 60 + j % 3 * 26, i: j, w });
    const i = TAN.toss.indexOf(t); if (i >= 0) { strike(S, p, o, { d: 34, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 3 }, o.x, 60 + i % 3 * 26, ev); hold(); }
    if (t === TAN.lift) ev('heave', { x: p.x, w });
    if (t === TAN.slam) { strike(S, p, o, { d: 300, ko: [3, 11], c: 4, sup: 1, fz: 22 }, o.x, 70, ev); ev('mate', { x: o.x, y: 60, w, hit: 1 }); }
    if (t >= TAN.end) { set(p, 'idle'); p.seq = 0; } return;
  }
  if (t >= TAN.cut) { set(p, 'idle'); p.seq = 0; }
}
function trapStep(S, q, live, ev) { // sits on the floor, wakes after a second, holds one foot once
  const v = S.p[1 - q.w], own = S.p[q.w]; q.t++; if (q.h) { if (q.t > q.h + 40) q.dead = 1; return; } if (q.t > TRAP.life) { q.dead = 1; ev('trapoff', { x: q.x }); return; }
  if (!live || q.t < TRAP.arm || v.y > 3 || Math.abs(v.x - q.x) > TRAP.r) return; const slip = v.st === 'dodge' && v.inv > 0; if (slip) return;
  const held = v.dz, r = strike(S, own, v, { d: 34, hs: held ? 16 : TRAP.hold, bs: 14, kx: .2, c: 4, chip: 1, fz: 8 }, v.x, 30, ev, { o: q.d }); if (!r) return; q.h = q.t; if (r === 1) { if (!held) { v.dz = 1; ev('locked', { x: v.x, w: 1 - q.w }); } learn(S, own, SPY.trap, ev); } else ev('trapoff', { x: q.x });
}
function blackout(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p); p.vx = 0; p.inv = Math.max(p.inv, 2); const ahead = (o.x - p.x) * p.d;
  if (t === 1) p.wx = p.d; if (t === BLK.rush) ev('streak', { x: p.x, x1: p.x + p.d * BLK.reach, y: 74, w });
  if (t >= BLK.rush && t < BLK.rush + 7 && !p.hit && (un(p, 'ug') || (ahead > -40 && ahead < BLK.reach && o.y < 90))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 90, ev);
  if (t === BLK.grab) { const got = p.hit === 1 && !KIT[o.id].iron && o.hp > 0; p.seq = got ? 1 : 2; if (got) ev('lights', { x: o.x, w }); }
  if (p.seq === 1) {
    const side = p.wx || 1, hold = () => { if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.y = 0; }, put = x => { p.x = Math.max(WALL, Math.min(WORLD - WALL, x)); };
    if (t < BLK.punch) hold();
    if (t >= BLK.cuts[0] - 6 && t < BLK.stand) { const n = (t - BLK.cuts[0] + 6) / 10 | 0, u = ((t - BLK.cuts[0] + 6) % 10) / 9, dir = n % 2 ? -side : side; p.d = dir; put(o.x - dir * 130 + dir * 260 * u); }
    const i = BLK.cuts.indexOf(t); if (i >= 0) { ev('cut', { x: o.x, y: 60 + i % 3 * 26, d: p.d, i, w }); strike(S, p, o, { d: 34, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 2 }, o.x, 60 + i % 3 * 26, ev); hold(); }
    if (t === BLK.stand) { const at = o.x - side * 74, far = at < WALL || at > WORLD - WALL; p.d = far ? -side : side; put(o.x - p.d * 74); ev('serious', { x: p.x, w }); }
    if (t === BLK.punch) { strike(S, p, o, { d: 300, ko: [9, 7], c: 4, sup: 1, fz: 22 }, o.x, 92, ev); ev('mate', { x: o.x, y: 80, w, hit: 1 }); }
    if (t >= BLK.end) { set(p, 'idle'); p.seq = 0; } return;
  }
  if (t >= BLK.cut) { set(p, 'idle'); p.seq = 0; }
}
function cage(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p); p.vx = 0; p.inv = Math.max(p.inv, 2);
  if (t <= CAGE.lock) p.wx = o.x; if (t === CAGE.lock) ev('mark', { x: p.wx, w, big: 1, red: 1 });
  if (t === CAGE.land) ev('crownfall', { x: p.wx, w });
  if (t >= CAGE.land && t < CAGE.land + 7 && !p.hit && (un(p, 'ug') || Math.abs(o.x - p.wx) < CAGE.r + 21 * sc(o))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 7 }, o.x, 110, ev);
  if (t === CAGE.grab) { const got = p.hit === 1 && !KIT[o.id].iron && o.hp > 0; p.seq = got ? 1 : 2; if (got) ev('caught', { x: p.wx, w: 1 - w }); }
  if (p.seq === 1) {
    const hold = () => { if (o.st !== 'caged') set(o, 'caged'); o.vx = 0; o.vy = 0; o.y = 0; o.x += (p.wx - o.x) * .3; }; if (t < CAGE.boom) hold();
    if (t === CAGE.sit) ev('throne', { x: p.x, w }); if (t === CAGE.snap) ev('snap', { x: p.x, y: 120, w });
    const i = CAGE.rain.indexOf(t); if (i >= 0) { ev('crownlet', { x: o.x, y: 100 - i % 3 * 22, i, w }); strike(S, p, o, { d: 34, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 3 }, o.x, 100 - i % 3 * 22, ev); hold(); }
    if (t === CAGE.boom) { strike(S, p, o, { d: 300, ko: [2.6, 11], c: 4, sup: 1, fz: 20 }, o.x, 80, ev); ev('mate', { x: o.x, y: 80, w, hit: 1 }); }
    if (t >= CAGE.end) { set(p, 'idle'); p.seq = 0; } return;
  }
  if (t >= CAGE.cut) { set(p, 'idle'); p.seq = 0; }
}
function abduct(S, p, o, ev) {
  const t = p.t, w = S.p.indexOf(p), side = p.d; p.vx = 0; p.inv = Math.max(p.inv, 2);
  if (t <= ABD.lock) p.wx = o.x; if (t === ABD.lock) ev('mark', { x: p.wx, w, big: 1 });
  if (t === ABD.beam) ev('ufo', { x: p.wx, w });
  if (t >= ABD.beam && t < ABD.beam + 7 && !p.hit && (un(p, 'ug') || Math.abs(o.x - p.wx) < ABD.r + 21 * sc(o))) p.hit = strike(S, p, o, { d: 28, hs: 90, bs: 20, kx: .1, c: 4, sup: 1, chip: 1, keep: 1, fz: 6 }, o.x, 90, ev);
  if (t === ABD.grab) { const got = p.hit === 1 && !KIT[o.id].iron && o.hp > 0; p.seq = !got ? 2 : o.hp < KIT[o.id].hp * .25 ? 3 : 1; if (got) ev('lift', { x: o.x, w: 1 - w }); }
  if (p.seq === 1 || p.seq === 3) {
    const b = p.seq === 3 ? 1.2 : 1, hold = () => { if (o.st !== 'float') set(o, 'float'); o.vx = 0; o.vy = 0; o.y = Math.min(112, (t - ABD.grab) * 4 + 2); o.x += (p.wx - o.x) * .25; };
    if (t < ABD.slam) hold();
    const px = Math.max(WALL, Math.min(WORLD - WALL, p.wx - side * 66)); if (t === ABD.leap) ev('jump', { x: p.x });
    if (t >= ABD.leap && t < ABD.slam) { const u = Math.min(1, (t - ABD.leap) / 13); p.x += (px - p.x) * u; p.y = Math.max(.1, 104 * u * (2 - u)); p.vy = 0; }
    const i = ABD.zap.indexOf(t); if (i >= 0) { ev('gem', { x: p.x + side * 26, y: p.y + 92, tx: o.x, ty: o.y + 78, i, w }); strike(S, p, o, { d: 34 * b, hs: 90, kx: .1, c: 4, sup: 1, keep: 1, fz: 3 }, o.x, o.y + 78, ev); hold(); }
    if (t === ABD.slam) { strike(S, p, o, { d: p.seq === 3 && un(p, 'exec') ? 99999 : 300 * b, ko: [2.4, 4], c: 4, sup: 1, fz: 20 }, o.x, o.y + 80, ev); o.vy = -13; p.vy = -3; ev('mate', { x: o.x, y: o.y + 70, w, hit: 1 }); }
    if (t > 230) { set(p, 'idle'); p.seq = 0; p.y = 0; } return;
  }
  if (t >= ABD.cut) { set(p, 'idle'); p.seq = 0; }
}
function shock(S, p, o, ev) { // a scream that freezes, then rooks out of the sky
  const t = p.t; p.vx = 0; p.inv = Math.max(p.inv, 2);
  if (t === SHOCK.hit) ev('scream', { x: p.x, y: p.y, w: S.p.indexOf(p) });
  if (t === 44) { p.seq = p.hit === 1 ? 1 : 2; if (p.seq === 1) ev('frozen', { x: o.x, w: S.p.indexOf(o) }); }
  if (t >= 44) for (const [at, kind, side, off] of p.seq === 2 ? SHOCK.short : SHOCK.full) if (at === t) call(S, p, kind, o.x - p.d * side * off, p.d * side, p.seq, ev);
  if (t >= (p.seq === 2 ? SHOCK.cut : SHOCK.end)) { set(p, 'idle'); p.seq = 0; }
}
// life given back: never above full, never more than HEALCAP a round
function heal(S, p, n, ev, cap = HEALCAP) { if (un(p, 'nocap')) cap = 1e9; const k = Math.min(Math.round(n), KIT[p.id].hp - p.hp, cap - p.hl); if (k <= 0 || p.hp <= 0) return; p.hp += k; p.hl += k; ev('heal', { x: p.x, y: p.y, n: k, w: S.p.indexOf(p) }); }
function mate(S, p, o, ev) { // slam the king down; if it catches the opponent the whole set comes, otherwise only the king
  const t = p.t; p.vx = 0; p.inv = Math.max(p.inv, 2);
  if (t === MATE.slam) { ev('board', { x: p.x + 40 * p.d, w: S.p.indexOf(p) }); if (o.y > 0 && o.y < 90 && !o.inv && o.st !== 'dodge') { o.y = 0; o.vy = 0; } }
  if (t === 46) p.seq = p.hit === 1 ? 1 : 2;
  if (t >= 46) for (const [at, kind, side, off] of p.seq === 2 ? MATE.short : MATE.full) if (at === t) call(S, p, kind, o.x - p.d * side * off, p.d * side, p.seq, ev);
  if (t >= (p.seq === 2 ? MATE.cut : MATE.end)) { set(p, 'idle'); p.seq = 0; }
}
function call(S, p, kind, x, d, u, ev) {
  if (!u && !un(p, 'many') && S.sm.some(q => q.w === S.p.indexOf(p) && q.k === kind && q.t < 40)) return;
  S.sm.push({ k: kind, x, y: PIECE[kind].drop ? 300 : 0, d, w: S.p.indexOf(p), t: 0, h: 0, u }); ev('piece', { k: kind, x, w: S.p.indexOf(p) });
}
function pieces(S, live, ev) {
  for (const q of S.sm) {
    if (q.k === 'shade') { shadeStep(S, q, live, ev); continue; } if (q.k === 'trap') { trapStep(S, q, live, ev); continue; } if (q.k === 'brick') { brickStep(S, q, live, ev); continue; } if (q.k === 'decoy') { decoyStep(S, q, live, ev); continue; } if (q.k === 'gum') { gumStep(S, q, live, ev); continue; } if (q.k === 'snake') { snakeStep(S, q, live, ev); continue; } if (q.k === 'dome') { domeStep(S, q, live, ev); continue; } if (q.k === 'master') { masterStep(S, q, live, ev); continue; } if (q.k === 'ball') { ballStep(S, q, live, ev); continue; } if (q.k === 'spring' || q.k === 'sling') { gearStep(S, q, live, ev); continue; } if (q.k === 'film') { filmStep(S, q, live, ev); continue; } if (q.k === 'mist') { mistStep(S, q, live); continue; }
    const m = PIECE[q.k], v = S.p[1 - q.w]; q.t++;
    if (m.go && q.t > m.go[0] && q.t <= m.go[1]) q.x += m.go[2] * q.d;
    if (m.hop) { const u = q.t - m.hop[0]; q.y = u > 0 && u < m.hop[1] * 2 ? u * (m.hop[1] * 2 - u) * .22 : 0; }
    if (m.drop) { q.y = q.t < m.drop ? 300 * (1 - q.t * q.t / (m.drop * m.drop)) : 0; if (q.t === m.drop) ev('stomp', { x: q.x, w: q.w }); }
    if (m.then) q.x = Math.max(50, Math.min(WORLD - 50, q.x));
    if (m.block && live && q.t > 9 && q.t < m.life - 14) for (const r of S.pr) if (!r.dead && r.w !== q.w && Math.abs(r.x - q.x) < m.block[0] + Math.abs(r.vx) && r.y < m.block[1]) { // eats the shot and hands a little life back
      r.dead = 1; const own = S.p[q.w], n = Math.min(Math.round(r.d * .3), (un(own, 'nocap') ? 1e9 : WALLCAP) - own.wl, KIT[own.id].hp - own.hp); if (n > 0 && own.hp > 0) { own.hp += n; own.wl += n; ev('heal', { x: own.x, y: own.y, n, w: q.w }); } ev('block', { x: q.x, y: r.y, w: q.w, arm: 1 }); if ((q.b = (q.b || 0) + 1) >= m.block[2] && !un(own, 'wall')) q.t = m.life - 14; }
    if (m.burst && q.h && q.t < m.burst) q.t = m.burst; if (m.burst && !q.b && q.t >= m.burst) { q.b = 1; ev('burst', { x: q.x, y: 60, w: q.w }); }
    if (m.mend) { // the queen: heals and fires until her owner is knocked down
      const own = S.p[q.w]; if (live && !un(own, 'queen') && (own.st === 'fly' || own.st === 'lie') && q.t < m.life - 9) { q.t = m.life - 9; ev('fade', { x: q.x, w: q.w }); }
      else if (live && q.t > 24 && q.t < m.life - 9) { if (q.t % m.mend[0] === 0) heal(S, own, m.mend[1], ev); if (m.fire.includes(q.t + 14)) q.d = v.x >= q.x ? 1 : -1; if (m.fire.includes(q.t)) { const z = SHOTS.laser; S.pr.push({ x: q.x + q.d * 96, y: z.y, vx: z.vx * q.d, vy: 0, w: q.w, k: 'laser', t: 0, d: z.d, o: q.d, id: own.id, sup: 0 }); ev('laser', { x: q.x + q.d * 96, w: q.w }); } }
    }
    if (q.t > m.life) { q.dead = 1; if (m.then && live) { S.sm.push({ k: m.then, x: q.x, y: 0, d: v.x >= q.x ? 1 : -1, w: q.w, t: 0, h: 0, u: 0 }); ev('crown', { x: q.x, w: q.w }); } }
    if (live && !q.dead) m.hit.forEach(([t, n, b, d, ko], i) => {
      if (q.t < t || q.t >= t + n || q.h & 1 << i) return; const a = q.d > 0 ? [q.x + b[0], q.x + b[1], q.y + b[2], q.y + b[3]] : [q.x - b[1], q.x - b[0], q.y + b[2], q.y + b[3]], h = hurtBox(v); if (!hits(a, h)) return;
      const end = !!m.end, x = Math.max(a[0], Math.min(a[1], v.x)), y = (Math.max(a[2], h[2]) + Math.min(a[3], h[3])) / 2;
      const r = strike(S, S.p[q.w], v, q.u ? { d: q.u === 2 && end ? 150 : d, hs: 86, bs: 20, kx: end ? 9 : .8, ko: end ? ko : null, c: 4, chip: 1, sup: 1, keep: !end, fz: end ? 20 : 6 } : m.crush ? { d, hs: 28, bs: 24, kx: 9, ko, c: 4, chip: 1, cp: .3, gb: un(S.p[q.w], 'crush') } : { d, hs: 28, bs: 16, kx: 5, ko, c: 4, chip: 1 }, x, y, ev, { o: q.d }); if (r) { q.h |= m.crush ? 3 : 1 << i; if (end) ev('mate', { x, y, w: q.w, hit: r }); }
    });
  }
  S.sm = S.sm.filter(q => !q.dead);
}
function shoot(S, p, kind, i, ev, dmg) {
  const s = SHOTS[kind], rise = [0, 34, -26, 18, -44, 40, 0][i % 7] * (dmg ? 1 : 0);
  if (!un(p, 'many') && (!dmg && S.pr.some(q => q.o === p.d && q.id === p.id && q.k === kind && (q.k === 'ball' || s.calls || s.one)) || (s.calls && S.sm.some(q => q.w === S.p.indexOf(p) && q.k === s.calls)))) return;
  S.pr.push({ x: p.x + p.d * 52, y: (s.y + rise) * (kind === 'quake' ? 1 : sc(p)), vx: s.vx * p.d * (dmg ? 1.5 : 1), vy: s.vy || 0, w: S.p.indexOf(p), k: kind, t: 0, d: dmg || s.d, o: p.d, id: p.id, sup: dmg ? 1 : 0 });
  ev('shot', { x: p.x, k: kind });
}
const hurtBox = p => { const s = sc(p); if (p.st === 'fly') return [p.x - 34, p.x + 34, p.y + 6, p.y + 66]; const h = (p.st === 'atk' && (moveOf(p.id, p.mv).low || (moveOf(p.id, p.mv).run && p.t > 7 && !p.seq)) ? 70 : isDown(p) ? 94 : p.y > 0 ? 112 : 134) * s, w = 21 * s; return [p.x - w, p.x + w, p.y + (p.y > 0 ? 22 : 0), p.y + h]; };
const hits = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];

function strike(S, a, v, h, x, y, ev, shot) { // h: {d,hs,bs,kx,lv,ko,chip,c}
  const sure = (h.sure || (h.sup && un(a, 'ug'))) && v.hp > 0, held = h.grab && !un(v, 'grab'); // sure: cannot be guarded or slipped. held: a throw that beats counters
  if (v.st === 'dodge' && v.inv > 0 && !sure) { if (!v.hit) { v.hit = 1; v.m = Math.min(100, v.m + 12); v.dg = Math.min(DODGE.max, v.dg + 50); learn(S, v, SPY.slip, ev); S.hs = 9; ev('slip', { x: v.x, y: v.y, w: S.p.indexOf(v) }); } return 0; }
  if (!sure && (v.inv > 0 || v.st === 'lie' || v.st === 'rise' || (v.st === 'fly' && v.jh >= 4))) return 0;
  const dir = shot ? shot.o : h.back ? -a.d : a.d, raw = v.pi, heavy = h.c >= 3, w = S.p.indexOf(v), low = isDown(v);
  const guard = !sure && !h.gb && !h.grab && (FREE[v.st] || v.st === 'block' || v.st === 'cblock') && (raw & IN.B) && v.y <= 0 && !loose(v);
  const push = kx => { v.vx = dir * kx; if (!shot && ((v.x <= WALL + 2 && dir < 0) || (v.x >= WORLD - WALL - 2 && dir > 0)) && a.y <= 0) a.x -= dir * kx * 3.2; };
  if (v.st === 'atk' && !held && !shot && !h.sup && moveOf(v.id, v.mv).parry && v.t >= 3 && v.t < 27) { // a read: the parry answers at once
    S.hs = 14; ev('parry', { x, y, w }); v.m = Math.min(100, v.m + 14); begin(S, v, 'heavy', ev); v.t = moveOf(v.id, 'heavy').s - 3; v.d = a.x >= v.x ? 1 : -1; v.inv = 16; set(a, 'hurt'); a.stun = 22; a.mv = ''; return 2;
  }
  if (v.st === 'atk' && !held && !h.sup && !shot && moveOf(v.id, v.mv).trade) { const m = moveOf(v.id, v.mv); if (v.t >= m.s && v.t < m.s + m.n) { // takes the hit, gives a bigger one back, and takes some meter with it
    const k = un(v, 'steal') ? a.m : Math.min(15, a.m); a.m -= k; v.m = Math.min(100, v.m + k); a.rk = 180; v.t = m.s + m.n; v.inv = 18; v.d = a.x >= v.x ? 1 : -1; ev('trade', { x, y, w, n: Math.round(k) }); a.inv = 0; const was = a.st; if (was === 'dodge') set(a, 'idle'); strike(S, v, a, { d: m.trade, hs: 26, kx: 6, ko: [3.4, 6.2], c: 4 }, a.x, 100, ev, { o: v.d }); S.hs = 14; return 2; } }
  if (v.st === 'atk' && !held && !h.sup && moveOf(v.id, v.mv).absorb) { const m = moveOf(v.id, v.mv); if (v.t >= m.s && v.t < m.s + m.n) { // the blow turns into life
    heal(S, v, Math.min(m.absorb, h.d * KIT[a.id].dmg * .5), ev); v.t = m.s + m.n; v.inv = 14; S.hs = 10; ev('soak', { x, y, w }); if (!shot) { set(a, 'hurt'); a.stun = 15; a.mv = ''; a.vx = -a.d * 4; } return 2; } }
  if (v.st === 'atk' && !held && !h.sup && !shot && moveOf(v.id, v.mv).dare) { const m = moveOf(v.id, v.mv); if (v.t >= m.s && v.t < m.s + m.n) { // grins through the blow and answers with an uppercut
    v.t = m.s + m.n; v.seq = 1; v.inv = 20; v.d = a.x >= v.x ? 1 : -1; ev('dare', { x, y, w }); a.inv = 0; if (a.st === 'dodge') set(a, 'idle'); if (strike(S, v, a, { d: m.dare, hs: 26, kx: 4, ko: [1.9, 9.6], c: 4 }, a.x, 110, ev, { o: v.d }) === 1) heal(S, v, m.sip, ev, DARECAP); S.hs = 14; return 2; } }
  if (KIT[v.id].fogs && !shot && !h.sup && !h.grab && h.d > 0 && (FREE[v.st] || v.st === 'block' || v.st === 'cblock' || v.st === 'dash' || v.st === 'land' || (v.st === 'atk' && v.mv !== 'X' && !v.hit)) && v.y <= 0) { const q = mistOf(S, v); if (q && Math.abs(a.x - q.x) < MIST.r + 40) { if (!un(v, 'fog')) q.h = q.t; set(v, 'atk', MIST.t0); v.mv = 'S' + KIT[v.id].sk.indexOf('mist'); v.seq = 1; v.hit = 0; v.arm = 0; v.vx = 0; v.inv = 20; S.hs = 8; v.m = Math.min(100, v.m + 5); ev('vanish', { x: v.x, y: v.y, w }); return 0; } }
  if (v.st === 'atk' && v.mv !== 'X' && !held && !h.sup && (moveOf(v.id, v.mv).flow || moveOf(v.id, v.mv).turn || moveOf(v.id, v.mv).kalm || moveOf(v.id, v.mv).awaken)) { const r = deflect(S, a, v, h, x, y, ev, shot); if (r) return r; }
  if (v.st === 'atk' && v.mv !== 'X' && !held && !h.sup && !shot && moveOf(v.id, v.mv).stiff && v.seq === 1) { const m = moveOf(v.id, v.mv); v.seq = 2; v.t = m.s - 4; v.inv = 12; v.d = a.x >= v.x ? 1 : -1; v.m = Math.min(100, v.m + 5); S.hs = 9; ev('lean', { x: v.x, y: v.y, w }); return 2; } // bends out of the way of one blow, then comes back with both hands
  if (guard && v.pg > 0 && !h.sup) { v.pg = v.pgl = 0; set(v, raw & IN.D ? 'cguard' : 'guard'); v.vx = 0; v.stun = 0; v.inv = 8; v.m = Math.min(100, v.m + JUST.gain); S.hs = 13; if (!shot && !(a.st === 'atk' && a.mv === 'X')) a.jst = 1; learn(S, v, SPY.guard, ev); ev('just', { x, y, w, shot: shot ? 1 : 0 }); return 2; }
  if (guard) {
    set(v, raw & IN.D ? 'cblock' : 'block'); v.stun = h.bs || 12; push(h.ram ? 2 : (h.kx || 4) * 1.1); if (h.frost) v.fr = Math.max(v.fr, 60); if (h.chip || shot) v.hp = Math.max(1, v.hp - Math.round(h.d * (h.cp || .1)));
    if (KIT[v.id].typ && !(v.ka > 0) && !h.sup) heal(S, v, NAUGHTY.warm, ev, NAUGHTY.cap); if (!h.sup) naughty(S, a, NAUGHTY.guard, ev);
    learn(S, v, SPY.guard, ev); if (!h.sup) heat(S, a, HEAT.blocked, ev); S.hs = 6; a.m = Math.min(100, a.m + 3); v.m = Math.min(100, v.m + 3); ev('block', { x, y, w }); return 2;
  }
  if (v.sh > 0 && !h.sup && !h.grab) { v.sh = 0; S.hs = 10; if (!shot) { a.vx = -a.d * 3; } v.m = Math.min(100, v.m + 4); ev('plank', { x, y, w }); return 2; } // the board takes one hit for him
  let flop = 0; if (KIT[v.id].hand && !h.sup && !h.grab && h.c >= 2 && (v.dr <= 0 || un(v, 'ouch')) && v.st !== 'fly' && v.hp > 0) { flop = 1; v.dr = DRAMA.rest; v.m = Math.min(100, v.m + DRAMA.gain); h = { ...h, ko: DRAMA.ko, fz: 13 }; ev('drama', { x: v.x, y: v.y, w }); }
  if (v.st === 'atk' && v.arm > 0 && !h.sup && !(held && moveOf(v.id, v.mv).march)) { if (!un(v, 'armor')) v.arm--; v.hp = Math.max(1, v.hp - Math.round(h.d * .5)); S.hs = 9; ev('block', { x, y, w, arm: 1 }); return 1; }
  let veil = 1; if (KIT[v.id].veil && !h.sup) { const key = shot ? 'k' + (shot.k || '') : a.mv; if (v.bf > 0) veil = VEIL.hurt; else if (key && v.lm === key) { veil = VEIL.read; v.m = Math.min(100, v.m + VEIL.gain); ev('read', { x: v.x, y: v.y, w }); } v.lm = key; if (!un(v, 'seed')) a.im = 0; }
  const counter = v.st === 'atk' && v.mv !== 'X' && v.t < moveOf(v.id, v.mv).s + moveOf(v.id, v.mv).n;
  if (KIT[v.id].iron) v.cmb = 0; v.cmb++; const scale = Math.max(.3, 1 - .1 * (v.cmb - 1)) * KIT[a.id].dmg * (counter ? 1.2 : 1) * (a.rg > 0 ? 1.15 : 1) * (a.sca > 0 ? SCARE.dmg : 1) * (v.sof > 0 ? SAGE.more : 1) * (a.fu > 0 ? HEAT.dmg : 1) * (a.ka > 0 ? NAUGHTY.dmg : 1) * (a.bf > 0 ? VEIL.dmg : 1) * veil * (1 + a.eg * EGODMG) * (KIT[a.id].spy ? (a.aw > 0 ? (v.tg > 0 ? SPY.most : SPY.awake) : SPY.calm * (v.tg > 0 ? SPY.tag : 1)) : 1), dmg = h.kill ? Math.max(1, v.hp) : Math.max(1, Math.round(h.d * scale));
  if (h.sap) { v.m = Math.max(0, v.m - h.sap); ev('sap', { x: v.x, y: v.y, n: h.sap, by: KIT[a.id].sage ? 1 : 0 }); }
  if (v.fu > 0 && h.c === 1 && !h.grab && !h.sup && !(v.y > 0) && v.hp > dmg) { v.hp -= dmg; v.cd += dmg; S.hs = 5; a.m = Math.min(100, a.m + 7); ev('hit', { x, y, w, pw: 1, d: dmg, dir, n: v.cmb, ct: 0, el: a.id }); return 1; } // too angry to notice a jab
  if (KIT[v.id].iron && !h.grab && v.hp > dmg) { // iron body: hurts, never flinches
    v.hp -= dmg; v.cd += dmg; crack(S, v, dmg, ev); S.hs = h.fz || 5; if (!h.sup) a.m = Math.min(100, a.m + 7 * (KIT[a.id].mt ?? 1)); ev('hit', { x, y, w, pw: Math.min(3, h.c || 2), d: dmg, dir, n: v.cmb, ct: 0, el: a.id }); return 1; }
  v.hp = Math.max(h.keep ? 1 : 0, v.hp - dmg); v.cd += dmg; v.mv = ''; v.arm = 0; crack(S, v, dmg, ev);
  if (h.drain) heal(S, a, dmg * h.drain, ev); if (h.bleed && v.hp > 0) { if (!v.bl) ev('cutopen', { x: v.x, y: v.y, w }); v.bl = BLEED.time; } if (h.frost && v.hp > 0) { if (v.fr < 20) ev('rimed', { x: v.x, y: v.y, w }); v.fr = Math.max(v.fr, h.frost); }
  if (!h.sup) a.m = Math.min(100, a.m + (h.c >= 3 ? 11 : 7) * (KIT[a.id].mt ?? 1)); v.m = Math.min(100, v.m + 5 * (KIT[v.id].mt ?? 1));
  const dead = v.hp <= 0; if (!dead && !h.sup) heat(S, v, HEAT.hit, ev); if (v.tg > 0 && KIT[a.id].spy && !h.sup && !un(a, 'known')) { v.tg = 0; ev('used', { x: v.x, y: v.y }); }
  if (!dead && !h.sup && KIT[a.id].sage) { if (shot && shot.k === 'sermon') { v.sof = SAGE.soft; sati(S, a, SAGE.hit, ev); } else if (a.mv === 'S2') sati(S, a, SAGE.beat, ev); else if (a.mv === 'S1') sati(S, a, SAGE.hit, ev); }
  if (!dead && !h.sup) note9(S, a, shot ? 'k' + (shot.k === 'crest' ? 'wavelet' : shot.k || '') : a.mv, ev);
  if (!dead && !h.sup) smoke(S, a, h.c >= 3 ? SMOKE.hard : SMOKE.hit, ev);
  v.hv = 0; if (!dead && !h.sup) fund(S, a, h.c >= 3 ? FUND.hard : FUND.hit, ev);
  v.sn = 0; if (!h.sup) patience(S, v, h.c >= 3 ? PATIENCE.hard : PATIENCE.hit, ev);
  v.up = 0; if (!h.sup) naughty(S, v, NAUGHTY.hitme, ev);
  if (KIT[a.id].guru && !dead && !h.sup) command(S, a, AURA.hit, ev);
  if (KIT[a.id].candy && !dead && !h.sup) sweeten(S, a, SUGAR.hit[h.c >= 3 ? 1 : 0], ev);
  if (KIT[a.id].spy && !dead && !h.sup) learn(S, a, SPY.hit, ev);
  if (KIT[a.id].ego && !dead && a.eg < EGOUP && ++a.ec >= EGOHITS) pride(S, a, 1, ev);
  if (KIT[v.id].ego && (h.ko || dead)) { if (v.eg) pride(S, v, -EGOUP, ev); v.ec = 0; }
  if (h.ko || v.y > 0 || dead) {
    const l = h.ko || [2.2, 6.4]; v.jh++; set(v, 'fly'); v.vx = dir * (l[0] + (dead ? 2 : 0)); v.vy = Math.max(3.6, l[1] - (v.jh - 1) * 1.5) + (dead ? 1.5 : 0); v.y = Math.max(v.y, 1); v.d = -dir; if (flop) v.jh = 9;
  } else { set(v, low ? 'churt' : y - v.y < 84 * sc(v) ? 'gut' : 'hurt'); v.stun = Math.max(8, (h.hs || 15) + (counter ? 5 : 0) - (v.cmb > 4 ? (v.cmb - 4) * 2 : 0)); push(h.kx || 4); if (h.dizzy && (!v.dz || un(a, h.slump ? 'sleep' : 'stun'))) { v.dz = 1; if (h.slump && v.st === 'hurt') v.st = 'gut'; v.stun = h.dizzy; ev('dizzy', { x: v.x, y: v.y, w }); } }
  S.hs = h.fz || (dead ? 16 : h.sup ? 5 : heavy ? 12 : h.c === 2 ? 9 : 7);
  ev('hit', { x, y, w, pw: dead ? 4 : h.c || 2, d: dmg, dir, n: v.cmb, ct: counter ? 1 : 0, el: a.id });
  return 1;
}
function checkHit(S, p, o, ev) {
  if (p.st !== 'atk') return;
  let m = moveOf(p.id, p.mv), t = p.t, last = 0;
  if (p.mv === 'X' && (m.promo || m.abduct || m.cage || m.blackout || m.tantrum || m.movie || m.noise || m.goo || m.rule || m.truth || m.symph || m.cypher || m.opening || m.king || m.exam || m.rig || m.room || m.cold)) return; if (m.run && p.seq !== 1) return; if (m.stiff) { if (p.seq & 1) return; if (p.seq === 2) m = { ...m, d: STIFF.palm, ko: [5, 5.8], box: [0, 98, 40, 124] }; } if (m.var) m = { ...m, ...m.var[p.seq] };
  if (p.mv === 'X' && m.shock) { if (p.hit || p.seq || t < SHOCK.hit || t > SHOCK.hit + 6) return; m = { d: 30, hs: 100, bs: 20, kx: .4, box: [-130, 330, 0, 118], c: 4, sup: 1, chip: 1, keep: 1, fz: 10 }; if (o.y > 0 && o.y < 70 && !o.inv && o.st !== 'dodge') { o.y = 0; o.vy = 0; } }
  else if (p.mv === 'X' && m.mate) { if (p.hit || p.seq || t < MATE.slam || t > MATE.slam + 5) return; m = { d: 44, hs: 96, bs: 20, kx: 8, box: [-70, 340, 0, 74], c: 4, sup: 1, chip: 1, keep: 1, fz: 9 }; }
  else if (p.mv === 'X') {
    const st = m.seq[p.seq]; if (!st || m.volley) return; const wind = m.beam ? (p.seq ? 1 : 99) : m.quake ? 12 : 3; if (p.hit || p.stun < wind || p.stun > wind + 4) return;
    last = p.seq === m.seq.length - 1; m = { d: last ? m.last : m.d, hs: m.quake ? 40 : 26, bs: 18, kx: m.quake ? 1.4 : m.beam ? 1 : .6, box: m.beam ? [30, 700, 66, 126] : m.quake ? [-30, 190, 0, 70] : [-10, 96, 30, 150], c: 4, sup: 1, chip: 1, ko: last ? [4, 11] : null };
  } else {
    if (m.grab) { if (t >= m.s && t < m.s + m.n && !p.hit && o.y <= 0 && Math.abs(o.x - p.x) < Math.max(78, 27 * (sc(p) + sc(o)) + 14) && !o.inv && (FREE[o.st] || o.st === 'dodge' || o.st === 'atk' || o.st === 'land' || o.st === 'dash' || o.st === 'puppet' || o.st === 'hello')) { p.hit = 1; if (o.bt && o.b === 'throw') { p.vx = -p.d * 5; set(p, 'back', 8); set(o, 'back', 8); o.vx = p.d * 5; ev('block', { x: (p.x + o.x) / 2, y: 90, w: 0 }); return; } strike(S, p, o, { d: m.d, ko: [4.4, 8.6], c: 3, grab: 1 }, o.x, 90, ev); } return; }
    if (p.hit || t < m.s || t >= m.s + m.n || !m.box) return;
  }
  const s = sc(p), b = m.sup && un(p, 'ug') && !m.beam ? [-WORLD, WORLD, 0, 400] : m.box, a = p.d > 0 ? [p.x + b[0] * s, p.x + b[1] * s, p.y + b[2] * s, p.y + b[3] * s] : [p.x - b[1] * s, p.x - b[0] * s, p.y + b[2] * s, p.y + b[3] * s], h = hurtBox(o); if (KIT[o.id].tiny) a[2] = Math.min(a[2], o.y + 20);
  if (!hits(a, h)) return;
  const x = p.d > 0 ? Math.min(a[1], o.x + 6) : Math.max(a[0], o.x - 6), y = (Math.max(a[2], h[2]) + Math.min(a[3], h[3])) / 2;
  const r = strike(S, p, o, m, x, y, ev); if (r) { p.hit = r; if (r === 1 && m.ram && o.hp > 0) o.wb = 40; if (r === 1 && m.march) pride(S, p, 1, ev); if (m.low && r) p.vx *= .2; }
}
function physics(S, p, ev) {
  p.x += p.vx;
  if (p.st === 'dodge' && p.y > 0) p.vy = 0;
  else if (p.y > 0 || p.vy > 0) {
    p.y += p.vy; p.vy -= GRAV;
    if (p.y <= 0 && p.vy <= 0) {
      p.y = 0; p.vy = 0;
      if (p.st === 'netted') p.vx *= .5;
      else if (p.st === 'fly') { set(p, 'lie'); p.vx *= .5; ev('fall', { x: p.x }); }
      else if (p.st === 'atk') { const m = moveOf(p.id, p.mv); p.stun = m.fly ? m.r - 4 : 3; set(p, 'land'); p.vx = 0; ev('land', { x: p.x }); }
      else { p.stun = 3; set(p, 'land'); p.vx = 0; ev('land', { x: p.x }); }
    }
  }
  p.t++; if (p.inv > 0) p.inv--;
}
function step(S, i0, i1, ev) {
  S.f++;
  const [a, b] = S.p; if (a.cnf > 0) i0 = flipLR(i0); if (b.cnf > 0) i1 = flipLR(i1); const raw = [i0, i1]; // confused: left is right
  if (S.ph === 'intro') { S.pt++; a.t++; b.t++; a.pi = i0; b.pi = i1; const go = S.rd === 1 ? 170 : 110; if (S.pt === go - 84) ev('round', { n: S.rd }); if (S.pt === go - 26) ev('go', {}); if (S.pt >= go) { S.ph = 'fight'; S.pt = 0; set(a, 'idle'); set(b, 'idle'); } return; }
  readInput(a, i0); readInput(b, i1);
  if (S.sf > 0) { S.sf--; a.bt && a.bt++; b.bt && b.bt++; return; }
  if (S.hs > 0) { S.hs--; if (a.bt) a.bt++; if (b.bt) b.bt++; return; }
  if (S.ph === 'ko') { S.pt++; if (S.pt < 70 && S.f % 3) return; }
  const live = S.ph === 'fight';
  if (S.ph === 'end') { a.t++; b.t++; S.pt++; return; }
  control(S, a, b, live ? i0 : 0, ev); control(S, b, a, live ? i1 : 0, ev);
  a.tap = b.tap = 0; physics(S, a, ev); physics(S, b, ev);
  // bodies push apart
  const need = 27 * (sc(a) + sc(b)), dx = b.x - a.x;
  if (Math.abs(dx) < need && !gone(a) && !gone(b) && !running(a) && !running(b) && Math.abs(a.y - b.y) < 84 && a.st !== 'lie' && b.st !== 'lie' && a.st !== 'fly' && b.st !== 'fly' && a.st !== 'dodge' && b.st !== 'dodge' && !(a.st === 'atk' && moveOf(a.id, a.mv).low && a.hit) && !(b.st === 'atk' && moveOf(b.id, b.mv).low && b.hit)) { const e = (need - Math.abs(dx)) / 2, s = dx >= 0 ? 1 : -1; a.x -= s * e; b.x += s * e; }
  for (const p of S.p) p.x = Math.max(WALL, Math.min(WORLD - WALL, p.x));
  for (const p of S.p) if (p.wb > 0) { p.wb--; if (p.st !== 'fly' && p.st !== 'hurt' && p.st !== 'gut') p.wb = 0; else if (live && p.hp > 0 && (p.x <= WALL + 2 || p.x >= WORLD - WALL - 2)) { const q = S.p[1 - S.p.indexOf(p)], d = Math.round(34 * KIT[q.id].dmg * (un(q, 'crash') ? 3 : 1)); p.wb = 0; p.hp = Math.max(1, p.hp - d); p.cd += d; p.vx = (p.x < WORLD / 2 ? 1 : -1) * 1.6; p.vy = Math.max(p.vy, 5); if (p.st !== 'fly') set(p, 'fly'); p.y = Math.max(p.y, 1); S.hs = 12; ev('wallhit', { x: p.x, y: p.y + 70, w: S.p.indexOf(p), d }); } }
  const gap = Math.abs(a.x - b.x); if (gap > MAXD) { const e = (gap - MAXD) / 2, s = b.x > a.x ? 1 : -1; a.x += s * e; b.x -= s * e; }
  if (live) { const first = S.f & 1; checkHit(S, S.p[first], S.p[1 - first], ev); checkHit(S, S.p[1 - first], S.p[first], ev); }
  // projectiles
  for (const q of S.pr) {
    const z = SHOTS[q.k], v = S.p[1 - q.w]; q.x += q.vx; q.t++; if (z.g) { q.y += q.vy; q.vy -= z.g; if (q.y < 8) { q.dead = 1; ev(z.tiny ? 'bounce' : 'boom', { x: q.x, y: 10, w: q.w }); if (live && hits([q.x - (z.r || 46), q.x + (z.r || 46), 0, z.r ? 110 : 60], hurtBox(v))) strike(S, S.p[q.w], v, { ...z, d: q.d, c: 4, chip: 1 }, q.x, 30, ev, q); } }
    if (z.calls && !q.dead && q.t > z.life) { q.dead = 1; call(S, S.p[q.w], z.calls, q.x, q.o, 0, ev); }
    if (q.t > z.life || q.x < -30 || q.x > WORLD + 30) q.dead = 1;
    if (!q.dead && live) { const bx = [q.x - z.w, q.x + z.w, q.y - z.h / 2, q.y + z.h / 2]; if (KIT[v.id].tiny) bx[2] = Math.min(bx[2], v.y + 20); if (hits(bx, hurtBox(v))) { const r = strike(S, S.p[q.w], v, { ...z, d: q.d, c: z.c || 4, chip: 1, sup: q.sup, hs: q.sup ? 26 : z.hs, kx: q.sup ? 2 : z.kx, ko: q.d === 104 ? [4, 9] : z.ko }, q.x, q.y, ev, q); if (r === 1 && z.scan) { v.tg = SPY.tagged; learn(S, S.p[q.w], SPY.scan, ev); ev('scanned', { x: v.x, y: v.y, w: 1 - q.w }); } if (r) { q.dead = 1; if (z.calls) call(S, S.p[q.w], z.calls, q.x - 34 * q.o, q.o, 0, ev); if (z.g && !z.tiny) ev('boom', { x: q.x, y: q.y, w: q.w }); } } }
    for (const r of S.pr) if (!q.dead && !r.dead && r.w !== q.w && Math.abs(r.x - q.x) < 24 && Math.abs(r.y - q.y) < 30) { q.dead = r.dead = 1; ev('block', { x: q.x, y: q.y, w: 0 }); }
  }
  S.pr = S.pr.filter(q => !q.dead); pieces(S, live, ev);
  for (const p of S.p) if (p.jst) { p.jst = 0; if (p.st === 'atk' && p.hp > 0) { p.mv = ''; p.arm = 0; p.inv = 0; if (p.y > 0) { set(p, 'fly'); p.vx = -p.d * 1.2; p.vy = 3; } else { set(p, 'hurt'); p.stun = JUST.stun; p.vx = -p.d * 2; } } } // read perfectly: thrown off balance
  if (S.train) {
    S.tm = ROUND_T; for (const p of S.p) { if (FREE[p.st] || p.st === 'rise') { p.hp = KIT[p.id].hp; } if (p.hp <= 0) p.hp = 1; } if (FREE[a.st]) { a.m = 100; a.dg = DODGE.max; } return;
  }
  if (live) {
    if (S.tm > 0 && !(S.sm.some(q => q.u)) && !S.p.some(p => p.seq && (abducting(p) || caging(p) || blacking(p) || raging(p) || filming(p) || roaring(p) || gooey(p) || ruling(p) || truthing(p) || symphing(p) || cyphering(p) || opening(p) || kinging(p) || examining(p) || rigging(p) || rooming(p) || chilling(p)))) S.tm--;
    const d0 = a.hp <= 0, d1 = b.hp <= 0;
    if (d0 || d1 || S.tm <= 0) {
      S.ph = 'ko'; S.pt = d0 || d1 ? 0 : 70; const pa = a.hp / KIT[a.id].hp, pb = b.hp / KIT[b.id].hp;
      S.win = d0 && d1 ? 2 : d0 ? 1 : d1 ? 0 : pa === pb ? 2 : pa > pb ? 0 : 1;
      if (S.win < 2) S.p[S.win].wins++; else { if (a.wins < S.best - 1) a.wins++; if (b.wins < S.best - 1) b.wins++; }
      ev(d0 || d1 ? 'ko' : 'time', { w: S.win, perfect: S.win < 2 && S.p[S.win].hp >= KIT[S.p[S.win].id].hp });
    }
  } else if (S.ph === 'ko' && S.pt > 100) {
    const L = S.win < 2 ? S.p[1 - S.win] : null, kind = !!L && !!(KIT[L.id].guru || KIT[L.id].typ || KIT[L.id].py || KIT[L.id].hm || KIT[L.id].sage); if (kind && L.st !== 'humble' && L.y <= 0 && ((L.st === 'lie' && L.t > 24) || (L.hp > 0 && FREE[L.st]))) { const t = L.hp > 0 ? HUMBLE[3] : 0; set(L, 'humble'); L.t = t; L.vx = 0; L.d = S.p[S.win].x >= L.x ? 1 : -1; ev('mercy', { x: L.x, w: 1 - S.win }); } // he does not stay down: he gets up and is glad for them
    if (S.pt <= 130) return;
    if (S.win < 2 && S.p[S.win].st !== 'win' && S.p[S.win].y <= 0 && !(S.p[S.win].st === 'fly')) { set(S.p[S.win], 'win'); S.p[S.win].vx = 0; }
    if (S.pt > (kind ? a.wins >= S.best || b.wins >= S.best ? 460 : 375 : 250)) {
      if (a.wins >= S.best || b.wins >= S.best) { S.ph = 'end'; S.pt = 0; S.win = a.wins >= S.best ? 0 : 1; }
      else { const w = [a.wins, b.wins], m = [a.m, b.m], cy_ = [a.cyp, b.cyp], sy_ = [a.syp, b.syp], tr_ = [a.trp, b.trp]; S.p = [newFighter(a.id, 385, 1), newFighter(b.id, 615, -1)]; S.p.forEach((p, i) => { p.wins = w[i]; p.m = m[i]; p.cyp = cy_[i]; p.syp = sy_[i]; p.trp = tr_[i]; p.pi = raw[i]; }); S.pr = []; S.sm = []; S.tm = ROUND_T; S.rd++; S.ph = 'intro'; S.pt = 0; S.win = -1; ev('reset', {}); }
    }
  }
}

// ---- which picture to show: [animation, frame, trail] ----------------------------
function frameFor(D, p, S) { const r = maskedFrame(D, p, S); if (p.bf > 0 && D._an && D._an['u_' + r[0]]) r[0] = 'u_' + r[0]; return r; } // bare-faced twins of every picture
function maskedFrame(D, p, S) {
  const n = a => animOf(D, a).f.length, loop = a => { const A = animOf(D, a); return [a, (p.t / A.sp | 0) % A.f.length]; }, hold = a => { const A = animOf(D, a); return [a, Math.min(A.f.length - 1, p.t / A.sp | 0)]; }, part = (a, u) => [a, Math.min(n(a) - 1, u * n(a) | 0)];
  if (S.ph === 'intro' && S.rd === 1 && S.pt < 84) { const A = animOf(D, 'ready'); return ['ready', Math.min(A.f.length - 1, S.pt / 84 * A.f.length | 0)]; }
  const strikeAt = (a, t, s, k, r, cyc) => { const A = animOf(D, a), N = A.f.length, h = A.hf ?? 0, e = A.he ?? h; if (t < s) return [a, h ? Math.min(h - 1, t * h / s | 0) : 0]; if (t < s + k) { const c = e - h + 1, u = t - s; return [a, h + (cyc ? (u / cyc | 0) % c : Math.min(c - 1, u * c / k | 0)), c > 1 || u < 3]; } const q = N - e - 1; return q > 0 ? [a, e + 1 + Math.min(q - 1, (t - s - k) * q / r | 0)] : [a, e]; };
  switch (p.st) {
    case 'walk': return loop(p.su > 0 && D._an && D._an.run ? 'run' : 'walk'); case 'wback': { const A = animOf(D, 'walk'); return ['walk', A.f.length - 1 - (p.t / (A.sp + 1) | 0) % A.f.length]; }
    case 'crouch': return hold('crouch'); case 'land': case 'pre': return ['crouch', 0]; case 'air': return p.vy > 1 ? hold('up') : hold('down');
    case 'dash': return part('dash', p.t / 16); case 'back': return part('back', p.t / 19); case 'dodge': return part(p.dd > 0 ? 'dodge' : 'back', p.t / DODGE.end); case 'guard': case 'block': return hold('guard'); case 'cguard': case 'cblock': return hold('cguard');
    case 'hurt': if (p.up > 0) return ['idle', 0]; case 'gut': case 'churt': return part(p.st, Math.min(.99, p.t / Math.max(1, p.stun)));
    case 'netted': return p.y > 20 ? part('fly', .5) : p.t < 9 ? part('fly', .99) : p.t < Math.min(38, p.stun * .5) ? part('lie', .99) : part('churt', .6);
    case 'held': { const A = animOf(D, 'gut'); return ['gut', p.t % 14 < 5 || A.f.length < 2 ? 0 : 1]; }
    case 'humble': { const k = HUMBLE.findLastIndex(q => p.t >= q), t = p.t; return ['humble', Math.min(n('humble') - 1, k < 6 ? k : k === 6 ? 6 + (t >> 3 & 1) : k === 7 ? 8 : k === 8 ? 9 : 10 + ((t - HUMBLE[9]) % 190 > 24 ? 1 : 0))]; }
    case 'hello': return part('win', .2 + Math.min(.7, p.t / 48)); case 'puppet': return loop('walk'); case 'float': return part('fly', 0); case 'caged': return part('hurt', .9); case 'fly': return part('fly', p.vy > 1 ? 0 : Math.min(.99, .5 + -p.vy / 20)); case 'lie': return hold('lie'); case 'rise': return part('rise', p.t / 18); case 'win': return loop('win');
    case 'atk': {
      if (p.mv === 'X') {
        const m = moveOf(p.id, 'X'); if (m.mate) { const t = p.t, N = n('x'), k = t < 12 ? 0 : t < MATE.slam ? 1 : t < 48 ? 2 : t < 58 ? 3 : t < 84 ? 4 : t > (p.seq === 2 ? MATE.cut : MATE.end) - 16 ? 3 : 5; return ['x', Math.min(N - 1, k)]; }
        if (m.shock) { const t = p.t, N = n('x'); return ['x', Math.min(N - 1, t < 16 ? 0 : t < 48 ? 1 : p.seq === 1 && t > 120 && t < 160 ? 2 : 3)]; }
        if (m.tantrum) { const t = p.t, k = p.seq !== 1 ? (t < TAN.yell - 4 ? 0 : 1) : t < 54 ? 1 : t < TAN.lift ? (TAN.toss.some(q => t >= q - 9 && t < q - 3) ? 6 : 5) : t < TAN.slam - 4 ? 2 : t < TAN.slam + 26 ? 3 : 4; return ['x', Math.min(n('x') - 1, k)]; }
        if (m.blackout) { const t = p.t, k = p.seq !== 1 ? (t < 16 ? 0 : t < BLK.rush ? 1 : t < BLK.grab ? 5 : 1) : t < BLK.cuts[0] - 6 ? 1 : t < BLK.stand ? 5 + (t >> 2 & 1) : t < BLK.punch - 2 ? 2 : t < BLK.punch + 22 ? 3 : 4; return ['x', Math.min(n('x') - 1, k)]; }
        if (m.truth) { const t = p.t, C = truOf(p), hit = p.seq === 1 || p.seq === 3, N = n('x') - 1, B = C.bangs; let f; if (t < 14) f = 0; else if (t < TRUTH.act) f = 1; else if (t < TRUTH.grab + 2) f = 2; else if (!hit) f = 9; else if (t < C.fall - 14) f = C.words.some(h => t >= h - 4 && t < h + 5) ? 4 : 3; else if (t < C.fall + 8) f = 4; else if (t < C.blow - 1 && C.hush && t >= C.hush && t < C.blow - 9) f = t < C.hush + 12 ? 7 : 8; else if (t >= C.blow && t < C.blow + 16 || B.some(h => t >= h && t < h + 7)) f = 6; else f = t < C.blow ? 5 : 9; return ['x', Math.min(N, f)]; }
        if (m.symph) { const t = p.t, C = symOf(p), H = C.at, hit = p.seq === 1 || p.seq === 3; let i = -1; for (const h of H) if (t >= h - 9) i++; return ['x', Math.min(n('x') - 1, t < 16 ? 6 : t < (hit ? H[0] - 9 : SYM.grab + 8) ? 0 : !hit ? 6 : t < C.turn ? (t < H[i] + 3 ? 1 : i & 1 ? 3 : 2) : t < C.snap - 8 ? 4 : t < C.end_ + 34 ? 5 : 4)]; }
        if (m.cypher) { const t = p.t, C = cypOf(p), H = C.hits, hit = p.seq === 1 || p.seq === 3; let i = -1; for (const q of H) if (t >= q - 5) i++; return ['x', Math.min(n('x') - 1, t < 20 ? 0 : t < (hit ? CYP.grab + 3 : CYP.grab) ? 1 : !hit ? (t < CYP.grab + 14 ? 2 : 7) : i < 0 ? 2 : t < Math.min(C.king, C.fall) ? (i & 1 ? 6 : 3) : t < C.hush && t < C.fall ? 3 : t < C.fall ? 7 : t < C.slam + 12 ? 4 : 5)]; }
        if (m.opening) { const t = p.t, O = OPEN, hit = p.seq === 1; return ['x', Math.min(n('x') - 1, t < 26 ? 0 : t < (hit ? O.call : O.grab) ? 2 : !hit ? 0 : t < O.hits[0] - 8 ? 6 : t < 192 ? 7 : t < O.money ? (t % 10 < 6 ? 4 : 7) : t < O.hush ? 1 : t < O.fall ? 3 : t < O.drop ? 2 : t < O.done ? 4 : 5)]; }
        if (m.king) { const t = p.t, K = KING, hit = p.seq === 1; let near = 0; for (const q of K.hits) if (Math.abs(t - q) < 6) near = 1; return ['x', Math.min(n('x') - 1, t < 20 ? 0 : t < 32 ? 1 : t < K.grab ? 2 : !hit ? 0 : t < K.rise + 6 ? 3 : t < K.hits[3] + 6 ? 4 : t < K.toss ? near ? 5 : 7 : t < K.hang ? 3 : t < K.dive ? 1 : t < K.calm ? 5 : 6)]; }
        if (m.exam) { const t = p.t, a = EXAM, hit = p.seq === 1; return ['x', Math.min(n('x') - 1, t < 24 ? 0 : t < (hit ? a.rise - 8 : a.grab) ? 1 : !hit ? 0 : t < a.hits[0] - 4 ? 2 : t < a.hush ? 3 + (t >> 2) % 3 : t < a.slam ? 6 : t < a.stamp + 6 ? 7 : 8)]; }
        if (m.rule) { const t = p.t; let i = -1; for (const q of RULE.hits) if (t >= q - 6) i++; const k = t < 14 ? 0 : p.seq !== 1 && t < RULE.grab ? 1 : p.seq !== 1 ? 0 : t < RULE.hits[0] - 6 ? 2 : t < RULE.clench ? (i & 1 ? 4 : 3) : t < RULE.slam + 26 ? 5 : 6; return ['x', Math.min(n('x') - 1, k)]; }
        if (m.goo) { const t = p.t, k = t < 14 ? 0 : t < GOO.act - 2 ? 1 : p.seq !== 1 ? 2 : t < GOO.rise ? 2 : t < GOO.blow ? 3 : t < GOO.blow + 12 ? 4 : t < GOO.pop ? 5 : t < GOO.pop + 24 ? 2 : 6; return ['x', Math.min(n('x') - 1, k)]; }
        if (m.rig) { const t = p.t, k = p.seq !== 1 ? (t < RIG.cast - 2 ? 0 : t < RIG.cast + 26 ? 5 : 7) : t < RIG.build ? 6 : t < RIG.away ? ((t >> 2) & 1 ? 1 : 8) : t < RIG.run ? 9 : t < RIG.shoot - 2 ? 2 : t < RIG.goal + 22 ? 3 : t < RIG.goal + 34 ? 7 : 4; return ['x', Math.min(n('x') - 1, k)]; }
        if (m.room) { const t = p.t, k = p.seq === 0 || p.seq === 2 ? (t < ROOM.act ? 0 : t < ROOM.grab ? 1 : t < ROOM.grab + 10 ? 2 : t < ROOM.cut - 14 ? 5 : 6) : t < ROOM.walk - 6 ? 0 : t < ROOM.raise ? 1 : t < ROOM.swing - 2 ? 2 : t < ROOM.face ? 5 : t < ROOM.leap ? 2 : t < ROOM.chop ? 3 : t < ROOM.chop + 46 ? 4 : 6; return ['x', Math.min(n('x') - 1, k)]; }
        if (m.cold) { const t = p.t, k = p.seq === 0 || p.seq === 2 ? (t < COLD.act ? 0 : t < COLD.grab ? 8 : t < COLD.grab + 10 ? 2 : t < COLD.cut - 14 ? 3 : 7) : t < COLD.walk - 4 ? 0 : t < COLD.show ? 1 : t < COLD.cuts[0] - 3 ? 2 : t < COLD.start - 4 ? (COLD.cuts.some(q => t >= q - 2 && t < q + 8) ? 3 : 2) : t < COLD.rev ? 6 : t < COLD.chop - 1 ? 4 : t < COLD.chop + 48 ? 5 : 7; return ['x', Math.min(n('x') - 1, k)]; }
        if (m.noise) { const t = p.t, k = p.seq !== 1 ? (t < NOI.act - 1 ? 0 : t < NOI.act + 30 ? 1 : 4) : t < NOI.runs[0] - 6 ? 1 : t < NOI.stand - 2 ? (NOI.runs.some(q => t >= q - 2 && t < q + 3) ? 8 : [2, 5, 6, 7][(t >> 1) % 4]) : t < NOI.cup ? 0 : t < NOI.blast + 30 ? 3 : 4; return ['x', Math.min(n('x') - 1, k)]; }
        if (m.movie) { const t = p.t, i = MOV.cuts.findIndex(q => t < q + 7), k = p.seq !== 1 ? (t < 14 ? 0 : t < MOV.act - 3 ? 1 : 2) : t < MOV.cuts[0] - 7 ? 2 : t < MOV.face && i >= 0 ? 5 + i : t < MOV.punch - 24 ? 1 : t < MOV.punch - 2 ? 12 : t < MOV.punch + 24 ? 3 : 4; return ['x', Math.min(n('x') - 1, k)]; }
        if (m.cage) { const t = p.t; return ['x', Math.min(n('x') - 1, p.seq !== 1 || t < CAGE.sit ? 0 : t < CAGE.snap ? 1 : t < CAGE.stand ? 2 : 3)]; }
        if (m.abduct) { const t = p.t; return ['x', Math.min(n('x') - 1, p.seq === 1 || p.seq === 3 ? (t < ABD.leap - 8 ? 0 : t < ABD.leap ? 1 : t < ABD.slam - 6 ? 2 : 3) : 0)]; }
        if (m.promo) { const t = p.t, N = n('x'); return ['x', Math.min(N - 1, t < 14 ? 0 : t < 30 ? 1 : t < 46 ? 2 : 3)]; }
        const q = m.seq[Math.min(p.seq, m.seq.length - 1)]; if (p.t < 5) return ['x', 0];
        if (m.beam) { const A = animOf(D, 'x'), h = A.hf, c = A.he - h + 1; return p.seq ? (p.seq === m.seq.length - 1 && p.stun > 16 ? ['x', A.f.length - 1] : ['x', h + (p.t >> 2) % c]) : ['x', Math.min(h - 1, p.stun * h / 22 | 0)]; }
        if (m.rush && !p.seq && p.stun <= 1) return ['dash', 0];
        return strikeAt(m.rush ? q[0] : 'x', p.stun, m.quake ? 12 : 3, 4, q[1] - (m.quake ? 16 : 7));
      }
      const m = moveOf(p.id, p.mv), at = k => { const a = 's' + p.mv[1]; return [a, Math.min(n(a) - 1, k)]; }, t = p.t;
      if (m.needle) return at(t < NEEDLE.go ? 0 : t < m.s - 1 ? 1 : t < m.s + m.n + 7 ? 2 : t < m.s + m.n + 15 ? 3 : 4); if (m.snare) return at(t < 8 ? 0 : t < m.s ? 1 : t < m.s + 10 ? 2 : 3);
      if (m.wire) return at(t < m.s - 3 ? 0 : p.seq === 1 || (p.seq === 2 && t < m.s + m.n + 4) ? 2 : t >= m.s + m.n ? (p.seq === 1 && t < m.s + m.n + 7 ? 2 : 3) : 1); if (m.mist) return at(p.seq ? (t < MIST.go + 2 ? 2 : t < MIST.hit + 12 ? 3 : 4) : t < 7 ? 0 : 1);
      if (m.preach) return at(t < m.s - 7 ? 0 : t < m.s ? 1 : t < m.s + m.n + 6 ? 2 : 3); if (m.awaken) return at(!p.seq ? 0 : t < m.s + m.n + WAKE.wait - 1 ? 1 : t < m.s + m.n + 20 ? 2 : 3); if (m.lecture) { const u = t - m.s; if (u < -1) return at(0); const i = LECT.at.findLastIndex(q => u >= q - 1); if (i < 0) return at(0); if (i === 4) return at(u < 48 ? 2 : 4); const nx = LECT.at[i + 1]; return at(u >= nx - 4 && !(i & 1 ^ 1) ? 3 : i & 1 ? 1 : 2); }
      if (m.flurry) return at(t < m.s ? 0 : t < m.s + m.n ? 1 + ((t >> 2) & 1) : 3); if (m.mirage) return at(t < m.s ? 0 : t < m.s + MIRA.in_ ? 1 : t < m.s + MIRA.hit - 1 ? 2 : 3); if (m.hums) return at(t < m.s ? 0 : t < m.s + m.n ? 1 + ((t >> 4) & 1) : 3);
      if (m.rap) return at(t < 7 ? 0 : t < m.s ? 1 : t < m.s + m.n + 6 ? 2 : 3); if (m.boombap) return at(t < m.s ? 0 : t < m.s + 7 ? 1 : t < m.s + BOOM.gap ? 2 : 3); if (m.kalm) return at(!p.seq ? (t < m.s + m.n ? (t % 30 < 18 ? 0 : 1) : 1) : t < m.s + m.n + KALM.wait - 2 ? 2 : t < m.s + m.n + KALM.wait + 9 ? 3 : 4);
      if (m.curse) return at(t < 9 ? 0 : t < m.s ? 1 : t < m.s + 14 ? 2 : 3); if (m.dome) return at(t < 8 ? 0 : t < m.s ? 1 : t < m.s + 16 ? 2 : 3); if (m.callup) return at(t < 7 ? 0 : t < m.s ? 1 : 2);
      if (m.pyprint) return at(t < 9 ? 0 : t < m.s - 1 ? 1 : t < m.s + 13 ? 2 : 3); if (m.pysnake) return at(t < m.s - 5 ? 0 : t < m.s + 15 ? 1 : 2); if (m.pyloop) return at(!p.seq ? (t < 8 ? 0 : t < m.s ? 1 : t < m.s + m.n ? 2 : 0) : p.seq > 7 ? 3 : ((t - m.s) / 6 | 0) & 1 ? 1 : 2);
      if (m.setup) return at(t < 9 ? 0 : t < m.s ? 1 : t < m.s + m.n + 9 ? 2 : 3); if (m.typing) return at(t < m.s ? 0 : t < m.s + m.n ? (p.rc >= 99 ? 4 : 0 + (t >> 2) % 4) : 4); if (m.redo) return at(t < 3 ? 0 : t < m.s - 4 ? 1 : t < m.s ? 2 : t < m.s + m.n + 12 ? 3 : 0);
      if (m.flow) return at(!p.seq ? (t < m.s + m.n ? 0 : 3) : t < m.s + m.n + 9 ? 1 : 2); if (m.turn) return at(!p.seq ? (t < m.s + m.n ? 0 : 3) : t < m.s + m.n + 4 ? 1 : t < m.s + m.n + 18 ? 2 : 3); if (m.stick) { const u = t - m.s - 6; return at(t < m.s + 6 && !p.seq ? 0 : p.seq === 4 ? 4 : p.seq === 3 ? 0 : u < 5 ? 0 : 1 + ((u - 5) / 7 | 0) % 3); }
      if (m.hug) return at(t < m.s - 3 ? 0 : !p.seq ? 1 : p.seq === 1 ? ((t - m.s) % 14 < 9 ? 3 : 2) : p.seq === 3 ? 4 : 1); if (m.gum) return at(t < 9 ? 0 : t < 17 ? 1 : t < m.s ? 2 : 3); if (m.stiff) return at(p.seq === 1 || p.seq === 3 ? 7 : p.seq === 2 ? 8 : t < m.s - 4 ? (t >> 2) % 6 : 6);
      if (m.takraw) return at(t < m.s - 6 ? 0 : t < m.s + 9 ? 1 : 2); if (m.rod) return at(t < m.s - 3 ? 0 : p.seq === 1 ? 2 : p.seq === 3 ? 3 : p.seq === 2 && t > m.s + 3 ? 2 : 1); if (m.fix) return at(t < 9 ? 0 : t < m.s ? (t >> 2) & 1 : 2);
      if (m.shh) return at(t < 9 ? 0 : t < m.s - 1 ? 1 : t < m.s + 18 ? 2 : 3); if (m.ram) return at(t < m.s ? 0 : t < m.s + m.n && !p.hit ? 1 + (t >> 2) % 3 : 4); if (m.word) return at(t < 6 ? 3 : t < m.s + m.n + 11 ? p.seq : 3);
      if (m.mind) return at(t < 9 ? 0 : t < m.s + 2 ? 1 : t < m.s + 12 ? 2 : 3); if (m.tape) return at(t < 9 ? 0 : t < m.s - 2 ? 1 : t < m.s + 5 ? 2 : 3); if (m.decoy) return at(t < m.s - 4 ? 0 : t < m.s ? 1 : 2);
      if (m.hurl) return at(t < 8 ? 0 : t < m.s ? 1 : t < m.s + m.n + 9 ? 2 : 3);
      if (m.run) return at(t < 9 ? 0 : !p.seq ? 1 + (t >> 2) % 3 : p.seq === 2 || t < m.s - 1 ? 4 : 5);
      if (m.trap) return at(t < m.s + 4 ? 0 : 1);
      if (m.march) return at(t < 8 ? 0 : t < m.s - 1 ? 1 + (t >> 3 & 1) : 3);
      if (m.var) return at(t < 4 ? 3 : t < m.s + m.n + 9 ? p.seq : 3);
      if (m.copy) return at(t < 8 ? 0 : t < m.s ? 1 : t < m.s + m.n + 6 ? 2 : 3);
      if (m.ride) return at(t < m.s ? 0 : !p.seq ? 1 : p.y > 0 ? 2 : 3);
      if (m.away) return at(t < Math.min(5, awayAt(m)) ? 0 : t < m.warp ? 1 : t < m.s ? 2 : 3);
      if (m.dare) return at(p.seq ? (t < m.s + m.n + 3 ? 1 : 2) : t < m.s + m.n ? 0 : 3);
      return strikeAt(p.mv[0] === 'S' ? 's' + p.mv[1] : p.mv, p.t, m.s, m.n, m.r, m.cyc);
    }
  }
  return loop('idle');
}

// ---- computer opponent -----------------------------------------------------------
function makeAI(level) { const f = brain(level), rate = [.02, .05, .11, .18][level]; let was = 0, lazy = 0; return (S, me) => { const k = f(S, me), b = k & IN.B; if (b && !was) lazy = Math.random() < rate ? 0 : IN.Z; was = b; return b ? k | lazy : k; }; }
function brain(level) { // 0 easy .. 3 boss
  const m = { keys: 0, wait: 0, chain: [] }, sk = [.18, .46, .74, .92][level], R = Math.random;
  const BIT = [IN.S1, IN.S2, IN.S3], FAR = { shot: 1, bomb: 1, quake: 1, typing: 1, pyprint: 1, pysnake: 1, curse: 1, dome: 1, callup: 1, preach: 1, flurry: 1, pawn: 1, sac: 1, steed: 1, copy: 1, scan: 1, trap: 1, bricks: 1, hurl: 1, gum: 1, takraw: 1, rod: 1, fix: 1, snare: 1, wire: 1 }, UP = { rise: 1, flip: 1, spin: 1 }, IN_ = { lunge: 1, knee: 1, roll: 1, tornado: 1, tele: 1, takes: 1, knight: 1, castle: 1, steed: 1, saucer: 1, flail: 1, ego: 1, copy: 1, blitz: 1, trap: 1, joke: 1, bricks: 1, hurl: 1, mind: 1, decoy: 1, shh: 1, boom: 1, word: 1, hug: 1, gum: 1, stiff: 1, stick: 1, setup: 1, typing: 1, redo: 1, pyprint: 1, pyloop: 1, pysnake: 1, curse: 1, dome: 1, callup: 1, rap: 1, boombap: 1, preach: 1, lecture: 1, flurry: 1, mirage: 1, takraw: 1, rod: 1, fix: 1, slash: 1, needle: 1, snare: 1, saw: 1, wire: 1, mist: 1 };
  const skill = (k, set, p) => { const o = k.sk.map((q, i) => set[q] && !p['c' + i] && !p.mu ? BIT[i] | (q === 'word' ? [0, IN.D, p.d > 0 ? IN.R : IN.L][R() * 3 | 0] : q === 'needle' && R() < .4 ? IN.D : 0) : 0).filter(Boolean); return o.length ? o[R() * o.length | 0] : 0; };
  const busy = { drink: 1, muse: 1, trade: 1, wall: 1, dare: 1, trap: 1, bricks: 1, mind: 1, rewind: 1, decoy: 1, word: 1, hug: 1, gum: 1, stiff: 1, flow: 1, turn: 1, fix: 1, rod: 1, takraw: 1, snare: 1, mist: 1, wire: 1 };
  const think = (S, me) => {
    if (S.ph !== 'fight') return 0;
    const p = S.p[me], fake = S.sm.find(q => q.k === 'decoy' && q.w !== me && !q.h); if (fake && m.fake !== fake.x) { m.fake = fake.x; m.fooled = R() < [.9, .7, .45, .25][level]; } const real = S.p[1 - me], o = fake && m.fooled && Math.abs(fake.x - p.x) < Math.abs(real.x - p.x) ? { ...real, x: fake.x, y: 0, st: 'idle' } : real, F = o.x > p.x ? IN.R : IN.L, B = F === IN.R ? IN.L : IN.R, gap = Math.abs(o.x - p.x), s = sc(p), K = KIT[p.id];
    if (m.chain.length) { const c = m.chain[0]; if (c.n-- <= 0) m.chain.shift(); return c.k; }
    if (p.st === 'held') return S.f % [13, 9, 7, 6][level] === 0 ? IN.P : 0;
    if (p.st === 'atk' && p.mv !== 'X' && moveOf(p.id, p.mv).stiff && !p.seq && p.t > 9 && o.st === 'atk' && gap < 170 && R() < sk * .16) return B;
    if (o.st === 'atk' && o.mv !== 'X' && moveOf(o.id, o.mv).hug && !o.seq && gap < 210 && p.y <= 0 && FREE[p.st]) { if (!m.hug) { m.hug = 1; if (R() < sk * .5) { m.guard = 0; m.chain = R() < .6 ? [{ k: IN.U | B, n: 4 }, { k: 0, n: 16 }] : [{ k: B | IN.V, n: 2 }, { k: 0, n: 12 }]; return IN.U | B; } } } else m.hug = 0;
    const threat = (o.st === 'atk' && gap < 190 && o.t < 26) || (o.st === 'atk' && o.mv === 'X') || S.pr.some(q => q.w !== me && Math.abs(q.x - p.x) < 140 && (q.vx > 0) === (p.x > q.x));
    if (threat && !m.saw) { m.saw = 1; m.guard = !loose(p) && R() < sk * .85 ? 24 : 0; if (p.dg >= DODGE.cost && R() < sk * (loose(p) ? .7 : .32)) { m.guard = 0; const k = (R() < .55 ? F : B) | IN.V; m.chain = [{ k, n: 2 }, { k: 0, n: 10 }, { k: R() < .7 ? IN.P : IN.H, n: 1 }]; return k; } const u = skill(K, UP, p), z = Math.max(K.sk.indexOf('muse'), K.sk.indexOf('trade'), K.sk.indexOf('dare'), K.sk.indexOf('kalm'), K.sk.indexOf('awaken'), R() < .6 ? K.sk.indexOf('mirage') : -1, K.sk.indexOf(p.c2 || R() < .5 ? 'flow' : 'turn')); if (z >= 0 && !p['c' + z] && gap < 150 && o.st === 'atk' && o.t < 8 && R() < sk * .4) { m.guard = 0; m.chain = [{ k: BIT[z], n: 2 }, { k: 0, n: 20 }]; } if (u && o.y > 50 && gap < 90 && R() < sk * .6) { m.guard = 0; m.chain = [{ k: u, n: 2 }]; } } else if (!threat) m.saw = 0;
    const bl = S.sm.find(q => (q.k === 'ball' || q.k === 'gum') && Math.abs(q.x - p.x) < 128 && (q.vx > 0) === (p.x > q.x) && (q.w === me) === !!q.z); if (!bl) m.ball = 0; else if (!m.ball) { m.ball = 1; if (R() < sk * (bl.w === me ? .8 : .3) && (FREE[p.st])) { m.guard = 0; m.chain = [{ k: 0, n: 3 }, { k: IN.P, n: 1 }, { k: 0, n: 8 }]; return 0; } if (bl.w !== me && R() < sk * .7) m.guard = 22; }
    if (m.guard > 0) { m.guard--; return IN.B | (R() < .1 ? IN.D : 0); }
    if (p.st === 'atk' && p.hit === 1 && R() < sk * .55) { m.chain = [{ k: 0, n: 0 }, { k: [IN.P, IN.K, IN.H, p.m >= 100 ? IN.X : (z => busy[K.sk[z]] || p['c' + z] ? IN.H : BIT[z])(R() * 3 | 0)][R() * 4 | 0], n: 1 }]; return 0; }
    if ((o.st === 'guard' || o.st === 'block') && gap < 74 * s && R() < sk * .1) { m.chain = [{ k: IN.T, n: 1 }]; return 0; }
    if (m.wait-- > 0) return m.keys;
    m.wait = 5 + R() * (22 - sk * 14) | 0; const go = R(); m.keys = 0;
    if (p.m >= 100 && (gap < 190 || K.ult === 'beam' || K.ult === 'volley' || K.ult === 'promo' || K.ult === 'room' || K.ult === 'cold' || ((K.ult === 'shock' || K.ult === 'abduct' || K.ult === 'cage' || K.ult === 'blackout' || K.ult === 'tantrum' || K.ult === 'unmask' || K.ult === 'goo' || K.ult === 'rule' || K.ult === 'exam' || K.ult === 'king' || K.ult === 'opening' || K.ult === 'cypher' || K.ult === 'truth' || K.ult === 'symph' || K.ult === 'noise' || K.ult === 'rig') && gap < 320)) && R() < sk * .5) { m.chain = [{ k: IN.X, n: 1 }]; return 0; }
    const dk = K.sk.indexOf('drink'); if (dk >= 0 && !p['c' + dk] && gap > 200 && p.uk < 2 && p.hp < K.hp * .72 && o.st !== 'atk' && R() < .3 + sk * .5) { m.chain = [{ k: BIT[dk], n: 1 }, { k: 0, n: 46 }]; return 0; }
    const rw = K.sk.indexOf('rewind'); if (rw >= 0 && !p['c' + rw] && p.h3 - p.hp > 70 && o.st !== 'atk' && R() < .25 + sk * .4) { m.chain = [{ k: BIT[rw], n: 1 }, { k: 0, n: 30 }]; return 0; }
    const sn_ = S.sm.find(q => q.k === 'snake' && q.w !== me && Math.abs(q.x - p.x) < 120 && (q.vx > 0) === (p.x > q.x)); if (!sn_) m.snk = 0; else if (!m.snk) { m.snk = 1; if (R() < sk * .75 && FREE[p.st]) { m.guard = 0; if (R() < .6) { m.chain = [{ k: IN.U | F, n: 4 }, { k: 0, n: 12 }]; return IN.U | F; } m.guard = 20; } }
    const dm_ = S.sm.find(q => q.k === 'dome' && q.w !== me && q.t < DOME.fall && Math.abs(q.x - p.x) < (q.m ? 104 : 76)); if (!dm_) m.dom = 0; else if (!m.dom && dm_.t > 7 && FREE[p.st]) { m.dom = 1; if (R() < sk * .8) { const k = p.x >= dm_.x ? IN.R : IN.L; if (R() < .55 && p.dg >= DODGE.cost) { m.chain = [{ k: k | IN.V, n: 2 }, { k, n: 10 }]; return k | IN.V; } if (R() < .6) { m.chain = [{ k, n: 24 }]; return k; } m.guard = 30; } }
    if (K.sage && FREE[p.st]) { const z = q => K.sk.indexOf(q), can = q => !p['c' + z(q)]; if (can('preach') && gap > 130 && gap < 330 && o.y < 30 && o.st !== 'guard' && R() < sk * (p.sat >= 100 ? .14 : .07)) { m.chain = [{ k: BIT[z('preach')], n: 1 }, { k: 0, n: 34 }]; return 0; } if (can('lecture') && gap > 50 && gap < 130 && o.y < 40 && o.st !== 'guard' && R() < sk * (o.st === 'hurt' ? .4 : .05)) { m.chain = [{ k: BIT[z('lecture')], n: 1 }, { k: 0, n: 50 }]; return 0; } }
    if (K.silk && FREE[p.st]) { const z = q => K.sk.indexOf(q), can = q => !p['c' + z(q)]; if (can('hums') && gap > 180 && p.hp < K.hp * .8 && p.hl < SILK.cap && o.st !== 'atk' && !S.pr.some(q => q.w !== me) && R() < .1 + sk * .3) { m.chain = [{ k: BIT[z('hums')], n: 1 }, { k: 0, n: 66 }]; return 0; } if (can('flurry') && gap > 90 && gap < 230 && o.y < 40 && o.st !== 'guard' && R() < sk * (p.nts >= SILK.notes ? .16 : .07)) { m.chain = [{ k: BIT[z('flurry')], n: 1 }, { k: 0, n: 46 }]; return 0; } if (o.slo > 20 && gap < 120 && R() < sk * .2) { m.chain = [{ k: gap > 74 ? F : 0, n: 4 }, { k: IN.H, n: 1 }, { k: 0, n: 8 }]; return 0; } }
    if (K.kain && FREE[p.st]) { const z = q => K.sk.indexOf(q), can = q => !p['c' + z(q)]; if (can('rap') && gap > 84 && gap < 236 && o.y < 60 && (p.smo >= 100 ? R() < sk * (o.st === 'guard' || o.st === 'block' ? .5 : .16) : R() < sk * .05)) { m.chain = [{ k: BIT[z('rap')], n: 1 }, { k: 0, n: 20 }]; return 0; } if (can('boombap') && gap < 96 && o.y < 10 && o.st !== 'guard' && R() < sk * .1) { m.chain = [{ k: BIT[z('boombap')], n: 1 }, { k: 0, n: 20 }]; return 0; } }
    if (K.hm && FREE[p.st]) { const z = q => K.sk.indexOf(q), can = q => !p['c' + z(q)]; if (o.hv > 8 && R() < sk) { m.chain = [{ k: gap > 78 ? F : 0, n: gap > 130 ? 8 : gap > 78 ? 3 : 0 }, { k: IN.H, n: 1 }, { k: 0, n: 10 }]; return 0; } if (can('dome') && (o.st === 'hurt' || o.st === 'block' || o.st === 'guard') && gap < 330 && R() < sk * .2) { m.chain = [{ k: BIT[z('dome')], n: 1 }, { k: 0, n: 16 }]; return 0; } }
    if (K.py && FREE[p.st]) { const z = q => K.sk.indexOf(q), can = q => !p['c' + z(q)]; if (o.sn > 8 && R() < sk) { m.chain = [{ k: gap > 78 ? F : 0, n: gap > 130 ? 7 : gap > 78 ? 3 : 0 }, { k: IN.H, n: 1 }, { k: 0, n: 10 }]; return 0; } if (can('pyloop') && gap < 160 && o.y <= 0 && o.st !== 'guard' && o.st !== 'block' && R() < sk * .13) { m.chain = [{ k: BIT[z('pyloop')], n: 1 }, { k: 0, n: 20 }]; return 0; } }
    if (K.typ && FREE[p.st]) { const z = q => K.sk.indexOf(q), can = q => !p['c' + z(q)]; if (o.up > 6 && R() < sk) { m.chain = [{ k: 0, n: 0 }, { k: can('typing') ? BIT[z('typing')] : gap < 90 ? IN.H : F, n: 1 }, { k: 0, n: 10 }]; return 0; } if (can('redo') && gap < 190 && S.pr.some(q => q.w !== me && Math.abs(q.x - p.x) < 170) && R() < sk * .5) { m.chain = [{ k: BIT[z('redo')], n: 1 }, { k: 0, n: 20 }]; return 0; } if (can('setup') && gap < 150 && o.y <= 0 && o.st !== 'guard' && o.st !== 'block' && R() < sk * .14) { m.chain = [{ k: BIT[z('setup')], n: 1 }, { k: 0, n: 18 }]; return 0; } }
    if (K.guru && o.st === 'hurt' && o.stun - o.t > 14 && gap < 112 && FREE[p.st] && R() < sk) { m.chain = [{ k: 0, n: 0 }, { k: R() < .6 ? IN.H : IN.P, n: 1 }, { k: 0, n: 8 }]; return 0; }
    if (o.st === 'puppet' && gap < 110 && R() < sk) { m.chain = [{ k: 0, n: 0 }, { k: IN.H, n: 1 }, { k: 0, n: 14 }]; return 0; }
    const sk_ = K.sk.indexOf('shh'); if (sk_ >= 0 && !p['c' + sk_] && !p.mu && ((S.pr.some(q => q.w !== me && Math.abs(q.x - p.x) < 190) && R() < sk * .6) || (p.vo >= LOUD.top && gap < 270 && R() < sk * .35) || (gap < 120 && R() < sk * .1))) { m.chain = [{ k: BIT[sk_], n: 1 }, { k: 0, n: 30 }]; return 0; }
    if (o.st === 'hello' && gap < 130 && R() < sk) { m.chain = [{ k: gap > 74 ? F : 0, n: 4 }, { k: IN.H, n: 1 }, { k: 0, n: 14 }]; return 0; }
    if (o.dz && (o.st === 'gut' || o.st === 'hurt') && K.sk.indexOf('wire') >= 0 && gap < 130 && R() < sk) { const sw = K.sk.indexOf('saw'); m.chain = [{ k: 0, n: 0 }, { k: sw >= 0 && !p['c' + sw] ? BIT[sw] : IN.P, n: 1 }, { k: 0, n: 10 }]; return 0; }
    const fg = S.sm.find(q => q.k === 'mist' && !q.h && q.t > 10), mine = fg && fg.w === me; if (mine && Math.abs(fg.x - p.x) < 80 && gap > 70 && gap < 260 && R() < .35 + sk * .3) { m.keys = 0; m.wait = 14; return 0; } // waits inside his own cloud
    if (fg && !mine && Math.abs(fg.x - o.x) < MIST.r && gap < 170 && R() < sk * .75) { if (gap < 74 * s) { m.chain = [{ k: IN.T, n: 1 }, { k: 0, n: 8 }]; return 0; } m.keys = R() < .5 ? B : 0; m.wait = 10; const f = skill(K, { shot: 1, pawn: 1, scan: 1, sac: 1, bomb: 1, hurl: 1 }, p); if (f) m.chain = [{ k: f, n: 1 }, { k: 0, n: 16 }]; return m.keys; }
    if (o.st === 'netted' && R() < sk) { if (gap > 84) { m.keys = F; m.wait = 3; return F; } m.chain = [{ k: 0, n: 0 }, { k: R() < .5 ? IN.P : IN.H, n: 1 }, { k: 0, n: 6 }]; return 0; }
    const fm = S.sm.find(q => q.k === 'film' && q.w !== me && !q.h && (q.x - p.x) * p.d > 0 && Math.abs(q.x - p.x) < 120); if (fm && m.film !== fm.x) { m.film = fm.x; if (R() < sk * .55) { m.chain = [{ k: F | IN.V, n: 2 }, { k: 0, n: 14 }]; return 0; } }
    const wk = K.sk.indexOf('wall'); if (wk >= 0 && !p['c' + wk] && gap > 190 && !S.sm.some(q => q.w === me && q.k === 'wall') && R() < (S.pr.some(q => q.w !== me) ? .5 : .06) * sk) { m.chain = [{ k: BIT[wk], n: 1 }, { k: 0, n: 30 }]; return 0; }
    if (gap > 250) { const f = skill(K, FAR, p); if (f && go < .34) m.chain = [{ k: f, n: 1 }, { k: 0, n: 16 }]; else if (go < .44) m.chain = [{ k: F, n: 1 }, { k: 0, n: 1 }, { k: F, n: 4 }]; else if (go < .52) m.chain = [{ k: IN.U | F, n: 4 }, { k: F, n: 22 }, { k: IN.K, n: 2 }]; else m.keys = go < .92 ? F : 0; }
    else if (gap > 104 * s) { const f = skill(K, IN_, p); if (f && go < .1 + sk * .14) m.chain = [{ k: f, n: 1 }]; else if (go < .32) m.chain = [{ k: IN.U | F, n: 4 }, { k: F, n: 15 }, { k: R() < .5 ? IN.K : IN.P, n: 2 }]; else if (go < .42) m.keys = B; else m.keys = F; }
    else { const a = [IN.P, IN.P, IN.K, IN.H, IN.D | IN.K, IN.D | IN.P, IN.D | IN.H, IN.D | F | IN.H, IN.T]; if (go < .5 + sk * .4) { const k = a[R() * a.length | 0]; m.chain = [{ k: k & 15, n: 0 }, { k, n: 1 }, { k: k & 15, n: 3 }]; } else m.keys = go < .92 ? B : 0; }
    return m.keys;
  };
  // somebody who has just been told the rule mostly keeps it
  return (S, me) => { let k = think(S, me); const p = S.p[me]; { const c = S.p.find(q => truthing(q) && (q.seq === 1 || q.seq === 3)); if (c) { const H = truOf(c).bangs, i = H.findIndex(h => h > c.t); if (i < 0 || H[i] - c.t !== 5) { m.bt = -1; return 0; } if (m.bt !== i) { m.bt = i; m.by = R() < sk * .55; } return m.by ? c === p ? IN.P : IN.B : 0; } } { const c = S.p.find(q => symphing(q) && (q.seq === 1 || q.seq === 3)); if (c) { const H = symOf(c).at, i = H.findIndex(h => h > c.t); if (i < 0 || H[i] - c.t !== 6) { m.bt = -1; return 0; } if (m.bt !== i) { m.bt = i; m.by = R() < sk * .55; } return m.by ? 1 << symDir(c, i) : 0; } } { const c = S.p.find(q => cyphering(q) && (q.seq === 1 || q.seq === 3)); if (c) { const C = cypOf(c), i = C.hits.findIndex((h, j) => j < C.beats && h > c.t); if (i < 0 || C.hits[i] - c.t !== 5) { m.bt = -1; return 0; } if (m.bt !== i) { m.bt = i; m.by = R() < sk * .6; } return m.by ? (c === p ? IN.P : IN.B) : 0; } } if (!p || !p.cu) { m.heed = 0; return k; } if (!m.heed) m.heed = R() < sk * .8 ? 1 : 2; if (m.heed === 1) { if (p.cu === 1) k &= ~(p.d > 0 ? IN.L : IN.R); else if (p.cu === 2) k &= ~(IN.S1 | IN.S2 | IN.S3); else k &= ~IN.U; } return k; };
}
