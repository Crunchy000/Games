/* Background music for the castle games: the tracks play one after another, quietly, under the sound effects.
   The tracks are already mastered quiet, because iPhones ignore a page's volume setting.
   The note button is the music's own switch and the sound button is only for the effects, so either can be on without
   the other. The note is coloured in while music is really playing. */
window.BBMusic = (() => {
  const TRACKS = ['../music/banners-on-the-ridge.m4a', '../music/iron-banners-resolve.m4a', '../music/iron-crowns-on-the-field.m4a'];
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let on = get('bearbean-music', BB.muted ? 'off' : 'on') !== 'off', n = (+get('bearbean-track', -1) + 1) % TRACKS.length || 0;   // each visit starts with the next track
  const au = new Audio(); let url = null, ready = false, loading = false, touched = false, retry = 0, btn = null;
  const want = () => on && !document.hidden && !BB.asking;
  // the whole track is fetched first, so the offline copy keeps it and it plays without a connection afterwards
  async function load() {
    if (ready || loading || !on || Date.now() < retry) return; loading = true;
    try { const r = await fetch(TRACKS[n]); if (!r.ok) throw 0; const b = await r.blob(); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); au.src = url; ready = true; put('bearbean-track', n); }
    catch (e) { retry = Date.now() + 30000; }   // no connection and not saved yet: try again in a while
    loading = false; sync();
  }
  function sync() {
    if (!want()) { if (!au.paused) au.pause(); return; }
    if (!ready) { load(); return; }
    if (touched && au.paused) au.play().catch(() => {});
  }
  au.addEventListener('ended', () => { if (!ready) return; n = (n + 1) % TRACKS.length; ready = false; load(); });
  // browsers only let sound start from a tap or a key.
  // browsers (iPhones above all) only allow it for a player that was started by a tap, so if the track
  // hasn't arrived yet the tap starts a moment of silence, and the track then takes over the same player
  const SILENCE = 'data:audio/wav;base64,UklGRkQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
  const wake = () => { if (!want()) return; if (ready) { if (au.paused) au.play().then(() => { touched = true; }).catch(() => {}); } else if (!touched) { au.src = SILENCE; au.play().then(() => { touched = true; }).catch(() => {}); } };
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(t => addEventListener(t, wake, true));
  document.addEventListener('visibilitychange', sync); addEventListener('pagehide', () => au.pause());
  setInterval(sync, 400);   // follows the "Leave this game?" question
  const lit = () => { if (btn) btn.style.color = !au.paused && ready ? 'var(--accent, #c4552e)' : ''; };
  ['playing', 'pause', 'ended', 'emptied'].forEach(t => au.addEventListener(t, lit));
  const paint = () => { if (!btn) return; btn.setAttribute('aria-label', on ? 'Music on' : 'Music off'); btn.setAttribute('aria-pressed', on);
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>' + (on ? '' : '<path d="M3 3l18 18"/>') + '</svg>'; };
  const start = () => { btn = document.getElementById('bMusic'); if (btn) { paint(); btn.onclick = () => { on = !on; retry = 0; put('bearbean-music', on ? 'on' : 'off'); paint(); sync(); if (on) wake(); }; } sync(); };
  document.readyState === 'complete' ? start() : addEventListener('load', start);
  return { get on() { return on; }, get playing() { return !au.paused; }, get track() { return TRACKS[n]; }, audio: au };
})();
