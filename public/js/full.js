// Full screen on the website: the first click fills the monitor, and it stays off once the player leaves it.
(() => {
  const root = document.documentElement; if (!root.requestFullscreen) return;
  let want = true; try { want = localStorage.getItem('thfight_full') !== '0'; } catch (e) { }
  const keep = v => { want = v; try { localStorage.setItem('thfight_full', v ? '1' : '0'); } catch (e) { } };
  const wide = () => document.fullscreenElement || innerHeight >= screen.height - 2;
  const go = () => { const p = root.requestFullscreen({ navigationUI: 'hide' }); if (p) p.catch(() => { }); };
  document.addEventListener('click', e => { if (want && !wide() && e.target.id !== 'full') go(); });
  const b = document.createElement('button'); b.id = 'full'; b.type = 'button'; b.textContent = 'เต็มจอ'; b.tabIndex = -1; b.onclick = () => { keep(true); go(); document.getElementById('view').focus(); }; document.body.append(b);
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement; keep(on);
    if (on) { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => { }); if (document.body.classList.contains('touch') && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); } // Esc stays the game's menu key; holding it leaves full screen
  });
  setInterval(() => { const s = window.GAME && GAME.scr === 'home' && !wide(); if (b.classList.contains('on') !== s) b.classList.toggle('on', s); }, 200);
})();
