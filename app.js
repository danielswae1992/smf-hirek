/* SMF Hírek – Smart Money Flow telefonos app (PWA)
   Breaking és magas hatású hírek, gazdasági naptár, briefing és értesítések.
   Ugyanazokat az adatokat mutatja, mint a gépes program Piaci hírek és Gazdasági naptár oldala. */
(function () {
  'use strict';
  const CFG = window.SMF_CFG || {};
  const VERSION = CFG.version || '1.0.0';
  const app = document.getElementById('app');
  const UA = navigator.userAgent;
  const IOS = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const ANDROID = /Android/i.test(UA);
  const STANDALONE = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (ANDROID) document.body.classList.add('android');

  /* ---------- segédek ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k, d) { try { const v = localStorage.getItem('smf_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('smf_' + k, JSON.stringify(v)); } catch (e) { } }
  };
  const TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Budapest'; } catch (e) { return 'Europe/Budapest'; } })();
  const dk = ts => new Date(ts).toLocaleDateString('en-CA');
  const nyk = ts => new Date(ts).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  const evDay = e => e.all_day ? nyk(e.t) : dk(e.t); // a ForexFactory az egész napos eseményt New York-i éjfélre teszi
  const hm = ts => new Date(ts).toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' });
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const wday = ts => new Date(ts).toLocaleDateString('hu-HU', { weekday: 'long' });
  const mon = (ts, f) => new Date(ts).toLocaleDateString('hu-HU', { month: f });
  const dayLong = ts => `${wday(ts)}, ${mon(ts, 'long')} ${new Date(ts).getDate()}.`;
  const dayHead = ts => `${cap(wday(ts))}, ${mon(ts, 'short').replace(/\.?$/, '.')} ${new Date(ts).getDate()}.`;
  const left = ms => { const m = Math.max(0, Math.round(ms / 60000)); const h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)} nap ${h % 24} óra` : h ? `${h} óra ${m % 60} perc` : `${m} perc`; };
  const leftS = ms => { const m = Math.max(0, Math.round(ms / 60000)); const h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)} n` : h ? `${h} ó ${m % 60} p` : `${m} p`; };
  const pct = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2).replace('.', ',') + '%';
  const pct1 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(Math.abs(v) < .1 ? 2 : 1).replace('.', ',') + '%';
  const nb = s => esc(s).replace(/(\d%?)-(?=[a-záéíóöőúüű])/gi, '$1\u2011'); // a „0,4%-kal” ne törjön el a sor végén
  const fv = s => String(s || '').replace(/(\d)\.(\d)/g, '$1,$2');
  const mondayOf = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const startOf = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const tzLabel = () => { let off = ''; try { off = new Intl.DateTimeFormat('en-US', { timeZone: TZ, timeZoneName: 'shortOffset' }).formatToParts(new Date()).find(x => x.type === 'timeZoneName').value.replace('GMT', 'UTC'); } catch (e) { } const city = (TZ.split('/').pop() || TZ).replace(/_/g, ' '); return `${city}${off ? ` (${off === 'UTC' ? 'UTC' : off})` : ''}`; };

  /* ---------- ikonok ---------- */
  const SV = (p, s = 22, w = 2, extra = '') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${p}</svg>`;
  const G = {
    news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M8 9h5M8 13h5"/>',
    cal: '<rect x="3" y="5" width="13" height="13" rx="2"/><path d="M3 9.5h13M7 3v4M12 3v4"/><circle cx="17.5" cy="17.5" r="4.5"/><path d="M17.5 15.5v2l1.4 1"/>',
    calT: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    share: '<path d="M12 3v13"/><path d="M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
    wifi: '<path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 12.9a10 10 0 0 1 5.2-2.8"/><path d="M19 12.9a10 10 0 0 0-2.1-1.6"/><path d="M12 20h.01"/>',
    spin: '<path d="M21 12a9 9 0 1 1-6.2-8.6"/>',
    check: '<path d="M9 15.5l2 2 4-4"/><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    plus: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
    shareIos: '<path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>'
  };
  const TYPES = [
    { k: 'breaking', t: 'Breaking hírek', s: 'azonnal, amikor megjelennek', s2: 'azonnal', c: '#e5484d', g: 'news' },
    { k: 'high', t: 'Magas hatású hírek', s: 'azonnal, amikor megjelennek', s2: 'azonnal', c: '#d9a52e', g: 'news' },
    { k: 'event', t: 'Gazdasági esemény előtt', s: '15 perccel előtte, magas hatásnál', s2: '15 perccel előtte · magas hatás', c: '#0ea5e9', g: 'cal' },
    { k: 'holiday', t: 'Bank Holiday', s: 'az adott nap reggelén, 07:00', s2: 'az adott nap reggelén, 07:00', c: '#8b6cf0', g: 'cal' },
    { k: 'brief', t: 'Briefing', s: '07:30 · 14:00 · 22:30', s2: '07:30 · 14:00 · 22:30', c: '#0ea5b7', g: 'news' }
  ];
  const tyIcon = t => `<span class="oi" style="background:${t.c};color:#fff">${SV(G[t.g], 17, 2.4)}</span>`;

  /* ---------- a gépes program elnevezései ---------- */
  const SYM = { NQ: 'NAS100', ES: 'US500', YM: 'US30', DAX: 'GER40', XAUUSD: 'XAU/USD', XAGUSD: 'XAG/USD', IXIC: 'NASCOMP' };
  const sym = id => SYM[id] || (/^[A-Z]{6}$/.test(id) ? id.slice(0, 3) + '/' + id.slice(3) : id);
  const STR = { 1: 'gyenge', 2: 'közepes', 3: 'erős' };
  const BK = { am: { tm: '07:30', t: 'Reggeli briefing', k: 'REGGELI BRIEFING', rx: 'az előző zárás óta' }, md: { tm: '14:00', t: 'Napközbeni helyzetkép', k: 'NAPKÖZBENI HELYZETKÉP', rx: 'a reggeli briefing óta' }, pm: { tm: '22:30', t: 'Esti zárás', k: 'ESTI ZÁRÁS', rx: 'a mai nap során' } };
  // gazdasági események magyar neve (a gépes program listája)
  const EV = [
    [/bank holiday|holiday|thanksgiving|christmas|new year|good friday|easter monday|independence day|labou?r day|memorial day|golden week/i, 'zárt bankok · alacsony likviditás'],
    [/core pce|pce price/i, 'PCE-árindex'], [/cpi|inflation/i, 'Fogyasztói árindex (CPI)'], [/ppi/i, 'Termelői árindex (PPI)'],
    [/non-farm|nfp/i, 'Munkaerőpiaci jelentés (NFP)'], [/employment change|claimant count/i, 'Foglalkoztatási adat'], [/unemployment rate/i, 'Munkanélküliségi ráta'],
    [/unemployment claims|jobless/i, 'Heti munkanélküli-segélykérelmek'], [/minutes/i, 'Kamatdöntési jegyzőkönyv'],
    [/powell|lagarde|bailey|ueda|bullock|macklem|schlegel|hawkesby|breman|fed chair|fomc member|governor|speaks/i, 'Jegybanki felszólalás'],
    [/fomc|federal funds/i, 'Fed-kamatdöntés (FOMC)'], [/refinancing rate|bank rate|policy rate|cash rate|overnight rate|monetary policy|rate statement|rate decision|interest rate/i, 'Kamatdöntés'],
    [/gdp/i, 'GDP'], [/retail sales/i, 'Kiskereskedelmi forgalom'], [/ism|pmi/i, 'Beszerzésimenedzser-index (PMI/ISM)'], [/zew|ifo/i, 'Német gazdasági hangulatindex'],
    [/jolts|job openings/i, 'Betöltetlen állások (JOLTS)'], [/consumer sentiment|consumer confidence|uom/i, 'Fogyasztói hangulat'], [/durable goods/i, 'Tartós cikkek rendelései'],
    [/trade balance|current account/i, 'Külkereskedelmi mérleg'], [/building permits|housing|home sales/i, 'Lakáspiaci adat'], [/auction|bond/i, 'Állampapír-aukció'], [/crude oil|oil inventories/i, 'Olajkészletek']
  ];
  const huName = title => { for (const [re, n] of EV) if (re.test(title)) return n.replace(/\s*\(([^)]+)\)$/, (m, a) => title.toLowerCase().includes(a.toLowerCase()) ? '' : m); return ''; };
  const evName = (e, cls = '') => { const h = huName(e.title); return `${esc(e.country)} · ${esc(e.title)}${h && e.impact !== 'Holiday' ? ` <em${cls}>(${esc(h)})</em>` : ''}`; };
  const num = s => { const m = String(s || '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : NaN; };
  const vsTag = e => { const a = num(e.actual), f = num(e.forecast); if (!e.actual || !isFinite(a) || !isFinite(f)) return ''; return `<span class="tag">${a > f ? 'vártnál magasabb' : a < f ? 'vártnál alacsonyabb' : 'a várt szerint'}</span>`; };

  /* ---------- állapot ---------- */
  const C = { client: null, session: null, profile: null, chan: null, live: false };
  const D = Object.assign({ news: [], brief: {}, mood: null, events: [], at: 0 }, store.get('cache', {}));
  let OFFLINE = false, LOADING = null, ROUTE = '', TAB = { hirek: 'ma', naptar: 'ma' }, BSEL = null;
  const PREF_DEF = { breaking: true, high: true, event: true, holiday: true, brief: false, quiet: true, qFrom: '23:00', qTo: '07:00', collapse: true, tz: TZ };
  const prefs = () => Object.assign({}, PREF_DEF, store.get('prefs', {}), { tz: TZ });

  /* ---------- induló animáció ---------- */
  function intro() {
    return new Promise(res => {
      if (store.get('intro_on', true) === false) return res();
      const el = document.createElement('div'); el.id = 'intro';
      const C9 = [[31, 18, 26, 0], [44, 14, 18, 1], [53, 12, 20, 1], [45, 16, 14, 0], [68, 11, 21, 1], [82, 9, 21, 1], [88, 14, 14, 0], [106, 10, 21, 1], [113, 14, 17, 1]];
      const L = (d, p) => `<svg class="L" style="animation-delay:${d}s" viewBox="-80 -10 680 230"><g transform="skewX(-17)" fill="url(#smfink)"><path d="${p}"/></g></svg>`;
      el.innerHTML = `<div class="bg"></div><div class="grid"></div><div class="glow"></div>
        <div class="candles">${C9.map(([h, w, b, up], k) => { const c = up ? '#34d399' : '#f26b6b'; return `<div class="c" style="left:${18 + k * 37}px;height:${h}px;animation-delay:${(.15 + k * .07).toFixed(2)}s"><i style="background:${c}"></i><b style="top:${w}px;height:${b}px;background:${c}"></b></div>`; }).join('')}</div>
        <div class="logo"><div class="blade"></div><svg width="0" height="0" style="position:absolute"><defs><linearGradient id="smfink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#e9eef4"/><stop offset="1" stop-color="#b9c4d1"/></linearGradient></defs></svg>
        ${L(.45, 'M28 0 H150 L150 46 H46 V78 H122 L150 106 V172 L122 200 H-62 L-22 154 H104 V124 H28 L0 96 V28 Z')}
        ${L(.62, 'M170 200 V28 L198 0 H222 L265 66 L308 0 H360 V200 H314 V84 L284 132 H246 L216 84 V200 Z')}
        ${L(.79, 'M380 200 V28 L408 0 H566 L506 46 H426 V80 H488 L476 124 H426 V200 Z')}</div>
        <div class="word">SMART MONEY FLOW</div><div class="tagl">PIACI HÍREK<em>·</em>GAZDASÁGI NAPTÁR</div><div class="bar"><i></i></div>`;
      document.body.appendChild(el);
      let audio = null;
      if (store.get('intro_snd', true) !== false) { try { audio = new Audio('intro.m4a'); audio.volume = .85; const p = audio.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
      let done = false;
      const fin = fast => {
        if (done) return; done = true;
        if (fast) { el.classList.add('skip'); if (audio) { const a = audio, t = setInterval(() => { a.volume = Math.max(0, a.volume - .1); if (a.volume <= .01) { a.pause(); clearInterval(t); } }, 30); } }
        setTimeout(() => { el.remove(); res(); }, fast ? 350 : 700);
      };
      setTimeout(() => fin(false), 3150);
      el.addEventListener('pointerdown', () => fin(true));
    });
  }

  /* ---------- Supabase ---------- */
  const ERR = m => {
    m = String(m || '');
    if (/invalid login credentials/i.test(m)) return 'Hibás e-mail-cím vagy jelszó.';
    if (/email not confirmed/i.test(m)) return 'Az e-mail-címed még nincs megerősítve – nézd meg a postafiókodat.';
    if (/already registered|already been registered|user already exists/i.test(m)) return 'Ezzel az e-mail-címmel már van fiók – lépj be.';
    if (/database error saving new user|invite/i.test(m)) return 'Érvénytelen, lejárt vagy már felhasznált meghívókód.';
    if (/password.*(at least|short|weak)/i.test(m)) return 'A jelszó túl rövid vagy túl gyenge (legalább 8 karakter).';
    if (/rate limit|too many/i.test(m)) return 'Túl sok próbálkozás – várj egy kicsit, és próbáld újra.';
    if (/fetch|network|failed|timeout|load failed/i.test(m)) return 'Nincs internetkapcsolat, vagy a szerver nem érhető el.';
    if (/valid email|invalid.*email/i.test(m)) return 'Érvénytelen e-mail-cím.';
    return m || 'Ismeretlen hiba.';
  };
  const APP_URL = location.origin + location.pathname;
  async function fn(mode) {
    const tok = C.session && C.session.access_token;
    const r = await fetch(CFG.url + '/functions/v1/push-send', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', apikey: CFG.key }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: JSON.stringify({ mode }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
    return j;
  }

  /* ---------- adatok ---------- */
  const COLS = 'id,uid,source,url,published_at,title_hu,summary_hu,category,importance,breaking,instruments,reaction,reaction_d';
  const keepNews = n => n && (n.breaking || n.importance >= 3);
  async function load(quiet) {
    if (LOADING) return LOADING;
    LOADING = (async () => {
      const db = C.client, now = Date.now();
      const since = new Date(Math.min(mondayOf(now), startOf(now) - 864e5)).toISOString();
      try {
        const [n, m, e] = await Promise.all([
          db.from('news').select(COLS).or('breaking.eq.true,importance.gte.3').gte('published_at', since).order('published_at', { ascending: false }).limit(300),
          db.from('news_meta').select('key,value,updated_at').in('key', ['brief_am', 'brief_md', 'brief_pm', 'mood']),
          db.from('econ_events').select('id,title,country,ts,all_day,impact,forecast,previous,actual').in('impact', ['High', 'Holiday']).gte('ts', new Date(now - 3 * 864e5).toISOString()).lte('ts', new Date(now + 12 * 864e5).toISOString()).order('ts', { ascending: true }).limit(400)
        ]);
        if (n.error && m.error) throw n.error;
        if (!n.error) D.news = n.data || [];
        if (!m.error) { D.brief = {}; D.mood = null; (m.data || []).forEach(r => { if (r.key === 'mood') D.mood = r.value; else if (r.value && r.value.theme) D.brief[r.key.slice(6)] = r.value; }); }
        if (!e.error) D.events = (e.data || []).map(x => Object.assign(x, { t: Date.parse(x.ts) }));
        D.noCal = !!e.error;
        D.at = Date.now(); OFFLINE = false;
        store.set('cache', { news: D.news, brief: D.brief, mood: D.mood, events: D.events, at: D.at });
      } catch (err) { OFFLINE = true; if (!quiet) toast('Nem sikerült frissíteni – az utoljára betöltött adatokat látod.'); }
      finally { LOADING = null; }
      badge(); rerender();
    })();
    return LOADING;
  }
  // ha a cache-ből jön, a dátumok újraszámolása
  D.events = (D.events || []).map(x => Object.assign(x, { t: Date.parse(x.ts) }));

  function realtime() {
    if (C.chan || !C.client) return;
    C.chan = C.client.channel('smf-hirek').on('postgres_changes', { event: '*', schema: 'public', table: 'news' }, p => {
      const r = p.new; if (!r || !r.id) return;
      const i = D.news.findIndex(x => x.id === r.id);
      if (!keepNews(r)) { if (i >= 0) { D.news.splice(i, 1); rerender(); } return; }
      if (i >= 0) D.news[i] = Object.assign(D.news[i], r);
      else { D.news.unshift(r); D.news.sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at)); if (Date.now() - Date.parse(r.published_at) < 3600e3) toast(`<b style="color:${r.breaking ? '#ff9d9d' : '#f6c95a'}">${r.breaking ? 'Breaking hír' : 'Magas hatású hír'}</b><br>${esc(r.title_hu)}`, `#/hir/${r.id}`); }
      store.set('cache', { news: D.news, brief: D.brief, mood: D.mood, events: D.events, at: D.at });
      badge(); rerender();
    }).subscribe(s => { C.live = s === 'SUBSCRIBED'; const l = $('.live'); if (l) l.classList.toggle('off', !C.live); });
  }

  /* ---------- értesítések (Web Push) ---------- */
  const PUSH_OK = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const pushState = () => !PUSH_OK ? (IOS && !STANDALONE ? 'ios-browser' : 'unsupported') : Notification.permission;
  const b64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  async function subscribe(ask) {
    if (!PUSH_OK) return false;
    if (ask && Notification.permission === 'default') { const p = await Notification.requestPermission(); if (p !== 'granted') return false; }
    if (Notification.permission !== 'granted') return false;
    const reg = await navigator.serviceWorker.ready;
    const { key } = await fn('key');
    let sub = await reg.pushManager.getSubscription();
    if (sub && store.get('push_key', '') && store.get('push_key', '') !== key) { await sub.unsubscribe().catch(() => { }); sub = null; }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
    store.set('push_key', key);
    const j = sub.toJSON();
    const r = await C.client.rpc('push_register', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_prefs: prefs(), p_ua: UA });
    if (r.error) throw r.error;
    store.set('push_ep', j.endpoint);
    return true;
  }
  async function savePrefs(p) {
    store.set('prefs', p);
    const ep = store.get('push_ep', '');
    if (ep && C.client) { const r = await C.client.rpc('push_prefs', { p_endpoint: ep, p_prefs: prefs() }); if (r.error) toast('A beállítás itt elmentve, de a szerverre most nem sikerült feltölteni.'); }
  }

  /* ---------- felület: keretek ---------- */
  function badge() {
    const seen = store.get('seen_news', 0);
    const n = D.news.filter(x => Date.parse(x.published_at) > seen && dk(Date.parse(x.published_at)) === dk(Date.now())).length;
    const b = $('.tabs-b .cnt'); if (b) { b.textContent = n; b.classList.toggle('hidden', !n || ROUTE.startsWith('hirek')); }
    if (navigator.setAppBadge) { try { n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } catch (e) { } }
  }
  function tabbar(on) {
    const seen = store.get('seen_news', 0);
    const n = D.news.filter(x => Date.parse(x.published_at) > seen && dk(Date.parse(x.published_at)) === dk(Date.now())).length;
    const b = (k, ic, t) => `<button data-go="#/${k}" class="${on === k ? 'on' : ''}"><span class="ic">${SV(G[ic], 22)}</span>${k === 'hirek' ? `<span class="cnt ${n && on !== 'hirek' ? '' : 'hidden'}">${n}</span>` : ''}<span>${t}</span></button>`;
    return `<nav class="tabs-b">${b('ma', 'sun', 'Ma')}${b('hirek', 'news', 'Hírek')}${b('naptar', 'calT', 'Naptár')}</nav>`;
  }
  const upd = () => D.at ? `frissítve ${hm(D.at)}` : 'betöltés…';
  const offBar = () => OFFLINE ? `<div class="off">${SV(G.wifi, 22, 2, 'style="flex:none;color:#f6c95a"')}<div style="min-width:0"><b>Nincs internetkapcsolat</b><span>Az utoljára betöltött adatokat látod${D.at ? ' · ' + hm(D.at) : ''}</span></div><button data-act="retry">Újra</button></div>` : '';
  const ptr = () => `<div class="ptr" id="ptr">${SV(G.spin, 16)}<span>Frissítés…${D.at ? ' · utoljára ' + hm(D.at) : ''}</span></div>`;

  let toastT;
  function toast(html, go) {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; app.appendChild(t); }
    t.innerHTML = html; t.onclick = () => { t.classList.remove('on'); if (go) location.hash = go; };
    requestAnimationFrame(() => t.classList.add('on'));
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4500);
  }

  /* ---------- napszakos égbolt (a gépes program Piaci hírek briefingjéből) ---------- */
  function daySky(r) {
    // gomolyfelhő: véletlen alakú csomók egy közös talpon, zajjal torzítva → minden felhő egyedi
    const cumulus = (k, w, top, x, d, far) => {
      const seed = (r(1, 999) | 0), H = 150; let blobs = '';
      blobs += `<ellipse cx="160" cy="112" rx="132" ry="24"/>`;
      const n = 5 + (r(0, 3) | 0);
      for (let i = 0; i < n; i++) { const cx = 52 + i * (216 / (n - 1)) + r(-10, 10), mid = 1 - Math.abs(cx - 160) / 150, rr = 20 + mid * r(22, 40); blobs += `<circle cx="${cx.toFixed(0)}" cy="${(112 - rr * r(.55, .8)).toFixed(0)}" r="${rr.toFixed(0)}"/>`; }
      // a szűrő (zaj + elmosás + árnyék) egyszer rasterizálódik képpé, utána csak a kész kép mozog → nincs újraszámolás, nincs vibrálás
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 360 ${H + 40}" width="${(w * 360 / 320) | 0}" height="${(w * (H + 40) / 320) | 0}"><defs>
        <filter id="f" x="-18%" y="-30%" width="136%" height="170%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.022" numOctaves="4" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${far ? 26 : 34}" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="${far ? 2.6 : 1.7}" result="b1"/><feGaussianBlur in="d" stdDeviation="${far ? 7 : 5.5}" result="b2"/><feComponentTransfer in="b2" result="b3"><feFuncA type="linear" slope=".55"/></feComponentTransfer><feMerge result="b"><feMergeNode in="b3"/><feMergeNode in="b1"/></feMerge><feDropShadow in="b" dx="0" dy="6" stdDeviation="7" flood-color="#102c56" flood-opacity="${far ? 0 : .2}"/></filter>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".48" stop-color="#f4f8fd"/><stop offset=".8" stop-color="#c9d9ec"/><stop offset="1" stop-color="#9fb6d3"/></linearGradient>
        <radialGradient id="h" cx=".62" cy=".05" r=".7"><stop offset="0" stop-color="#fffbea" stop-opacity=".95"/><stop offset="1" stop-color="#fffbea" stop-opacity="0"/></radialGradient></defs>
        <g filter="url(#f)"><g fill="url(#g)">${blobs}</g><g fill="url(#h)">${blobs}</g></g></svg>`;
      return `<i class="cuv${far ? ' far' : ''}" style="top:${top - 20 * w / 320}px;margin-left:-${(20 * w / 320) | 0}px;animation-duration:${d}s;animation-delay:-${((x + 20) / 140 * d).toFixed(1)}s"><img class="cub" alt="" decoding="sync" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}"></i>`;
    };
    // fátyolos magas felhők (cirrus): elnyújtott, elmosott csíkok
    let h = '<i class="sunb"></i><i class="sund"></i>';
    for (let i = 0; i < 4; i++) h += `<i class="ci" style="top:${r(6, 70) | 0}px;width:${r(260, 460) | 0}px;animation-duration:${r(560, 680) | 0}s;animation-delay:-${r(0, 600) | 0}s"></i>`;
    const city = () => { let x = 0, d = 'M0 60'; while (x < 1600) { const w = r(9, 30), t = (r(0, 1) < .18 ? r(36, 56) : r(10, 34)) | 0; d += `V${60 - t}H${(x + w) | 0}`; if (r(0, 1) < .12) { const m = (x + w / 2) | 0; d += `V${60 - t}H${m + 1}V${60 - t - r(8, 18) | 0}H${m + 2}V${60 - t}H${(x + w) | 0}`; } x += w; d += 'V60'; } return `<svg class="city" viewBox="0 0 1600 60" preserveAspectRatio="none"><path fill="rgba(22,48,88,.5)" d="${d}V60H0Z"/></svg>`; };
    h += cumulus(1, 170, -4, r(68, 78), 460, true) + cumulus(2, 140, 20, r(26, 34), 520, true);
    h += city();
    h += '<i class="jet"><i class="trail t2"></i><i class="trail"></i><svg viewBox="0 0 24 10"><path d="M2 5 L20 4.2 Q23 5 20 5.8 Z M9 5 L5 1 L7.5 1 L12.5 4.6 Z M9 5 L5 9 L7.5 9 L12.5 5.4 Z M3 5 L1.6 2.6 L2.8 2.6 L5 4.7Z" fill="#f8fbff"/></svg></i>';
    h += cumulus(3, 230, -6, r(4, 12), 330) + cumulus(4, 190, 24, r(46, 54), 380) + cumulus(5, 250, 14, r(86, 96), 300);
    h += '<i class="scrim"></i>'; // finom sötét fátyol a cím és a váltó mögött – a felirat felhő előtt is olvasható
    return h;
  }
  function skyHtml(kind) {
    const r = (a, b) => a + Math.random() * (b - a); let h = '';
    const stars = n => { let x = ''; for (let i = 0; i < n; i++) x += `<i class="st" style="left:${r(1, 99)}%;top:${r(4, 62)}%;animation-delay:${r(0, 3.2).toFixed(2)}s;animation-duration:${r(2.4, 4.6).toFixed(2)}s"></i>`; return x; };
    const clouds = (n, c, t0, t1, d0, d1, w0, w1) => { let x = ''; for (let i = 0; i < n; i++) x += `<i class="cl ${c}" style="left:${r(-20, 90)}%;top:${r(t0, t1)}px;width:${r(w0, w1)}px;animation-duration:${r(d0, d1).toFixed(0)}s;animation-delay:-${r(0, 60).toFixed(0)}s"></i>`; return x; };
    if (kind === 'md') h = daySky(r);
    else if (kind === 'pm') h = stars(26) + '<i class="halo"></i><i class="moon"></i>' + clouds(3, '', 30, 100, 40, 60, 220, 380) + clouds(3, 'f', 60, 120, 26, 36, 160, 260) + '<i class="ss"></i>';
    else { h = '<i class="gr"></i><i class="sunm"></i>'; for (let i = 0; i < 22; i++) h += `<i class="pz" style="left:${r(2, 98)}%;top:${r(60, 170)}px;animation-delay:-${r(0, 9).toFixed(1)}s;animation-duration:${r(7, 12).toFixed(1)}s"></i>`;
      h += '<svg class="hl" viewBox="0 0 1600 60" preserveAspectRatio="none"><path d="M0 40 Q200 10 420 32 T860 26 T1300 34 T1600 22 V60 H0Z" fill="rgba(60,35,15,.45)"/><path d="M0 50 Q260 28 520 46 T1100 40 T1600 44 V60 H0Z" fill="rgba(40,22,10,.55)"/></svg>'; }
    return `<div class="sky ${kind === 'pm' ? 'E2' : kind === 'md' ? 'D3' : 'M3'}" data-k="${kind}">${h}</div>`;
  }
  const SKYC = {};
  const skyOf = k => SKYC[k] || (SKYC[k] = skyHtml(k));

  /* ---------- Ma ---------- */
  function briefKinds(date) { return ['am', 'md', 'pm'].filter(k => D.brief[k] && D.brief[k].date === date); }
  function latestBrief() { return ['am', 'md', 'pm'].map(k => D.brief[k]).filter(Boolean).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0] || null; }
  const nextHigh = (from = Date.now()) => D.events.find(e => e.impact === 'High' && !e.all_day && e.t > from);

  function moodBar() {
    const m = D.mood; if (!m || m.risk_on == null) return '';
    return `<div class="mood"><i style="flex:${m.risk_on};background:#2fd08f"></i><i style="flex:${m.neutral};background:#3a4450"></i><i style="flex:${m.risk_off};background:#f26b6b"></i></div>
      <div class="moodl"><span style="color:#4fdba0">Vételi kedv ${m.risk_on}%</span><span style="color:var(--mut)">Semleges ${m.neutral}%</span><span style="color:#ff8585">Óvatosság ${m.risk_off}%</span></div>`;
  }
  function briefCard() {
    const lb = latestBrief();
    if (!lb) return `<div class="card"><div class="lbl cy">BRIEFING</div><div style="font-size:15px;font-weight:600;margin-top:6px">A következő briefing reggel 07:30-kor jelenik meg.</div></div>`;
    const kinds = briefKinds(lb.date);
    const sel = kinds.includes(BSEL) ? BSEL : lb.kind;
    const b = D.brief[sel], today = lb.date === dk(Date.now());
    return `<a class="brc has-sky ${sel}" data-sky="${sel}" data-go="#/briefing/${sel}"><div class="row">
      <div class="seg mini">${['am', 'md', 'pm'].map(k => `<button data-bsel="${k}" class="${k === sel ? 'on' : ''}" ${kinds.includes(k) ? '' : 'disabled'}>${BK[k].tm}</button>`).join('')}</div>
      <span class="more">Teljes briefing ›</span></div>
      <div class="lbl cy k">${BK[sel].k}${today ? '' : ' · ' + esc(wday(Date.parse(b.at)).toUpperCase())}</div>
      <div class="t">${nb(b.theme)}</div>${today ? moodBar() : ''}</a>`;
  }
  function nextCard() {
    const nx = nextHigh(); if (!nx) return '';
    const day = dk(nx.t) === dk(Date.now()) ? '' : dk(nx.t) === dk(Date.now() + 864e5) ? 'holnap ' : wday(nx.t) + ' ';
    const h = huName(nx.title);
    return `<div class="card nx" data-go="#/naptar"><div style="flex:none"><div class="lbl">KÖVETKEZŐ</div><div class="cd" data-cd="${nx.t}">${left(nx.t - Date.now())}</div></div>
      <div class="r"><b>${esc(nx.title)}</b><span>${h ? `(${esc(h)}) · ` : ''}${day}${hm(nx.t)} · ${esc(nx.country)}</span></div></div>`;
  }
  function timeline(list) {
    const now = Date.now(); let marked = false;
    return `<div class="tl">${list.map(e => {
      const past = e.t <= now, isNext = !past && !marked; if (isNext) marked = true;
      const vals = e.actual ? `<div class="act"><b>Tény ${esc(fv(e.actual))}</b> · várt ${esc(fv(e.forecast || '–'))}${vsTag(e)}</div>` : past ? '' : e.forecast ? `<div class="act">várt ${esc(fv(e.forecast))} · előző ${esc(fv(e.previous || '–'))}</div>` : '';
      return `<div class="ti ${past ? 'past' : ''} ${isNext ? 'next' : ''}"><span class="dot"></span><b class="tm">${hm(e.t)}</b><div style="min-width:0"><div class="nm">${evName(e)}</div>${isNext ? '' : vals}</div>${isNext ? `<span class="left" data-cds="${e.t}">${leftS(e.t - now)}</span>` : ''}</div>`;
    }).join('')}</div>`;
  }
  function holBar(day) {
    const h = D.events.filter(e => e.impact === 'Holiday' && evDay(e) === day);
    if (!h.length) return '';
    const cc = [...new Set(h.map(e => e.country))];
    return `<div class="hol"><b>${esc(cc.join(', '))} Bank Holiday</b><span> · zárt bankok, alacsony likviditás</span></div>`;
  }
  function viewMa() {
    const now = Date.now(), today = dk(now), wd = new Date(now).getDay(), weekend = wd === 6 || wd === 0;
    const head = `<div class="brand"><img src="logo.png" alt=""><span>Smart Money Flow · Hírek</span><button class="ibtn" data-go="#/beallitasok" aria-label="Beállítások">${SV(G.gear, 19, 2, 'style="color:#c9d2da"')}</button></div>
      <div class="ph"><h1>Ma</h1><div class="sub">${esc(dayLong(now))} · ${upd()}</div></div>${offBar()}${ptr()}`;
    if (D.noCal && !D.events.length) { /* a naptár még nincs a szerveren: a többi rész működik */ }
    if (weekend) {
      const lb = latestBrief(), nx = nextHigh();
      const wk = D.news.filter(n => Date.parse(n.published_at) >= mondayOf(now)).length;
      return head + `<div class="wk"><span class="oi">${SV(G.moon, 21, 2, 'style="color:#cdbfff"')}</span><div><b>Hétvége – a piacok zárva</b><span>A devizapiac vasárnap este, Sydney nyitásával indul.</span></div></div>
        ${lb ? `<a class="brc has-sky ${lb.kind}" data-sky="${lb.kind}" data-go="#/briefing/${lb.kind}"><div class="row"><span class="lbl cy">${BK[lb.kind].k} · ${esc(wday(Date.parse(lb.at)).toUpperCase())} ${BK[lb.kind].tm}</span><span class="more">Teljes ›</span></div><div class="t">${nb(lb.theme)}</div></a>` : ''}
        ${nx ? `<div class="h2">${cap(wday(nx.t))} első fontos eseménye</div><div class="card nx" style="margin-top:0" data-go="#/naptar"><div style="flex:none"><div class="lbl">${esc(wday(nx.t).toUpperCase())}</div><div class="cd" style="font-size:22px">${hm(nx.t)}</div></div><div style="min-width:0;flex:1"><div style="font-size:14px;font-weight:700;line-height:1.35">${evName(nx)}</div><div style="font-size:12px;color:#f6c95a;margin-top:3px">★★★ · <span data-cd="${nx.t}">${left(nx.t - now)}</span> múlva</div></div></div>` : ''}
        <a class="navrow" data-go="#/hirek/het"><span class="oi">${SV(G.news, 18)}</span><div><b>A hét fontos hírei</b><span>${wk} breaking és magas hatású hír</span></div><i>›</i></a>`;
    }
    const todays = D.events.filter(e => e.impact === 'High' && !e.all_day && dk(e.t) === today);
    let evs;
    if (todays.length) evs = timeline(todays);
    else {
      const nx = nextHigh();
      evs = `<div class="card empty" style="margin-top:0"><span class="eic">${SV(G.check, 24, 2, 'style="color:#95a3b0"')}</span><b>Ma nincs magas hatású esemény</b><p>Csendes nap a gazdasági naptárban.</p>
        ${nx ? `<div class="card nx" style="margin:14px 0 0;padding:11px 14px;background:rgba(56,189,248,.07);text-align:left;gap:12px"><div style="flex:none"><div class="lbl" style="font-size:10px">${dk(nx.t) === dk(now + 864e5) ? 'HOLNAP' : esc(wday(nx.t).toUpperCase())}</div><b style="font-size:15px">${hm(nx.t)}</b></div><div style="font-size:13.5px;font-weight:600;line-height:1.35">${evName(nx)}</div></div>` : ''}</div>`;
    }
    return head + briefCard() + nextCard() + `<div class="h2">Mai események<small>magas hatású</small></div>` + holBar(today) + evs;
  }

  /* ---------- Hírek ---------- */
  function newsCard(n, withDay) {
    const ts = Date.parse(n.published_at);
    const chips = (n.instruments || []).slice(0, 4).map(x => { const r = n.reaction && n.reaction[x.id]; return r != null ? `<span>${esc(sym(x.id))} <b class="${r < 0 ? 'd' : 'u'}">${r < 0 ? '▼' : '▲'} ${pct1(r)}</b></span>` : `<span>${esc(sym(x.id))} <b class="m">${x.dir === 'd' ? '▼' : '▲'}</b></span>`; }).join('');
    return `<a class="ni ${n.breaking ? 'b' : ''}" data-go="#/hir/${n.id}"><div class="nh"><span class="bd ${n.breaking ? 'b' : 'h'}">${n.breaking ? 'BREAKING' : 'MAGAS'}</span><span class="c">${esc(n.category || '')}</span><span class="tm">${withDay ? esc(wday(ts).slice(0, 3)) + ' ' : ''}${hm(ts)}</span></div>
      <div class="t">${nb(n.title_hu)}</div>${chips ? `<div class="chips">${chips}</div>` : ''}</a>`;
  }
  function viewHirek() {
    const now = Date.now(), t = dk(now), y = dk(now - 864e5), mon = mondayOf(now);
    const sets = { ma: D.news.filter(n => dk(Date.parse(n.published_at)) === t), tegnap: D.news.filter(n => dk(Date.parse(n.published_at)) === y), het: D.news.filter(n => Date.parse(n.published_at) >= mon) };
    const v = TAB.hirek, list = sets[v];
    let body;
    if (!list.length) body = `<div class="card empty"><span class="eic">${SV(G.news, 24, 2, 'style="color:#95a3b0"')}</span><b>${v === 'ma' ? 'Ma még nem jelent meg breaking vagy magas hatású hír' : v === 'tegnap' ? 'Tegnap nem jelent meg breaking vagy magas hatású hír' : 'A héten még nem jelent meg breaking vagy magas hatású hír'}</b><p>Amint érkezik, itt látod${v === 'ma' ? ', és értesítést is kapsz róla' : ''}.</p></div>`;
    else if (v === 'het') {
      const g = {}; list.forEach(n => { const k = dk(Date.parse(n.published_at)); (g[k] = g[k] || []).push(n); });
      body = `<div class="list">${Object.keys(g).map(k => `<div class="dayh">${k === t ? 'MA' : k === y ? 'TEGNAP' : esc(dayHead(Date.parse(g[k][0].published_at)).toUpperCase())}</div>${g[k].map(n => newsCard(n)).join('')}`).join('')}</div>`;
    } else body = `<div class="list">${list.map(n => newsCard(n)).join('')}</div>`;
    return `<div class="ph top"><div class="row"><h1>Hírek</h1><span class="live ${C.live ? '' : 'off'}"><i></i>ÉLŐ</span></div><div class="sub">Breaking és magas hatású hírek · ${upd()}</div>
      <div class="seg">${[['ma', 'Ma'], ['tegnap', 'Tegnap'], ['het', 'Ez a hét']].map(([k, l]) => `<button data-tab="hirek:${k}" class="${v === k ? 'on' : ''}">${l} · ${sets[k].length}</button>`).join('')}</div></div>${offBar()}${ptr()}<div style="height:8px"></div>${body}`;
  }

  /* ---------- egy hír ---------- */
  async function viewHir(id) {
    let n = D.news.find(x => String(x.id) === String(id));
    if (!n && C.client) { const r = await C.client.from('news').select(COLS).eq('id', id).maybeSingle(); n = r.data; }
    if (!n) return `<div class="back"><a data-back="#/hirek">‹ Hírek</a></div><div class="card empty"><b>Ez a hír már nem érhető el</b><p>A hírek 14 napig maradnak meg.</p></div>`;
    const ts = Date.parse(n.published_at), today = dk(ts) === dk(Date.now());
    const paras = String(n.summary_hu || '').split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
    const ex = (n.instruments || []).map(x => {
      const r = n.reaction ? n.reaction[x.id] : undefined, rd = n.reaction_d ? n.reaction_d[x.id] : undefined, c = x.dir === 'd' ? 'd' : 'u';
      let rx = '';
      if (r != null) { const hit = (r < 0) === (x.dir === 'd') && Math.abs(r) >= 0.03, flat = Math.abs(r) < 0.03; rx = `<span class="rx ${r < 0 ? 'd' : 'u'}">15 p: ${pct(r)} ${hit ? '<span class="u">✓</span>' : flat ? '<span class="m">≈</span>' : '<span style="color:#f6c95a">✕</span>'}</span>`; }
      else if (n.reaction) rx = '<span class="rx m">zárt piac</span>';
      const foot = rd != null ? `Valós reakció 1 nap után: <b class="${rd < 0 ? 'd' : 'u'}">${pct(rd)}</b>` : Date.now() - ts < 864e5 ? `Valós reakció 1 nap után: holnap ${hm(ts)}-kor` : '';
      return `<div class="exi"><div class="row"><span class="sy">${esc(sym(x.id))}</span><span class="dir ${c}">${x.dir === 'd' ? '▼' : '▲'} ${STR[x.strength] || ''}</span>${rx}</div>
        ${x.why ? `<div class="why"><b>Miért?</b> ${esc(x.why)}</div>` : ''}${foot ? `<div class="foot">${foot}</div>` : ''}</div>`;
    }).join('');
    return `<div class="back"><a data-back="#/hirek">‹ Hírek</a><button class="ibtn" data-share="${n.id}" aria-label="Megosztás" style="background:none">${SV(G.share, 21, 2, 'style="color:#c9d2da"')}</button></div>
      <div class="dt"><div class="meta"><span class="bd ${n.breaking ? 'b' : 'h'}">${n.breaking ? 'BREAKING' : 'MAGAS'}</span><span>${esc(n.category || '')} · ${today ? 'ma' : esc(wday(ts))} ${hm(ts)}${n.source ? ' · ' + esc(n.source) : ''}</span></div>
      <h1>${nb(n.title_hu)}</h1>${paras}</div>
      ${ex ? `<div class="sec"><span class="lbl">VÁRHATÓ HATÁS</span><small>következő napok</small></div><div class="ex">${ex}</div>` : ''}
      <div class="note">Ugyanaz a szöveg, mint a gépes program Piaci hírek oldalán. A várható hatás AI-becslés, a mért reakció valós árfolyamból számolt; eltérésnél a mért érték a mérvadó.</div>
      ${n.url ? `<a class="src" href="${esc(n.url)}" target="_blank" rel="noopener">Eredeti cikk${n.source ? ' – ' + esc(n.source) : ''} <i>↗</i></a>` : ''}`;
  }

  /* ---------- teljes briefing ---------- */
  function viewBriefing(kind) {
    const b0 = D.brief[kind] || latestBrief();
    if (!b0) return `<div class="back"><a data-back="#/ma">‹ Ma</a></div><div class="card empty"><b>Még nincs briefing</b><p>Az első reggel 07:30-kor jelenik meg.</p></div>`;
    const kinds = briefKinds(b0.date), k = b0.kind, md = k === 'md', at = Date.parse(b0.at);
    const hl = t => nb(t).replace(/(\d+(?:[.,]\d+)?(?:\s?%(?:-[a-záéíóöőúüű]+)?|\s(?:bázispont|százalékpont)[a-záéíóöőúüű]*)?)/g, '<b>$1</b>');
    const rx = (b0.reactions || []).filter(r => r.pct != null).slice(0, 8);
    const ev = D.events.filter(e => e.impact === 'High' && !e.all_day && e.t > Date.now()).slice(0, 4);
    return `<div class="back"><a data-back="#/ma">‹ Ma</a></div>
      <div class="hero ${k}" data-sky="${k}">${kinds.length > 1 ? `<div class="seg mini">${['am', 'md', 'pm'].map(x => `<button data-go="#/briefing/${x}" data-replace="1" class="${x === k ? 'on' : ''}" ${kinds.includes(x) ? '' : 'disabled'}>${BK[x].tm}</button>`).join('')}</div>` : ''}
      <h1>${BK[k].t}</h1><div class="sub">${esc(dayLong(at))} · ${hm(at)}</div></div>
      <div class="thm"><div class="lbl cy">${md ? 'EDDIG A NAP FŐ TÉMÁJA' : 'A NAP FŐ TÉMÁJA'}</div><p>${nb(b0.theme)}</p></div>
      <div class="sec"><span class="lbl">MI TÖRTÉNT</span></div><ul class="pts">${(b0.points || []).map(p => `<li>${hl(p)}</li>`).join('')}</ul>
      ${rx.length ? `<div class="sec"><span class="lbl">PIACI REAKCIÓ</span><small>${BK[k].rx}</small></div><div class="rxg">${rx.map(r => `<div><b>${esc(sym(r.id))}</b><em class="${r.pct < 0 ? 'd' : 'u'}">${r.pct < 0 ? '▼' : '▲'} ${pct(r.pct)}</em></div>`).join('')}</div>` : ''}
      ${ev.length ? `<div class="sec"><span class="lbl">AMIRE FIGYELJ</span></div><div class="wl">${ev.map(e => `<div><span class="tm"><small>${dk(e.t) === dk(Date.now()) ? 'MA' : esc(wday(e.t).slice(0, 3).toUpperCase())}</small>${hm(e.t)}</span><span>${evName(e)}</span></div>`).join('')}</div>` : ''}
      ${b0.swing ? `<div class="sec"><span class="lbl">${md ? 'NEW YORK ELŐTT' : 'SWING-SZEMSZÖG'}</span><small>${md ? 'nyitott pozíciók, délután' : 'következő napok'}</small></div><div class="sw">${esc(b0.swing)}</div>` : ''}
      <div class="note">AI-összefoglaló a ${md ? 'délelőtti kiemelt és közepes hírek' : 'mai hírek'}, a valós árreakciók és a gazdasági naptár alapján · tájékoztatás, nem kereskedési jel</div>`;
  }

  /* ---------- Naptár ---------- */
  function viewNaptar() {
    const now = Date.now(), t = dk(now), tm = dk(now + 864e5), mon = mondayOf(now), sun = mon + 7 * 864e5;
    const v = TAB.naptar, p = prefs();
    const inP = e => { const d = evDay(e); return v === 'ma' ? d === t : v === 'holnap' ? d === tm : e.t >= mon - 864e5 && d >= dk(mon) && d < dk(sun); };
    const list = D.events.filter(inP);
    let body;
    if (D.noCal && !D.events.length) body = `<div class="card empty"><b>A naptár még nem érhető el</b><p>A szerver első óránkénti letöltése után jelenik meg.</p></div>`;
    else if (!list.length) body = `<div class="card empty"><span class="eic">${SV(G.check, 24, 2, 'style="color:#95a3b0"')}</span><b>${v === 'ma' ? 'Ma nincs magas hatású esemény' : v === 'holnap' ? 'Holnap nincs magas hatású esemény' : 'A héten már nincs magas hatású esemény'}</b><p>${v === 'het' ? 'A jövő heti naptár általában a hét második felében jelenik meg.' : 'Csendes nap a gazdasági naptárban.'}</p></div>`;
    else {
      const g = {}; list.forEach(e => { const k = evDay(e); (g[k] = g[k] || []).push(e); });
      let marked = false;
      body = Object.keys(g).sort().map(k => {
        const d0 = Date.parse(k + 'T12:00:00');
        return `<div class="cday">${esc(dayHead(d0))}${k === t ? '<span class="pill">MA</span>' : k === tm ? '<span class="pill g">HOLNAP</span>' : ''}</div><div class="cl">${g[k].sort((a, b) => (b.impact === 'Holiday') - (a.impact === 'Holiday') || a.t - b.t).map(e => {
          if (e.impact === 'Holiday') return `<div class="ce ho"><span class="tm ad">egész nap</span><div class="bx"><div class="nm">${esc(e.country)} Bank Holiday <em>(zárt bankok · alacsony likviditás)</em></div><div class="vals">${esc(e.title)}</div></div></div>`;
          const past = e.t <= now, isNext = !past && !marked && !e.all_day; if (isNext) marked = true;
          const vals = [e.actual ? `<b>Tény ${esc(fv(e.actual))}</b>` : '', e.forecast ? `Várható ${esc(fv(e.forecast))}` : '', e.previous ? `Előző ${esc(fv(e.previous))}` : ''].filter(Boolean).join(' · ');
          const bell = !past && !e.all_day && p.event ? ` · <span class="bell">${SV(G.bell, 12, 2.2)} értesítés ${hm(e.t - 15 * 60e3)}</span>` : '';
          return `<div class="ce ${past ? 'past' : ''} ${isNext ? 'next' : ''}"><span class="tm ${e.all_day ? 'ad' : ''}">${e.all_day ? 'egész nap' : hm(e.t)}</span><div class="bx"><div class="nm">${evName(e)}</div>${vals ? `<div class="vals">${vals}${vsTag(e)}</div>` : ''}${past ? '' : `<div class="st">★★★${bell}</div>`}</div>${isNext ? `<span class="left" data-cds="${e.t}">${leftS(e.t - now)}</span>` : ''}</div>`;
        }).join('')}</div>`;
      }).join('');
    }
    return `<div class="ph top"><h1>Naptár</h1><div class="sub">Magas hatású · ${esc(tzLabel())} · ${upd()}</div>
      <div class="seg">${[['ma', 'Ma'], ['holnap', 'Holnap'], ['het', 'Ez a hét']].map(([k, l]) => `<button data-tab="naptar:${k}" class="${v === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>${offBar()}${ptr()}${body}
      <div class="note">Forrás: ForexFactory · a szerver óránként frissíti · az időpontok a telefonod időzónájában (${esc(tzLabel())}) látszanak.</div>`;
  }

  /* ---------- Beállítások ---------- */
  function viewBeall() {
    const p = prefs(), pr = C.profile || {}, nm = pr.name || (pr.email || '').split('@')[0] || 'Tag';
    const ini = nm.split(/\s+/).map(x => x.charAt(0)).join('').slice(0, 2).toUpperCase();
    const ps = pushState();
    const hsel = (k, v) => `<select class="hs" data-pref="${k}">${Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0') + ':00').map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
    const sw = (k, on) => `<label class="sw2"><input type="checkbox" data-pref="${k}" ${on ? 'checked' : ''}><i></i></label>`;
    let warn = '';
    if (ps === 'ios-browser') warn = `<div class="warnbox"><b>iPhone-on értesítést csak a kezdőképernyőről indított app kaphat.</b> Tedd ki az appot a kezdőképernyőre, és onnan nyisd meg. <button class="lnk" style="display:inline;padding:0" data-go="#/fokepernyo">Megmutatom, hogyan</button></div>`;
    else if (ps === 'unsupported') warn = `<div class="warnbox">Ez a böngésző nem tud értesítést fogadni. Androidon a Chrome-ot, iPhone-on a Safarit használd.</div>`;
    else if (ps === 'denied') warn = `<div class="warnbox"><b>Az értesítések le vannak tiltva ezen a telefonon.</b> ${IOS ? 'Beállítások → Értesítések → SMF Hírek → Értesítések engedélyezése.' : 'Koppints a címsor melletti lakat ikonra (vagy Beállítások → Alkalmazások → SMF Hírek → Értesítések), és engedélyezd.'}</div>`;
    else if (ps === 'default') warn = `<div class="warnbox"><b>Az értesítések még nincsenek bekapcsolva.</b><button class="btn" style="margin-top:10px;height:44px;font-size:15px" data-act="enable">Értesítések engedélyezése</button></div>`;
    return `<div class="back"><a data-back="#/ma">‹ Ma</a></div><div class="ph"><h1 style="font-size:30px">Beállítások</h1></div>
      <div class="card acc"><span class="av">${esc(ini)}</span><div style="flex:1;min-width:0"><div class="n">${esc(nm)}</div><div class="e">${esc(pr.email || '')}${pr.role === 'admin' ? ' · Admin' : ' · Discord-tag'}</div></div><button class="chipbtn" data-act="logout">Kijelentkezés</button></div>
      ${warn}
      <div class="gh">Mit kapj meg</div><div class="grp">${TYPES.map(t => `<div class="opt">${tyIcon(t)}<div class="tx"><b>${t.t}</b><span>${t.s2}</span></div>${sw(t.k, p[t.k])}</div>`).join('')}</div>
      <div class="gh">Szabályok</div><div class="grp">
        <div class="opt"><div class="tx"><b>Csendes időszak</b><span>${hsel('qFrom', p.qFrom)} – ${hsel('qTo', p.qTo)} · csak a breaking szól</span></div>${sw('quiet', p.quiet)}</div>
        <div class="opt"><div class="tx"><b>Összevonás</b><span>az egyszerre érkezőket egy értesítésbe</span></div>${sw('collapse', p.collapse)}</div>
      </div>
      <div class="gh">Indulás</div><div class="grp">
        <div class="opt"><div class="tx"><b>Induló animáció</b><span>az SMF-logó minden megnyitáskor</span></div><label class="sw2"><input type="checkbox" data-local="intro_on" ${store.get('intro_on', true) !== false ? 'checked' : ''}><i></i></label></div>
        <div class="opt"><div class="tx"><b>Induló hang</b><span>${IOS ? 'iPhone-on az Apple nem engedi az automatikus hangot' : 'az animációval együtt'}</span></div><label class="sw2"><input type="checkbox" data-local="intro_snd" ${store.get('intro_snd', true) !== false ? 'checked' : ''}><i></i></label></div>
      </div>
      ${ps === 'granted' ? `<div style="margin:14px 14px 0"><button class="btn ghost" data-act="test">${SV(G.bell, 18)} Próbaértesítés küldése</button></div>` : ''}
      <div class="note" style="text-align:center">Az értesítések ezen a telefonon érvényesek. Időzóna: ${esc(tzLabel())}.</div>
      <div class="ver"><img src="logo.png" alt="">Smart Money Flow Hírek · ${esc(VERSION)}</div>`;
  }

  /* ---------- belépés, bevezető ---------- */
  function gate(mode = 'login', msg = '', ok = false) {
    let g = $('.gate'); if (!g) { g = document.createElement('div'); g.className = 'gate'; app.appendChild(g); }
    const head = `<img class="logo" src="logo.png" alt=""><h1>Smart Money Flow</h1><div class="sub">Hírek és gazdasági naptár</div>`;
    if (mode === 'blocked') {
      g.innerHTML = head + `<div class="card" style="margin:24px 0 0;text-align:center"><b>Hozzáférés felfüggesztve</b><p style="font-size:14px;color:var(--mut);line-height:1.5">A fiókodhoz tartozó hozzáférést az adminisztrátor felfüggesztette vagy megszüntette. Ha szerinted ez tévedés, keresd meg őt.</p></div><div style="margin-top:16px"><button class="btn ghost" data-act="logout">Kijelentkezés</button></div>`;
      return;
    }
    if (mode === 'newpass') {
      g.innerHTML = head + `<form id="gf" style="margin-top:22px"><label class="fld"><span>Új jelszó</span><input type="password" name="p1" autocomplete="new-password" minlength="8" required></label><label class="fld"><span>Új jelszó még egyszer</span><input type="password" name="p2" autocomplete="new-password" required></label><div class="msg ${ok ? 'ok' : ''}" id="gm">${esc(msg)}</div><button class="btn" type="submit">Jelszó mentése</button></form>`;
      $('#gf', g).onsubmit = async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); const m = $('#gm', g);
        if (d.p1 !== d.p2) { m.textContent = 'A két jelszó nem egyezik.'; return; } if (String(d.p1).length < 8) { m.textContent = 'A jelszó legyen legalább 8 karakter.'; return; }
        const r = await C.client.auth.updateUser({ password: d.p1 }); if (r.error) { m.textContent = ERR(r.error.message); return; }
        g.remove(); start(); };
      return;
    }
    const reg = mode === 'register', reset = mode === 'reset';
    g.innerHTML = head + `${reset ? '' : `<div class="tabs"><button data-gm="login" class="${reg ? '' : 'on'}">Belépés</button><button data-gm="register" class="${reg ? 'on' : ''}">Új fiók meghívókóddal</button></div>`}
      <form id="gf" autocomplete="on" style="margin-top:${reset ? 22 : 4}px">
        ${reset ? '<p style="font-size:14px;color:var(--tx2);line-height:1.5;margin:0">Add meg az e-mail-címedet, és küldünk egy linket az új jelszó beállításához.</p>' : ''}
        ${reg ? `<label class="fld"><span>Meghívókód</span><input name="invite" placeholder="SMF-XXXX-XXXX" autocomplete="off" autocapitalize="characters" required></label><label class="fld"><span>Név</span><input name="name" autocomplete="name" required></label>` : ''}
        <label class="fld"><span>E-mail</span><input type="email" name="email" autocomplete="email" inputmode="email" required></label>
        ${reset ? '' : `<label class="fld"><span>Jelszó</span><input type="password" name="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required></label>`}
        ${reg ? '<label class="fld"><span>Jelszó még egyszer</span><input type="password" name="password2" autocomplete="new-password" required></label>' : ''}
        <div class="msg ${ok ? 'ok' : ''}" id="gm">${esc(msg)}</div>
        <button class="btn" type="submit">${reg ? 'Regisztrálok' : reset ? 'Link küldése' : 'Belépés'}</button>
      </form>
      ${reset ? '<button class="lnk" data-gm="login">Vissza a belépéshez</button>' : reg ? '' : '<button class="lnk" data-gm="reset">Elfelejtett jelszó</button>'}
      <div class="foot">${reg ? 'Csak érvényes meghívókóddal lehet regisztrálni. A kódot az adminisztrátortól kapod.' : 'Ugyanaz a fiók, mint a gépes programban.'}</div>`;
    $$('[data-gm]', g).forEach(b => b.onclick = () => gate(b.dataset.gm));
    const f = $('#gf', g), out = $('#gm', g), btn = f.querySelector('[type=submit]');
    f.onsubmit = async e => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(f)); btn.disabled = true; out.textContent = ''; out.classList.remove('ok');
      try {
        if (reset) {
          const r = await C.client.auth.resetPasswordForEmail(String(d.email).trim(), { redirectTo: APP_URL });
          if (r.error) throw r.error; out.textContent = 'Elküldtük! Nyisd meg a levélben kapott linket ezen a telefonon.'; out.classList.add('ok'); return;
        }
        if (reg) {
          if (d.password !== d.password2) throw new Error('A két jelszó nem egyezik.');
          if (String(d.password).length < 8) throw new Error('A jelszó legyen legalább 8 karakter.');
          const code = String(d.invite).trim().toUpperCase();
          const chk = await C.client.rpc('check_invite', { p_code: code });
          if (chk.error) throw chk.error; if (!chk.data) throw new Error('Érvénytelen, lejárt vagy már felhasznált meghívókód.');
          const r = await C.client.auth.signUp({ email: String(d.email).trim(), password: d.password, options: { data: { invite: code, name: String(d.name).trim() }, emailRedirectTo: APP_URL } });
          if (r.error) throw r.error;
          if (!r.data.session) { gate('login', 'Kész! Erősítsd meg az e-mail-címedet a kapott levélben, utána itt beléphetsz.', true); return; }
        } else {
          const r = await C.client.auth.signInWithPassword({ email: String(d.email).trim(), password: d.password });
          if (r.error) throw r.error;
        }
        g.remove(); start();
      } catch (err) { out.textContent = ERR(err.message || err); } finally { btn.disabled = false; }
    };
  }
  function onbHome(next) {
    let g = $('.gate'); if (!g) { g = document.createElement('div'); g.className = 'gate onb'; app.appendChild(g); }
    g.className = 'gate onb';
    g.innerHTML = `<img src="logo.png" alt="" style="width:64px;height:64px;display:block"><h1>Tedd ki a kezdőképernyőre</h1>
      <div class="lead">iPhone-on csak így kapsz értesítést, és így indul úgy, mint egy valódi app. Egyszer kell megcsinálni.</div>
      <div class="stp"><span class="n">1</span><div><b>Koppints a Megosztás gombra</b><span>a Safari alsó sávjában ${SV(G.shareIos, 16, 2, 'style="vertical-align:-3px;color:#38bdf8"')}</span></div></div>
      <div class="stp"><span class="n">2</span><div><b>Válaszd a Főképernyőhöz adás lehetőséget</b><span>lejjebb görgetve találod a listában ${SV(G.plus, 16, 2, 'style="vertical-align:-3px;color:#c9d4de"')}</span></div></div>
      <div class="stp"><span class="n">3</span><div><b>Nyisd meg az új ikonról</b><span>ugyanaz az ikon, mint a gépes programé</span></div></div>
      <div style="margin-top:22px"><button class="btn" data-o="done">Megcsináltam</button></div><button class="lnk" data-o="later">Később</button>`;
    g.querySelector('[data-o=done]').onclick = () => { g.querySelector('.lead').innerHTML = '<b style="color:#7dd3fc">Szuper!</b> Most zárd be a Safarit, és nyisd meg az SMF Hírek ikont a kezdőképernyőn – ott jelentkezz be.'; };
    g.querySelector('[data-o=later]').onclick = () => { store.set('a2hs_later', Date.now()); g.remove(); next(); };
  }
  function onbPerm(next) {
    let g = $('.gate'); if (!g) { g = document.createElement('div'); app.appendChild(g); }
    g.className = 'gate onb';
    g.innerHTML = `<span style="display:grid;place-items:center;width:64px;height:64px;border-radius:20px;background:rgba(56,189,248,.12);color:#7dd3fc">${SV(G.bell, 30)}</span>
      <h1>Csak fontos értesítések</h1><div class="lead">Rövid, kétsoros értesítések. Koppintásra a teljes hír vagy esemény nyílik meg.</div>
      <div class="card" style="margin:18px 0 0;padding:4px 16px">${TYPES.slice(0, 4).map(t => `<div class="ty">${tyIcon(t)}<div><b>${t.t.replace(' előtt', 'ek')}</b><span>${t.s}</span></div></div>`).join('')}</div>
      <div class="note" style="padding:12px 4px 0">Éjjel 23:00 és 07:00 között csak a breaking szól. Bármikor módosíthatod a beállításokban.</div>
      <div class="msg" id="pm"></div>
      <div style="margin-top:8px"><button class="btn" data-o="yes">Értesítések engedélyezése</button></div><button class="lnk" data-o="no">Most nem</button>`;
    g.querySelector('[data-o=yes]').onclick = async e => {
      e.target.disabled = true;
      try { const ok = await subscribe(true); store.set('perm_asked', Date.now()); if (!ok) { $('#pm', g).textContent = 'Az értesítések nincsenek engedélyezve. Később a beállításokban bekapcsolhatod.'; setTimeout(() => { g.remove(); next(); }, 1800); return; } g.remove(); next(); toast('Az értesítések be vannak kapcsolva.'); }
      catch (err) { $('#pm', g).textContent = 'Nem sikerült feliratkozni: ' + ERR(err.message || err); e.target.disabled = false; }
    };
    g.querySelector('[data-o=no]').onclick = () => { store.set('perm_asked', Date.now()); g.remove(); next(); };
  }

  /* ---------- útvonalak ---------- */
  const scrollMem = {};
  async function render(keepScroll) {
    if (!C.profile) return;
    let h = location.hash || '#/ma'; if (!h.startsWith('#/')) h = '#/ma';
    const [, a, b] = h.split('/');
    const route = a || 'ma';
    if (route === 'fokepernyo') { onbHome(() => { location.hash = '#/beallitasok'; }); return; }
    const old = $('.scr'); if (old && ROUTE) scrollMem[ROUTE] = old.scrollTop;
    if (route === 'hirek' && b === 'het') { TAB.hirek = 'het'; history.replaceState(null, '', '#/hirek'); }
    const key = route + (b ? '/' + b : '');
    let html, full = false;
    if (route === 'hirek') { html = viewHirek(); store.set('seen_news', Date.now()); }
    else if (route === 'hir') { html = await viewHir(b); full = true; }
    else if (route === 'briefing') { html = viewBriefing(b); full = true; }
    else if (route === 'naptar') html = viewNaptar();
    else if (route === 'beallitasok') { html = viewBeall(); full = true; }
    else html = viewMa();
    const tab = ['ma', 'hirek', 'naptar'].includes(route) ? route : null;
    const sameRoute = ROUTE === key;
    ROUTE = key;
    const oldSky = {}; $$('[data-sky] > .sky').forEach(x => { oldSky[x.dataset.k] = x; });
    const gates = $$('.gate, .toast, .updbar, .sheet');
    app.innerHTML = `<main class="scr ${full ? 'full' : ''}">${html}</main>${tab ? tabbar(tab) : ''}`;
    gates.forEach(g => app.appendChild(g));
    $$('[data-sky]').forEach(el => { const k = el.dataset.sky; if (oldSky[k]) { el.prepend(oldSky[k]); delete oldSky[k]; } else el.insertAdjacentHTML('afterbegin', skyOf(k)); });
    const sc = $('.scr');
    if (keepScroll && sameRoute) sc.scrollTop = scrollMem[key] || 0;
    else if (!full && scrollMem[key] && sameRoute) sc.scrollTop = scrollMem[key];
    bind(sc);
    badge(); updBar();
  }
  const rerender = () => { if (C.profile && !$('.gate:not(.toast)')) render(true); };

  function bind(sc) {
    $$('[data-go]').forEach(x => x.onclick = e => {
      if (e.target.closest('[data-bsel]')) return;
      e.preventDefault(); const go = x.dataset.go;
      if (x.dataset.replace) { history.replaceState(null, '', go); render(); } else location.hash = go;
    });
    $$('[data-bsel]').forEach(x => x.onclick = e => { e.preventDefault(); e.stopPropagation(); if (x.disabled) return; BSEL = x.dataset.bsel; render(true); });
    $$('[data-back]').forEach(x => x.onclick = e => { e.preventDefault(); if (history.length > 1 && sessionStorage.getItem('smf_nav')) history.back(); else location.hash = x.dataset.back; });
    $$('[data-tab]').forEach(x => x.onclick = () => { const [r, v] = x.dataset.tab.split(':'); TAB[r] = v; scrollMem[ROUTE] = 0; render(); $('.scr').scrollTop = 0; });
    $$('[data-act]').forEach(x => x.onclick = async () => {
      const a = x.dataset.act;
      if (a === 'retry') { x.textContent = '…'; if (C.offlineStart) { if (navigator.onLine) location.reload(); else { await new Promise(r => setTimeout(r, 600)); x.textContent = 'Újra'; } } else await load(); }
      if (a === 'logout') logout();
      if (a === 'enable') { try { const ok = await subscribe(true); toast(ok ? 'Az értesítések be vannak kapcsolva.' : 'Az értesítések nincsenek engedélyezve.'); } catch (err) { toast('Nem sikerült feliratkozni: ' + esc(ERR(err.message || err))); } render(true); }
      if (a === 'test') { x.disabled = true; try { await subscribe(false); const r = await fn('test'); toast(r.ok ? 'Elküldtük – pár másodpercen belül megérkezik.' : 'A próbaértesítést nem sikerült kézbesíteni.'); } catch (err) { toast('Hiba: ' + esc(ERR(err.message || err))); } x.disabled = false; }
    });
    $$('[data-share]').forEach(x => x.onclick = async () => {
      const n = D.news.find(y => String(y.id) === x.dataset.share); const title = n ? n.title_hu : 'SMF Hírek';
      try { if (navigator.share) await navigator.share({ title, text: title, url: location.href }); else { await navigator.clipboard.writeText(title + '\n' + location.href); toast('A hír címe és linkje a vágólapra került.'); } } catch (e) { }
    });
    $$('[data-pref]').forEach(x => x.onchange = () => { const p = store.get('prefs', {}); p[x.dataset.pref] = x.type === 'checkbox' ? x.checked : x.value; savePrefs(p); });
    $$('[data-local]').forEach(x => x.onchange = () => store.set(x.dataset.local, x.checked));
    // lehúzással frissítés
    let y0 = null, pulled = 0; const ind = $('#ptr');
    if (ind) {
      sc.addEventListener('touchstart', e => { y0 = sc.scrollTop <= 0 ? e.touches[0].clientY : null; pulled = 0; }, { passive: true });
      sc.addEventListener('touchmove', e => { if (y0 == null) return; pulled = e.touches[0].clientY - y0; if (pulled > 70) ind.classList.add('on'); }, { passive: true });
      sc.addEventListener('touchend', async () => { if (y0 != null && pulled > 70) { ind.classList.add('on'); await load(); } y0 = null; });
    }
  }

  async function logout() {
    try { const ep = store.get('push_ep', ''); if (ep) await C.client.rpc('push_unregister', { p_endpoint: ep }); const reg = PUSH_OK && await navigator.serviceWorker.getRegistration(); const s = reg && await reg.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) { }
    try { await C.client.auth.signOut(); } catch (e) { }
    ['cache', 'push_ep', 'seen_news'].forEach(k => store.set(k, null));
    location.hash = '#/ma'; location.reload();
  }

  /* ---------- indulás ---------- */
  async function verify() {
    const r = await C.client.rpc('touch_me');
    if (r.error) { const last = store.get('last_ok', null); if (last && C.session && last.uid === C.session.user.id && Date.now() - last.at < 72 * 3600e3) { OFFLINE = true; return last.profile; } throw r.error; }
    const p = Array.isArray(r.data) ? r.data[0] : r.data;
    if (p) store.set('last_ok', { uid: C.session.user.id, at: Date.now(), profile: p });
    return p;
  }
  async function start() {
    const gs = await C.client.auth.getSession().catch(e => ({ data: {}, error: e }));
    C.session = gs.data && gs.data.session;
    // internet nélkül a lejárt belépés nem frissíthető: az utolsó sikeres ellenőrzéstől 72 óráig a tárolt adatokkal indul
    const last = store.get('last_ok', null);
    if (!C.session && (gs.error || !navigator.onLine) && last && localStorage.getItem('smf_hirek_auth') && Date.now() - last.at < 72 * 3600e3) {
      OFFLINE = true; C.profile = last.profile; C.offlineStart = true; render(); return;
    }
    if (!C.session) { if (IOS && !STANDALONE && !store.get('a2hs_later', 0)) return onbHome(() => gate('login')); return gate('login'); }
    let p; try { p = await verify(); } catch (e) { return gate('login', ERR(e.message || e)); }
    if (!p || p.status !== 'active') { C.profile = null; return gate('blocked'); }
    C.profile = p;
    const go = () => { render(); load(true); realtime(); checkUpdate(); whatsNew(); if (PUSH_OK && Notification.permission === 'granted') subscribe(false).catch(() => { }); };
    if (PUSH_OK && Notification.permission === 'default' && !store.get('perm_asked', 0)) { render(); onbPerm(go); }
    else go();
  }

  /* ---------- frissítés ---------- */
  const vnum = v => String(v || '0').split('.').map(n => +n || 0).reduce((a, n) => a * 1000 + n, 0);
  let NEWV = null;
  async function checkUpdate() {
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      if (j && vnum(j.version) > vnum(VERSION)) { const first = !NEWV; NEWV = j; updBar(); if (first && C.profile) toast(`<b style="color:#7dd3fc">Frissítés érhető el</b><br>Az SMF Hírek ${esc(j.version)} változata már letölthető.`, null); }
    } catch (e) { }
  }
  function updBar() {
    let b = $('.updbar');
    if (!NEWV) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.className = 'updbar'; app.appendChild(b); }
    b.innerHTML = `<div class="ut"><b>Új verzió: ${esc(NEWV.version)}</b><span>${esc((NEWV.notes || [])[0] || 'Frissítsd az appot a legújabb változatra.')}</span></div><button>Frissítés</button>`;
    b.querySelector('button').onclick = doUpdate;
    b.classList.toggle('nonav', !$('.tabs-b'));
  }
  async function doUpdate(e) {
    if (e && e.target) e.target.textContent = 'Frissítés…';
    store.set('upd_from', VERSION);
    try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); } catch (x) { }
    setTimeout(() => location.reload(), 900);
  }
  async function whatsNew() {
    const from = store.get('upd_from', null), last = store.get('seen_ver', null);
    store.set('seen_ver', VERSION);
    if (!last || last === VERSION) { store.set('upd_from', null); return; }
    let j = null; try { j = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json(); } catch (e) { }
    store.set('upd_from', null);
    if (!j || j.version !== VERSION || !(j.notes || []).length) return;
    const g = document.createElement('div'); g.className = 'sheet';
    g.innerHTML = `<div class="sh"><div class="lbl cy">FRISSÍTVE${from ? ' · ' + esc(from) + ' → ' : ' · '}${esc(VERSION)}</div><h2>Újdonságok</h2><ul>${j.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul><button class="btn">Rendben</button></div>`;
    g.querySelector('button').onclick = () => g.remove(); g.onclick = e => { if (e.target === g) g.remove(); };
    app.appendChild(g);
  }

  async function boot() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => { });
      navigator.serviceWorker.addEventListener('message', e => {
        const m = e.data || {};
        if (m.type === 'open' && m.url) { const h = new URL(m.url).hash; if (h) location.hash = h; load(true); }
        if (m.type === 'push') load(true);
      });
    }
    window.addEventListener('hashchange', () => { sessionStorage.setItem('smf_nav', '1'); render(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && C.profile) { if (Date.now() - D.at > 60e3) load(true); checkUpdate(); } });
    window.addEventListener('online', () => { if (C.offlineStart) location.reload(); else if (C.profile) load(true); });
    setInterval(() => { // visszaszámlálók
      $$('[data-cd]').forEach(x => { x.textContent = left(+x.dataset.cd - Date.now()); });
      $$('[data-cds]').forEach(x => { x.textContent = leftS(+x.dataset.cds - Date.now()); });
    }, 20e3);
    setInterval(() => { if (document.visibilityState === 'visible' && C.profile) load(true); }, 3 * 60e3);
    setInterval(() => { if (document.visibilityState === 'visible') checkUpdate(); }, 30 * 60e3);
    if (!window.supabase || !CFG.url) { app.innerHTML = '<div class="card empty"><b>Hiányzik a beállítás</b></div>'; return; }
    C.client = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'smf_hirek_auth' } });
    let recovery = false;
    C.client.auth.onAuthStateChange((ev, s) => { C.session = s; if (ev === 'PASSWORD_RECOVERY') { recovery = true; gate('newpass'); } });
    const introP = intro();
    await C.client.auth.getSession();
    if (!location.hash.startsWith('#/')) history.replaceState(null, '', location.pathname + location.search + '#/ma');
    await introP;
    if (!recovery) start();
  }
  boot();
})();
