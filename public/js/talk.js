// What two fighters say to each other before the first round. a speaks first, then b, then a again if there is a third line.
// a and b are fighter ids. b can also be 'friend' (anyone in the Friend category), 'boss' (last stage of the ladder) or 'same' (both picked the same fighter).
// An empty pair says nothing. The words are the owner's own.
const TALK = [
  { a: 'nutri', b: 'ak', l: ['เราเก่งอ่ะ เอ็งเอาชนะเราไม่ได้หรอก', 'เออ กูรู้แล้ว บักเทวดา', ''] }, { a: 'nutri', b: 'phupha', l: ['เอาจริงนะ เอ็งก็ไม่ได้เก่งอะไรหรอก', 'ไอ้ Nutri เนี่ยนะ', ''] }, { a: 'mickey', b: 'ak', l: ['โทรศัพท์อะตอมมันเล็กเกินไป กูเลยหาไม่เจอ', 'ห๊ะ Mickey มึงไหวมั้ยเนี่ย', ''] }, { a: 'garfild', b: 'mickey', l: ['ปัญญาประดิษฐ์', 'กูให้มึงพูดใหม่', ''] }, { a: 'garfild', b: 'phupha', l: ['ไอ้ Phupha เอ้ย คิดหรอว่าจะเอาชนะเค้าได้', 'ฮ่าๆ', ''] },
  { a: 'mickey', b: 'nava', l: ['กูไม่ไหวแล้ว อยากปาของ', 'มึงจะปาอะไร กูซ่อมจนเหนื่อยแล้ว', ''] }, { a: 'nava', b: 'ak', l: ['เอ๊อะๆ เจ็บๆ มึงดูดิ แผลโคตรใหญ่อ่ะ', 'โอ้ยๆ ไอ้ Nava มันจะตายแล้ว เรียกรถโรงบาลมาหน่อย', ''] }, { a: 'poom', b: 'phupha', l: ['...', 'มันเป็นคนยังไงของมันวะ', ''] }, { a: 'poom', b: 'nutri', l: ['...', 'เอ็งจะเคี้ยวไปจนถึงเมื่อไหร่วะ', 'ไม่รู้สิ...'] }, { a: 'garfild', b: 'nava', l: ['Nava คิดแบบนี้หรอเนี่ย...', 'คิดยังไง', ''] },
  { a: 'posurachai', b: 'krudon', l: ['Don ใช้ AI ทำเว็บโรงเรียนใหม่หน่อยนะ', 'อ่าา ผมกับคนอื่นๆยุ่งอยู่นะครับ', ''] }, { a: 'posurachai', b: 'krutop', l: ['Top ฝากทำงานงบประมาณให้ด้วยนะ', 'ครับๆ', ''] }, { a: 'posurachai', b: 'krua', l: ['โดมเราขาดเงินอีกกี่บาท A', 'budget = 5000000\nmoney = 12500\nprint(f"ขาดอีก {budget - money:,} บาทครับ (ชาติหน้าได้สร้าง)")\n>>> ขาดอีก 4,987,500 บาทครับ (ชาติหน้าได้สร้าง)', ''] }, { a: 'krudon', b: 'krutop', l: ['สวัสดีคับ Kru.Top เด็กน้อยคือสิเว้ายากเด้อ', 'เอ่อๆ แม่นๆ เสียงดังหลาย', ''] }, { a: 'krua', b: 'krudon', l: ['Don เป็นจังได๋ละ ห้องเรียนพิเศษ', 'มีแต่ผู้ดื้อๆ คือเก่า', ''] }, { a: 'krutop', b: 'krua', l: ['พิมพ์เราดีกว่า', 'ต้องเขียนโค้ดคับ', ''] },
  { a: 'kain9', b: 'silken', l: ['แร็พเปอร์ลิเก', 'ยอดวิวเยอะกว่า', ''] }, { a: 'haruki', b: 'therook', l: ['คุณจะสู้ผมได้ยังไง สละได้แค่เรือ', 'เดี๋ยวก็รู้ The Rook!!!', ''] }, { a: 'therook', b: 'alion', l: ['ว่าไง 400Elo', '√(882x - 41y) ± 3.14159 % {Z_0 = 104 / (π * Δt)} -> ERROR_99', ''] }, { a: 'alion', b: 'haruki', l: ['มาเล่นตาสุดท้ายมั้ย', 'มาสิ', ''] },
  { a: 'krudon', b: 'friend', l: ['อ่าๆ มานี่ๆ เธอนั่นแหละ', 'คะ.. ครับครู', ''] }, { a: 'krutop', b: 'friend', l: ['อ่าา Setup ทุกคน', 'เข้าเว็บยังไม่ได้เลย', ''] }, { a: 'krua', b: 'friend', l: ['เธอส่งงานครูยัง', 'ลิงก์ส่งงานเข้าไม่ได้ครับ', ''] }, { a: 'posurachai', b: 'friend', l: ['วันนี้.. อากาศดีนะครับ เด็กนักเรียนเราเก่งมาก', 'ผอ.ครับ ตอนไหนโดมจะสร้างเสร็จครับ', 'ใครถามเรื่องโดม ผอ.ขอแช่ง'] },
  { a: 'posurachai', b: 'boss', l: ['เก่งมาก เดี๋ยวต่อจากนี้มารับเงินกับ ผอ.', 'สวัสดีครับผอ.', ''] }, { a: '', b: 'same', l: ['อะไรเนี่ย', 'ทำไมนายเป็นฉัน', 'ฉันต้องถามสิ'] },
];
// → [[who, words], …] with who 0 or 1, or null
function talkOf(m) {
  const [x, y] = [m.a, m.b], fr = id => FIGHTERS[id] && FIGHTERS[id].cat === 'Friend', full = q => q.l[0] && q.l[1]; let t = null, w = 0;
  const find = f => { if (!t) for (const q of TALK) if (full(q)) { const r = f(q); if (r >= 0) { t = q; w = r; break; } } };
  if (m.boss) find(q => q.b === 'boss' && q.a === y ? 1 : -1); if (x === y) find(q => q.b === 'same' ? 0 : -1);
  find(q => q.a === x && q.b === y ? 0 : q.a === y && q.b === x ? 1 : -1); find(q => q.b !== 'friend' ? -1 : q.a === x && fr(y) ? 0 : q.a === y && fr(x) ? 1 : -1);
  return t ? t.l.filter(Boolean).slice(0, 3).map((s, i) => [i & 1 ? 1 - w : w, s]) : null;
}
