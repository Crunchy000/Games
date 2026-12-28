/* Background music: the tracks named in this script's data-tracks play one after another, quietly, under the sound effects.
   The tracks are already mastered quiet, because iPhones ignore a page's volume setting.
   The note button is the music's own switch and the sound button is only for the effects, so either can be on without
   the other. The note is coloured in while music is really playing. */
window.BBMusic = (() => {
  const TRACKS = document.currentScript.dataset.tracks.split(' '), TOP = 54, BOX = (document.currentScript.dataset.box || '').split(' ').map(Number), SPOT = TRACKS.length > 1 ? 'bearbean-track' : '';
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let on = get('bearbean-music', BB.muted ? 'off' : 'on') !== 'off', n = SPOT ? (+get(SPOT, -1) + 1) % TRACKS.length || 0 : 0;   // each visit starts with the next track
  const au = new Audio(); let ready = false, loading = false, touched = false, retry = 0, btn = null;
  const want = () => on && !document.hidden && !BB.asking;
  // the whole track is fetched first, so the offline copy keeps it. The player is then given its ordinary address: the
  // site's security header (Cloudflare) refuses media from blob: and data: addresses
  const use = () => { au.src = TRACKS[n]; ready = true; if (SPOT) put(SPOT, n); };
  async function load() {
    if (ready || loading || !on || Date.now() < retry) return; loading = true; const k = n;
    try { const r = await fetch(TRACKS[k]); if (!r.ok) throw 0; await r.arrayBuffer(); if (!ready && k === n) use(); }
    catch (e) { retry = Date.now() + 30000; }   // no connection and not saved yet: try again in a while
    loading = false; sync();
  }
  function sync() {
    if (!want()) { if (!au.paused) au.pause(); return; }
    if (!ready) { load(); return; }
    if (touched && au.paused) au.play().catch(() => {});
  }
  au.addEventListener('ended', () => { if (!ready) return; n = (n + 1) % TRACKS.length; ready = false; load(); });
  au.addEventListener('error', () => { ready = false; retry = Date.now() + 5000; });
  // browsers only let sound start from a tap or a key.
  // a tap before the track has all arrived starts it straight away, playing as it downloads (iPhones only allow a player
  // that was started by a tap)
  const wake = () => { if (!want()) return; touched = true; if (!ready) use(); if (au.paused) au.play().catch(() => {}); };
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(t => addEventListener(t, wake, true));
  document.addEventListener('visibilitychange', sync); addEventListener('pagehide', () => au.pause());
  setInterval(sync, 400);   // follows the "Leave this game?" question
  const lit = () => { if (btn && !btn.dataset.words) btn.style.color = !au.paused && ready ? 'var(--accent, #c4552e)' : ''; };
  ['playing', 'pause', 'ended', 'emptied'].forEach(t => au.addEventListener(t, lit));
  const paint = () => { if (!btn) return; btn.setAttribute('aria-label', on ? 'Music on' : 'Music off'); btn.setAttribute('aria-pressed', on);
    if (btn.dataset.words) { btn.textContent = 'Music: ' + (on ? 'on' : 'off'); return; }   // a button in a menu, in words
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>' + (on ? '' : '<path d="M3 3l18 18"/>') + '</svg>'; };
  // a game drawn on a canvas has no buttons of its own: give it a small floating one, under the sound button's corner
  const float = () => { const b = document.createElement('button'); b.id = 'bMusic'; b.type = 'button';
    b.style.cssText = 'position:fixed;top:calc(' + TOP + 'px + env(safe-area-inset-top));z-index:5;width:38px;height:38px;padding:8px;border:0;border-radius:12px;background:rgba(251,247,240,.88);color:#3a2a20;box-shadow:0 2px 5px rgba(0,0,0,.18);cursor:pointer;touch-action:manipulation';
    ['pointerdown', 'touchstart', 'mousedown'].forEach(t => b.addEventListener(t, e => e.stopPropagation()));   // not a move in the game
    b.addEventListener('click', () => b.blur()); document.body.appendChild(b);
    // keep it at the game's own right edge on wide screens. A game that scales its whole canvas gives data-box="x y size
    // width", in its own units, and the button then moves and grows with the buttons drawn beside it
    const c = document.querySelector('canvas'), place = () => { const r = c ? c.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth };
      if (BOX.length === 4 && c) { const k = r.width / BOX[3], z = BOX[2] * k; Object.assign(b.style, { left: r.left + BOX[0] * k + 'px', top: r.top + BOX[1] * k + 'px', width: z + 'px', height: z + 'px', padding: z * .2 + 'px' }); }
      else b.style.left = Math.round(r.right - 46) + 'px'; }; place(); addEventListener('resize', () => setTimeout(place, 60)); return b; };
  const start = () => { btn = document.getElementById('bMusic') || float(); if (btn) { paint(); btn.onclick = () => { on = !on; retry = 0; put('bearbean-music', on ? 'on' : 'off'); paint(); sync(); if (on) wake(); }; } sync(); };
  document.readyState === 'complete' ? start() : addEventListener('load', start);
  return { get on() { return on; }, get playing() { return !au.paused; }, get track() { return TRACKS[n]; }, audio: au };
})();
