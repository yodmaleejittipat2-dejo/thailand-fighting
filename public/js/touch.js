// On-screen buttons for phones and tablets. They press the same keys a keyboard would.
(() => {
  const isTouch = matchMedia('(hover: none) and (pointer: coarse)').matches || /[?&]touch=1/.test(location.search); if (!isTouch) return;
  document.body.classList.add('touch');
  const spare = { Mouse0: 'KeyF', Mouse2: 'KeyR' }, code = i => { const c = GAME.cfg.k1[i]; return spare[c] || c; };
  const fire = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c, key: '', bubbles: true, cancelable: true }));
  const root = document.createElement('div'); root.id = 'pad'; root.setAttribute('aria-hidden', 'true'); document.body.append(root);
  const held = new Map(); // which fingers hold which action
  const press = (who, i) => { const was = held.get(who); if (was === i) return; if (was !== undefined) lift(who); held.set(who, i); if ([...held].filter(h => h[1] === i).length === 1) fire('keydown', code(i)); };
  const lift = who => { const i = held.get(who); if (i === undefined) return; held.delete(who); if (![...held.values()].includes(i)) fire('keyup', code(i)); };
  // left thumb: slide anywhere on the circle, diagonals included
  const dial = document.createElement('div'); dial.className = 'dial'; dial.innerHTML = '<i></i>'; const nub = dial.firstChild; root.append(dial);
  const steer = e => { const r = dial.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, d = Math.hypot(x, y), k = d > 1 ? 1 / d : 1; nub.style.transform = `translate(${x * k * 55}%,${y * k * 55}%)`; const a = d > .28; a && x < -.3 * Math.max(1, d) ? press('l', 0) : lift('l'); a && x > .3 * Math.max(1, d) ? press('r', 1) : lift('r'); a && y < -.5 * Math.max(1, d) ? press('u', 2) : lift('u'); a && y > .42 * Math.max(1, d) ? press('d', 3) : lift('d'); };
  let finger = null; const letGo = e => { if (e.pointerId !== finger) return; finger = null; nub.style.transform = ''; 'lrud'.split('').forEach(lift); };
  dial.addEventListener('pointerdown', e => { if (finger !== null) return; finger = e.pointerId; dial.setPointerCapture(finger); steer(e); }); dial.addEventListener('pointermove', e => { if (e.pointerId === finger) steer(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) dial.addEventListener(n, letGo);
  const keys = document.createElement('div'); keys.className = 'keys'; root.append(keys);
  const B = (label, i, cls, to = keys) => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.className = cls; b.textContent = label; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('in'); if (i === 'esc') { fire('keydown', 'Escape'); fire('keyup', 'Escape'); } else press(b, i); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('in'); if (i !== 'esc') lift(b); }); to.append(b); };
  B('1', 7, 'k1'); B('2', 8, 'k2'); B('3', 9, 'k3'); B('ไม้ตาย', 11, 'ult'); B('ทุ่ม', 10, 'thr'); B('หนัก', 6, 'hv'); B('เตะ', 5, 'kick'); B('กัน', 12, 'blk'); B('หลบ', 13, 'dash'); B('ตี', 4, 'hit'); B('พัก', 'esc', 'pause', root);
  const show = () => { const on = GAME.scr === 'fight' && !(GAME.M && GAME.M.rp); if (root.classList.contains('on') !== on) { root.classList.toggle('on', on); if (!on) { finger = null; for (const k of [...held.keys()]) lift(k); nub.style.transform = ''; } } };
  setInterval(show, 120); addEventListener('blur', () => { for (const k of [...held.keys()]) held.delete(k); }); document.addEventListener('gesturestart', e => e.preventDefault());
})();
