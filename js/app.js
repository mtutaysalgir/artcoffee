/* ArtCoffee — uygulama mantığı (bağımlılıklar: Leaflet, i18n.js, config.js) */
(function () {
  'use strict';

  // ── Ayarlar ve dil ────────────────────────────────────────
  const CFG = Object.assign({ googleMapsKey: '', googleMapId: 'DEMO_MAP_ID', reportEmail: '' }, window.ARTCOFFEE_CONFIG || {});
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* depolama kapalı olabilir */ } }
  };
  const SUPPORTED = ['en', 'tr'];
  function deviceLang() {
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
    for (const l of list) { const c = String(l).slice(0, 2).toLowerCase(); if (SUPPORTED.includes(c)) return c; }
    return 'en';
  }
  let langPref = store.get('ac-lang', 'auto');
  let LANG = langPref === 'auto' ? deviceLang() : langPref;
  let T = window.AC_I18N[LANG];
  const EN = window.AC_I18N.en;
  const t = (k, ...a) => { const v = T[k] != null ? T[k] : EN[k]; return typeof v === 'function' ? v(...a) : v; };
  const tl = (group, key) => ((T[group] || {})[key]) || ((EN[group] || {})[key]) || key;
  const cityName = (c) => (T.cities && T.cities[c]) || c;
  const countryName = (c) => (T.countries && T.countries[c]) || c;
  // Kayıt alanı: önce seçili dil, yoksa İngilizce temel
  const L = (o, f) => (LANG !== 'en' && o[LANG] && o[LANG][f]) || o[f] || '';
  function setLang(pref) {
    langPref = pref; store.set('ac-lang', pref);
    LANG = pref === 'auto' ? deviceLang() : pref; T = window.AC_I18N[LANG];
    applyStaticLang(); route();
  }
  function applyStaticLang() {
    document.documentElement.lang = LANG;
    document.title = 'ArtCoffee – ' + t('tagline');
    const labels = { kesfet: LANG === 'tr' ? 'Keşfet' : 'Explore', harita: LANG === 'tr' ? 'Harita' : 'Map', rotalar: t('routes'), favoriler: t('favourites'), hakkinda: LANG === 'tr' ? 'Hakkında' : 'About' };
    document.querySelectorAll('.tabbar a[data-tab]').forEach((a) => { a.querySelector('span').textContent = labels[a.dataset.tab]; });
    document.querySelector('.tabbar').setAttribute('aria-label', LANG === 'tr' ? 'Ana menü' : 'Main menu');
  }

  // ── Simgeler ──────────────────────────────────────────────
  const ICON = {
    cafe: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3v3M12 3v3"/>',
    restaurant: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 21V3c-2 1-3 4-3 8h3"/>',
    park: '<path d="M12 21v-6"/><path d="M12 15c-4 0-6-2-6-5a6 6 0 0 1 12 0c0 3-2 5-6 5z"/>',
    street: '<path d="M7 21 10 3M17 21 14 3M12 6v2M12 11v2M12 16v2"/>',
    museum: '<path d="M3 10h18L12 4z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    square: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="12" cy="12" r="3"/>',
    hotel: '<path d="M3 20V6M21 20v-6H3"/><path d="M3 14h18M7 11a2 2 0 1 0 0-.01M11 11h8a2 2 0 0 1 2 2"/>',
    venue: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    landmark: '<path d="M12 3l2 4v3h-4V7z"/><path d="M6 21v-8a6 6 0 0 1 12 0v8M3 21h18M10 21v-4a2 2 0 0 1 4 0v4"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    painting: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.5"/>'
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ICON.square}</svg>`;
  const UI = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    filter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>'
  };

  // ── Yardımcılar ───────────────────────────────────────────
  const $view = document.getElementById('view');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
  const initials = (s) => s.split(/\s+/).filter((w) => /^\p{L}/u.test(w)).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  // ── Veri ──────────────────────────────────────────────────
  const D = { places: [], sources: [], routes: [], placeById: {}, sourceById: {}, sourcesByPlace: {} };
  async function loadData() {
    const [places, sources, routes] = await Promise.all(
      ['data/places.json', 'data/sources.json', 'data/routes.json'].map((u) => fetch(u).then((r) => {
        if (!r.ok) throw new Error(u);
        return r.json();
      })));
    Object.assign(D, { places, sources, routes });
    places.forEach((p) => { D.placeById[p.id] = p; D.sourcesByPlace[p.id] = []; });
    sources.forEach((s) => {
      D.sourceById[s.id] = s;
      s.placeIds.forEach((id) => { if (D.sourcesByPlace[id]) D.sourcesByPlace[id].push(s); });
    });
  }
  const placesOf = (s) => s.placeIds.map((id) => D.placeById[id]).filter(Boolean);
  const uniq = (ps) => [...new Map(ps.map((p) => [p.id, p])).values()];
  // Masaüstünde sağdaki sabit harita: her ekran neyi göstereceğini side değişkenine yazar
  const desktopMQ = matchMedia('(min-width: 1024px)');
  let side = null, sideMap = null, sideToken = 0, sideTimer = null;
  const europePlaces = () => D.places.filter((p) => p.region === 'europe');
  function updateSide() {
    if (!desktopMQ.matches || !side) return;
    const tok = ++sideToken;
    if (sideMap) { sideMap.remove(); sideMap = null; }
    const el = document.getElementById('side-map');
    el.innerHTML = '';
    const ps = side.ps.length ? side.ps : europePlaces();
    drawMap(el, ps, Object.assign({ interactive: true }, side.opt || {})).then((m) => {
      if (tok !== sideToken) { if (m) m.remove(); return; }
      sideMap = m;
      if (m && side.open) m.openFirst();
    });
  }
  const setSide = (ps, opt, open) => { side = { ps, opt, open }; };
  const kindLabel = (s) => s.kind === 'person' ? (s.fields.map((f) => tl('fields', f)).join(' · ') || t('person')) : tl('works', s.workType);
  const kindShort = (s) => s.kind === 'person' ? t('person') : tl('works', s.workType);
  const isVerified = (o) => o.verification === 'verified';
  const avatarOf = (s) => s.avatar || initials(s.title);

  // ── Tasarım kartları (telifsiz; kayıttaki ad, alt başlık ve türden üretilir) ──
  const ART_FIELDS = ['writer', 'poet', 'scientist', 'painter', 'musician', 'thinker', 'architect', 'leader', 'athlete'];
  const artKind = (s) => s.kind === 'person' ? 'person' : (s.workType || 'book');
  const artField = (s) => s.kind === 'person' ? (ART_FIELDS.includes(s.fields[0]) ? s.fields[0] : 'writer') : '';
  const hashStr = (x) => { let h = 7; for (const c of String(x)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const artParts = (s) => {
    const sub = L(s, 'subtitle').split(' · ');
    return sub.length > 1 ? { by: sub.slice(0, -1).join(' · '), years: sub[sub.length - 1] } : { by: sub[0] || '', years: '' };
  };
  const ART_PIN = '<svg class="ca-pin" viewBox="-8 -10 16 24" aria-hidden="true"><path d="M0-8a6 6 0 0 1 6 6c0 4.5-6 11-6 11s-6-6.5-6-11a6 6 0 0 1 6-6z"/><circle cy="-2" r="2.4"/></svg>';
  const artDeco = (s) => {
    const k = artKind(s);
    const ini = esc(k === 'person' ? avatarOf(s) : (L(s, 'title').trim().charAt(0) || '').toUpperCase());
    if (k === 'person') return `<b class="ca-wm">${ini}</b>${ART_PIN}`;
    if (k === 'painting') return '<i class="ca-frame"><i class="ca-sky"><i class="ca-awn"></i><i class="ca-gnd"></i></i></i>';
    if (k === 'film') return `<i class="ca-holes"></i><i class="ca-clap"></i><i class="ca-reel"></i><b class="ca-ini">${ini}</b>`;
    return `<i class="ca-orb"></i><i class="ca-spine"></i><b class="ca-ini">${ini}</b>`;
  };
  const artClass = (s) => {
    const k = artKind(s), f = artField(s);
    return `ca-${k}${f ? ' f-' + f : ''}${k === 'painting' ? ' sky' + (hashStr(s.id) % 4) : ''}`;
  };
  const art = (s, size) => {
    const k = artKind(s), { by, years } = artParts(s), title = L(s, 'title');
    const long = title.length > 36 ? ' tl3' : title.length > 22 ? ' tl2' : '';
    let tag = '', meta = '';
    if (k === 'person') { tag = s.fields[0] ? tl('fields', s.fields[0]) : t('person'); meta = years ? `<span>${esc(years)}</span>` : ''; }
    else if (k === 'painting') { meta = `<span>${esc(by)}</span>${years ? `<span>${esc(years)}</span>` : ''}`; }
    else { tag = tl('works', k) + (years ? ' · ' + years : ''); meta = by ? `<span>${esc(by)}</span>` : ''; }
    return `<span class="ca ${artClass(s)} ca-${size}${long}" aria-hidden="true">${artDeco(s)}${tag ? `<span class="ca-tag">${esc(tag)}</span>` : ''}<span class="ca-body"><span class="ca-title">${esc(title)}</span>${meta ? `<span class="ca-meta">${meta}</span>` : ''}</span></span>`;
  };

  // ── Durum ─────────────────────────────────────────────────
  const state = {
    q: '', kind: 'all', fields: [], cities: [], eras: [], ptypes: [], openOnly: false,
    favs: store.get('ac-favs', { places: [], sources: [] }),
    mapsApp: store.get('ac-maps-app', 'google'),
    musicApp: store.get('ac-music-app', 'youtube'),
    mapCity: null
  };
  const platform = /android/i.test(navigator.userAgent) ? 'android'
    : (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) ? 'ios' : 'desktop';
  const filterCount = () => state.fields.length + state.cities.length + state.eras.length + state.ptypes.length + (state.openOnly ? 1 : 0);
  const isFav = (type, id) => state.favs[type].includes(id);
  function toggleFav(type, id) {
    const a = state.favs[type];
    state.favs[type] = a.includes(id) ? a.filter((x) => x !== id) : a.concat(id);
    store.set('ac-favs', state.favs);
  }
  function filteredSources() {
    const q = norm(state.q.trim());
    return D.sources.filter((s) => {
      if (state.kind === 'person' && s.kind !== 'person') return false;
      if (state.kind !== 'all' && state.kind !== 'person' && !(s.kind === 'work' && s.workType === state.kind)) return false;
      if (state.fields.length && !s.fields.some((f) => state.fields.includes(f))) return false;
      if (state.eras.length && !state.eras.includes(s.era)) return false;
      const ps = placesOf(s);
      if (state.cities.length && !ps.some((p) => state.cities.includes(p.city))) return false;
      if (state.ptypes.length && !ps.some((p) => state.ptypes.includes(p.type))) return false;
      if (state.openOnly && !ps.some((p) => p.stillOpen)) return false;
      if (q) {
        // Arama iki dilde de çalışır
        // Başlık, alt başlık, alan, mekân ve şehir adlarında (iki dilde) kelime başından arar
        const hay = ' ' + norm([s.title, s.subtitle, s.tr && s.tr.title, s.tr && s.tr.subtitle, kindLabel(s),
          ps.map((p) => [p.name, p.tr && p.tr.name, p.city, cityName(p.city)].join(' ')).join(' ')].join(' ')).replace(/[^\p{L}\p{N}]+/gu, ' ');
        if (!q.split(/\s+/).every((w) => hay.includes(' ' + w))) return false;
      }
      return true;
    });
  }
  // Şehirler: önce Avrupa, sonra mekân sayısına göre
  function cityList() {
    const m = {};
    D.places.forEach((p) => { m[p.city] = m[p.city] || { n: 0, eu: p.region === 'europe' }; m[p.city].n++; });
    return Object.entries(m).sort((a, b) => (b[1].eu - a[1].eu) || (b[1].n - a[1].n) || cityName(a[0]).localeCompare(cityName(b[0]), LANG))
      .map(([c, v]) => ({ c, eu: v.eu }));
  }

  // ── Dış harita bağlantıları ───────────────────────────────
  const useDevice = () => state.mapsApp === 'device' && platform !== 'desktop';
  function mapsDir(p) {
    if (useDevice() && platform === 'ios') return `maps://?daddr=${p.lat},${p.lng}&dirflg=w`;
    if (useDevice() && platform === 'android') return `geo:0,0?q=${p.lat},${p.lng}(${encodeURIComponent(L(p, 'name'))})`;
    return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=walking`;
  }
  function mapsRoute(ps) {
    if (ps.length < 2) return mapsDir(ps[0]);
    const a = ps[0], b = ps[ps.length - 1];
    return `https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lng}&destination=${b.lat},${b.lng}` +
      (ps.length > 2 ? '&waypoints=' + ps.slice(1, -1).map((p) => p.lat + ',' + p.lng).join('|') : '') + '&travelmode=walking';
  }
  const streetView = (p) => `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${p.lat},${p.lng}`;
  const extLink = (href) => href.startsWith('http') ? `href="${href}" target="_blank" rel="noopener"` : `href="${href}"`;

  // ── Ortak parçalar ────────────────────────────────────────
  const settingsBtn = () => `<button class="icon-btn" data-act="settings" aria-label="${esc(t('settings'))}">${UI.gear}</button>`;
  const backBtn = () => `<a class="icon-btn" href="javascript:history.back()" aria-label="${esc(t('back'))}">${UI.back}</a>`;
  const sourceRow = (s) => `
    <a class="row" href="#/kaynak/${s.id}">
      ${art(s, 'sm')}
      <div class="row-body">
        <div class="row-title">${esc(L(s, 'title'))}</div>
        <div class="row-sub">${esc(kindLabel(s))} · ${esc(s.cities.map(cityName).join(', '))}</div>
      </div>
      <div class="row-end">${esc(t('places', s.placeIds.length))}</div>
    </a>`;
  const placeRow = (p, lead) => {
    const who = D.sourcesByPlace[p.id].map((s) => L(s, 'title')).slice(0, 2).join(', ');
    return `
    <a class="row" href="#/mekan/${p.id}">
      ${lead || `<div class="thumb">${svg(p.type)}</div>`}
      <div class="row-body">
        <div class="row-title">${esc(L(p, 'name'))}</div>
        <div class="row-sub">${esc(tl('types', p.type))} · ${esc(cityName(p.city))}${who ? ' · ' + esc(who) : ''}</div>
      </div>
      ${p.stillOpen ? '' : `<div class="row-end">${esc(t('closed'))}</div>`}
    </a>`;
  };
  const verifyPill = (o) => isVerified(o) ? `<span class="pill ok">${esc(t('verified'))}</span>` : '';

  // ── Keşfet ────────────────────────────────────────────────
  const isFiltering = () => state.q.trim() || state.kind !== 'all' || filterCount();
  function renderExplore() {
    const kinds = [['all', t('all')], ['person', t('people')], ['book', t('books')], ['film', t('films')], ['painting', t('paintings')]];
    const route0 = D.routes[0];
    const openCafes = D.places.filter((p) => p.type === 'cafe' && p.stillOpen && p.region === 'europe' && D.sourcesByPlace[p.id].length).slice(0, 5);
    const people = D.sources.filter((s) => s.kind === 'person');
    const books = D.sources.filter((s) => s.kind === 'work' && s.workType === 'book');
    const card = (s) => `
      <a class="pcard pcard-art" href="#/kaynak/${s.id}" aria-label="${esc(L(s, 'title'))}">${art(s, 'md')}</a>`;
    $view.innerHTML = `
      <header class="top">
        <div><h1 class="brand">ArtCoffee</h1><div class="tagline">${esc(t('tagline'))}</div></div>
        ${settingsBtn()}
      </header>
      <div class="search" role="search">
        ${UI.search}
        <label for="q" class="sr-only">${esc(t('searchLabel'))}</label>
        <input id="q" type="search" placeholder="${esc(t('search'))}" value="${esc(state.q)}" autocomplete="off">
        <button class="icon-btn filters-btn" data-act="filters" aria-label="${esc(t('filters'))}" style="border:0;width:40px;height:40px">${UI.filter}${filterCount() ? '<span class="badge-dot"></span>' : ''}</button>
      </div>
      <div class="chips" role="group">
        ${kinds.map(([k, l]) => `<button class="chip" data-kind="${k}" aria-pressed="${state.kind === k}">${esc(l)}</button>`).join('')}
      </div>
      <div id="explore-body">${isFiltering() ? resultsHTML(filteredSources()) : `
        ${route0 ? `
        <section class="section">
          <h2 class="eyebrow" style="margin-bottom:10px">${esc(t('routeOfWeek'))}</h2>
          <a class="feature" href="#/rota/${route0.id}">
            <div class="meta">${esc(cityName(route0.city))} · ${esc(t('places', route0.placeIds.length))}</div>
            <div class="title">${esc(L(route0, 'title'))}</div>
            <p class="desc">${esc(L(route0, 'subtitle'))}</p>
            <span class="cta">${esc(t('openRoute'))}</span>
          </a>
        </section>` : ''}
        <section class="section">
          <div class="section-head"><h2 class="eyebrow">${esc(t('books'))}</h2><button class="more" data-kind-go="book">${esc(t('seeAll'))}</button></div>
        </section>
        <div class="hscroll">${books.slice(-10).reverse().map(card).join('')}</div>
        <section class="section">
          <div class="section-head"><h2 class="eyebrow">${esc(t('people'))}</h2><button class="more" data-kind-go="person">${esc(t('seeAll'))}</button></div>
        </section>
        <div class="hscroll">${people.slice(0, 12).map(card).join('')}</div>
        <section class="section">
          <div class="section-head"><h2 class="eyebrow">${esc(t('openCafes'))}</h2><a class="more" href="#/harita">${esc(t('onMap'))}</a></div>
          ${openCafes.map((p) => placeRow(p)).join('')}
        </section>
        <section class="section">
          <div class="section-head"><h2 class="eyebrow">${esc(t('allEntries'))}</h2><span class="row-end">${D.sources.length}</span></div>
          ${D.sources.map(sourceRow).join('')}
        </section>`}
      </div>`;
    setSide(isFiltering() ? uniq(filteredSources().flatMap(placesOf)) : europePlaces());
    const input = $view.querySelector('#q');
    input.addEventListener('input', () => {
      state.q = input.value;
      if (isFiltering()) document.getElementById('explore-body').innerHTML = resultsHTML(filteredSources());
      else { renderExplore(); const i = document.getElementById('q'); i.focus(); }
      setSide(isFiltering() ? uniq(filteredSources().flatMap(placesOf)) : europePlaces());
      clearTimeout(sideTimer); sideTimer = setTimeout(updateSide, 350);
    });
  }
  function resultsHTML(res) {
    if (!res.length) return `<div class="empty"><b>${esc(t('noResults'))}</b>${esc(t('noResultsHint'))}</div>`;
    return `<section class="section">
      <div class="section-head"><h2 class="eyebrow">${esc(t('results', res.length))}</h2><button class="more" data-act="clear">${esc(t('clear'))}</button></div>
      ${res.map(sourceRow).join('')}
    </section>`;
  }

  // ── Alt paneller ──────────────────────────────────────────
  function openSheet(html, onClick) {
    const bg = document.createElement('div');
    bg.className = 'sheet-bg';
    bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.addEventListener('click', (e) => {
      if (e.target === bg || e.target.closest('[data-close]')) return close();
      if (onClick) onClick(e, close, bg);
    });
    bg.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    const f = bg.querySelector('button, input, textarea');
    if (f) f.focus();
    return { bg, close };
  }
  const chipGroup = (title, key, entries) => `
    <div class="group"><h3 class="eyebrow">${esc(title)}</h3>
      <div class="chips wrap">${entries.map(([v, l]) => `<button class="chip" data-f="${key}" data-v="${esc(v)}" aria-pressed="${state[key].includes(v)}">${esc(l)}</button>`).join('')}</div>
    </div>`;
  function openFilters() {
    const cl = cityList();
    const { bg } = openSheet(`
      <h2>${esc(t('filters'))}</h2>
      ${chipGroup(t('field'), 'fields', Object.keys(EN.fields).map((k) => [k, tl('fields', k)]))}
      ${chipGroup(t('city') + ' · ' + t('europe'), 'cities', cl.filter((x) => x.eu).map((x) => [x.c, cityName(x.c)]))}
      ${chipGroup(t('city') + ' · ' + t('world'), 'cities', cl.filter((x) => !x.eu).map((x) => [x.c, cityName(x.c)]))}
      ${chipGroup(t('era'), 'eras', Object.keys(EN.eras).map((k) => [k, tl('eras', k)]))}
      ${chipGroup(t('placeType'), 'ptypes', Object.keys(EN.types).map((k) => [k, tl('types', k)]))}
      <div class="group"><label class="switch">${esc(t('openOnly'))}<input type="checkbox" data-f="openOnly" ${state.openOnly ? 'checked' : ''}></label></div>
      <div class="sheet-actions">
        <button class="btn" data-act="clear-f">${esc(t('clear'))}</button>
        <button class="btn primary" data-act="apply">${esc(t('showResults'))}</button>
      </div>`,
    (e, close, el) => {
      const c = e.target.closest('[data-f]');
      if (c && c.dataset.f !== 'openOnly') {
        const k = c.dataset.f, v = c.dataset.v;
        state[k] = state[k].includes(v) ? state[k].filter((x) => x !== v) : state[k].concat(v);
        c.setAttribute('aria-pressed', state[k].includes(v));
      }
      const a = e.target.closest('[data-act]');
      if (a && a.dataset.act === 'apply') { close(); route(); }
      if (a && a.dataset.act === 'clear-f') {
        Object.assign(state, { fields: [], cities: [], eras: [], ptypes: [], openOnly: false });
        el.querySelectorAll('[data-f]').forEach((x) => x.type === 'checkbox' ? (x.checked = false) : x.setAttribute('aria-pressed', 'false'));
      }
    });
    bg.querySelector('[data-f="openOnly"]').addEventListener('change', (e) => { state.openOnly = e.target.checked; });
    bg.addEventListener('click', (e) => { if (e.target === bg) route(); });
  }

  function openSettings() {
    const pref = store.get('ac-theme-pref', 'system');
    const opt = (name, v, label, cur) => `<button class="chip" data-set="${name}" data-v="${v}" aria-pressed="${cur === v}">${esc(label)}</button>`;
    const reports = store.get('ac-reports', []);
    openSheet(`
      <h2>${esc(t('settings'))}</h2>
      <div class="group"><h3 class="eyebrow">${esc(t('language'))}</h3>
        <div class="chips wrap">${opt('lang', 'auto', t('auto'), langPref)}${opt('lang', 'en', 'English', langPref)}${opt('lang', 'tr', 'Türkçe', langPref)}</div>
      </div>
      <div class="group"><h3 class="eyebrow">${esc(t('appearance'))}</h3>
        <div class="chips wrap">${opt('theme', 'light', t('light'), pref)}${opt('theme', 'dark', t('dark'), pref)}${opt('theme', 'system', t('system'), pref)}</div>
      </div>
      <div class="group"><h3 class="eyebrow">${esc(t('mapsApp'))}</h3>
        <div class="chips wrap">${opt('maps', 'google', t('googleMaps'), state.mapsApp)}${opt('maps', 'device', t('deviceDefault'), state.mapsApp)}</div>
        <p class="note" style="margin-top:8px">${esc(t('mapsAppNote'))}</p>
      </div>
      <div class="group"><h3 class="eyebrow">${esc(t('musicApp'))}</h3>
        <div class="chips wrap">${opt('music', 'youtube', 'YouTube', state.musicApp)}${opt('music', 'spotify', 'Spotify', state.musicApp)}${opt('music', 'apple', 'Apple Music', state.musicApp)}</div>
      </div>
      <div class="group" style="padding:0 20px"><a class="btn" href="#/hakkinda">${esc(t('about'))}</a> <a class="btn" href="privacy.html">${esc(t('privacy'))}</a></div>
      <div class="group"><h3 class="eyebrow">${esc(t('inAppMap'))}</h3>
        <p class="note">${esc(CFG.googleMapsKey ? (gmState === 'failed' ? t('mapGoogleFail') : t('mapGoogle')) : t('mapOsm'))}</p>
      </div>
      <div class="group"><h3 class="eyebrow">${esc(t('reportsH'))}</h3>
        <p class="note">${esc(t('reportsCount', reports.length))}</p>
        ${reports.length ? `<div class="sheet-actions" style="padding-top:10px"><button class="btn" data-act="export-reports">${esc(t('exportReports'))}</button></div>` : ''}
      </div>
      <div class="sheet-actions"><button class="btn primary" data-close>${esc(t('close'))}</button></div>`,
    (e, close) => {
      const b = e.target.closest('[data-set]');
      if (b) {
        const v = b.dataset.v;
        if (b.dataset.set === 'maps') { state.mapsApp = v; store.set('ac-maps-app', v); markPressed(b); }
        if (b.dataset.set === 'music') { state.musicApp = v; store.set('ac-music-app', v); markPressed(b); }
        if (b.dataset.set === 'theme') { markPressed(b); applyTheme(v); }
        if (b.dataset.set === 'lang') { close(); setLang(v); openSettings(); }
      }
      if (e.target.closest('[data-act="export-reports"]')) {
        const blob = new Blob([JSON.stringify(store.get('ac-reports', []), null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'artcoffee-reports.json'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }
    });
  }
  function markPressed(b) {
    b.parentElement.querySelectorAll('[data-set]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  }
  function applyTheme(pref) {
    store.set('ac-theme-pref', pref);
    const th = pref === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : pref;
    try { localStorage.setItem('ac-theme', pref === 'system' ? 'system' : th); } catch (e) { /* yoksay */ }
    if (document.documentElement.dataset.theme !== th) { document.documentElement.dataset.theme = th; route(); }
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (store.get('ac-theme-pref', 'system') === 'system') applyTheme('system');
  });

  // ── Sorun bildir ──────────────────────────────────────────
  const reportBlock = (kind, id) => `
    <div class="report">
      <div><b>${esc(t('problemQ'))}</b><span>${esc(t('problemHint'))}</span></div>
      <button class="btn" data-report="${kind}:${id}">${UI.flag}<span>${esc(t('report'))}</span></button>
    </div>`;
  function openReport(kind, id) {
    const rec = kind === 'place' ? D.placeById[id] : D.sourceById[id];
    const title = rec ? (rec.name || rec.title) : id;
    const types = Object.keys(EN.reportTypes);
    const { bg } = openSheet(`
      <h2>${esc(t('report'))}</h2>
      <p class="note" style="margin-top:4px">${esc(rec ? L(rec, kind === 'place' ? 'name' : 'title') : id)}</p>
      <form id="rf" class="rform">
        <fieldset><legend class="eyebrow">${esc(t('whatsWrong'))}</legend>
          ${types.map((v, i) => `<label class="radio"><input type="radio" name="t" value="${v}" ${i === 0 ? 'checked' : ''}>${esc(tl('reportTypes', v))}</label>`).join('')}
        </fieldset>
        <label class="field"><span class="eyebrow">${esc(t('details2'))}</span>
          <textarea name="m" rows="4" maxlength="1000" placeholder="${esc(t('detailsPh'))}"></textarea></label>
        <label class="field"><span class="eyebrow">${esc(t('emailOpt'))}</span>
          <input name="e" type="email" autocomplete="email" placeholder="${esc(t('emailPh'))}"></label>
        <div class="sheet-actions" style="padding-left:0;padding-right:0">
          <button type="button" class="btn" data-close>${esc(t('cancel'))}</button>
          <button type="submit" class="btn primary">${esc(t('send'))}</button>
        </div>
      </form>`);
    const form = bg.querySelector('#rf');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const rep = { kind, id, title, type: fd.get('t'), message: String(fd.get('m') || '').trim(), email: String(fd.get('e') || '').trim(),
        lang: LANG, at: new Date().toISOString(), page: location.hash };
      const all = store.get('ac-reports', []); all.push(rep); store.set('ac-reports', all);
      if (CFG.reportEmail) {
        // E-posta her iki dilde sorun türünü içerir, böylece bildirim hangi dilden gelirse gelsin okunur
        const body = `${EN.reportRecord}: ${title} (${kind}/${id})\n${EN.reportProblem}: ${EN.reportTypes[rep.type]} / ${window.AC_I18N.tr.reportTypes[rep.type]}\n\n${rep.message}\n\n${rep.email ? EN.reportReply + ': ' + rep.email : ''}\n${location.href}`;
        location.href = `mailto:${CFG.reportEmail}?subject=${encodeURIComponent(EN.reportSubject + title)}&body=${encodeURIComponent(body)}`;
      }
      form.closest('.sheet').innerHTML = `<div class="grab"></div><div class="empty"><b>${esc(t('thanks'))}</b>${esc(t('thanksMsg', !!CFG.reportEmail))}</div>
        <div class="sheet-actions"><button class="btn primary" data-close>${esc(t('ok'))}</button></div>`;
    });
  }

  // ── Kaynak (kişi / eser) ──────────────────────────────────
  const musicUrl = (m) => {
    const q = encodeURIComponent(m.title + ' ' + m.artist);
    if (state.musicApp === 'spotify') return 'https://open.spotify.com/search/' + q;
    if (state.musicApp === 'apple') return 'https://music.apple.com/search?term=' + q;
    return 'https://www.youtube.com/results?search_query=' + q;
  };
  const musicBlock = (s) => !(s.music && s.music.length) ? '' : `<section class="music">
          <h2 class="eyebrow" style="margin-bottom:8px">${esc(t(s.kind === 'person' ? 'musicPerson' : 'musicWork'))}</h2>
          ${s.music.map((m) => `<div class="track">
            <div class="track-body"><div class="track-t">${esc(m.title)}</div><div class="track-a">${esc(m.artist)}</div><p class="note">${esc(L(m, 'note'))}</p></div>
            <a class="btn track-play" href="${musicUrl(m)}" target="_blank" rel="noopener" aria-label="${esc(t('listen'))}: ${esc(m.title)}">▶ ${esc(t('listen'))}</a>
          </div>`).join('')}
        </section>`;
  function renderSource(id) {
    const s = D.sourceById[id];
    if (!s) return notFound();
    const ps = placesOf(s);
    const related = [...new Set(ps.flatMap((p) => D.sourcesByPlace[p.id]))].filter((x) => x.id !== s.id);
    const fav = isFav('sources', s.id);
    $view.innerHTML = `
      <div class="hero ca-hero ${artClass(s)}">
        ${artDeco(s)}
        <div class="hero-bar">${backBtn()}
          <button class="icon-btn ${fav ? 'on' : ''}" data-fav="sources:${s.id}" aria-pressed="${fav}" aria-label="${esc(t('addFav'))}">${UI.heart}</button>
        </div>
        <div class="ca-hbody">
          <div class="kicker"><span class="a">${esc(kindShort(s))}</span><span class="s">·</span><span class="s">${esc(s.kind === 'person' ? kindLabel(s) : tl('eras', s.era))}</span>${s.kind === 'person' ? `<span class="s">·</span><span class="s">${esc(tl('eras', s.era))}</span>` : ''}</div>
          <h1>${esc(L(s, 'title'))}</h1>
          <div class="addr">${esc(L(s, 'subtitle'))}</div>
        </div>
      </div>
      <article class="detail">
        <p class="lead">${esc(L(s, 'description'))}</p>
        ${isVerified(s) ? `<div class="src">${verifyPill(s)}</div>` : ''}
        <div class="btns"><a class="btn primary" href="#/harita?kaynak=${s.id}">${esc(t('seeOnMap'))}</a></div>
        <section>
          <h2 class="eyebrow" style="margin-bottom:4px">${esc(t('places', ps.length))}</h2>
          ${ps.map((p, i) => placeRow(p, `<span class="num">${i + 1}</span>`)).join('')}
        </section>
        ${musicBlock(s)}
        ${related.length ? `<section>
          <h2 class="eyebrow" style="margin-bottom:10px">${esc(t('sharedBy'))}</h2>
          <div class="tags">${related.map((r) => `<a class="tag" href="#/kaynak/${r.id}">${esc(kindShort(r))} · ${esc(L(r, 'title'))}</a>`).join('')}</div>
        </section>` : ''}
        ${reportBlock('source', s.id)}
      </article>`;
    setSide(ps, { numbered: true });
  }

  // ── Mekân ─────────────────────────────────────────────────
  function renderPlace(id) {
    const p = D.placeById[id];
    if (!p) return notFound();
    const who = D.sourcesByPlace[p.id];
    const fav = isFav('places', p.id);
    const tastes = p.tastes || [];
    $view.innerHTML = `
      <div class="hero">
        <div class="hero-bar">${backBtn()}
          <button class="icon-btn ${fav ? 'on' : ''}" data-fav="places:${p.id}" aria-pressed="${fav}" aria-label="${esc(t('addFav'))}">${UI.heart}</button>
        </div>
        <div class="hero-mark">${svg(p.type)}</div>
      </div>
      <article class="detail">
        <div>
          <div class="kicker"><span class="a">${esc(tl('types', p.type))}</span><span class="s">·</span>${p.stillOpen ? `<span class="ok">${esc(t('stillOpen'))}</span>` : `<span class="s">${esc(t('gone'))}</span>`}</div>
          <h1>${esc(L(p, 'name'))}</h1>
          <div class="addr">${esc(p.address || cityName(p.city))}${p.country ? ' · ' + esc(countryName(p.country)) : ''}</div>
        </div>
        <div class="btns">
          <a class="btn primary" ${extLink(mapsDir(p))}>${esc(t('directions'))}</a>
          <a class="btn" href="#/harita?mekan=${p.id}">${esc(t('seeOnMap'))}</a>
          <a class="btn" ${extLink(streetView(p))}>${esc(t('streetView'))}</a>
        </div>
        <div class="box">
          <h2 class="eyebrow">${esc(t('whoLoved'))}</h2>
          <div style="margin-top:6px">
            ${who.map((s) => `<a class="who" href="#/kaynak/${s.id}">${art(s, 'xs')}<div><b>${esc(L(s, 'title'))}</b><small>${esc(kindLabel(s))}</small></div></a>`).join('') || `<div class="row-sub">${esc(t('noLinks'))}</div>`}
          </div>
          <p class="lead" style="margin-top:8px">${esc(L(p, 'description'))}</p>
          ${p.sourceNote ? `<div class="src">${verifyPill(p)}<span>${esc(t('source'))}: ${esc(p.sourceNote)}</span></div>` : ''}
        </div>
        ${tastes.length ? `<section>
          <h2 class="eyebrow" style="margin-bottom:10px">${esc(t('famousTastes'))}</h2>
          <div class="tastes">${tastes.map((x) => `
            <div class="taste">
              <div class="taste-head"><b>${esc(x.name)}</b>${x.price ? `<span class="price">≈ ${esc(x.price)}</span>` : ''}</div>
              ${L(x, 'description') ? `<span>${esc(L(x, 'description'))}</span>` : ''}
            </div>`).join('')}</div>
          ${tastes.some((x) => x.price) ? `<p class="fine">${esc(t('priceNote'))}${L(p, 'priceSource') ? ' ' + esc(t('source')) + ': ' + esc(L(p, 'priceSource')) + '.' : ''}</p>` : ''}
        </section>` : ''}
        ${reportBlock('place', p.id)}
      </article>`;
    // Mekânı, aynı şehirdeki diğer mekânlarla birlikte göster; seçili olan açık gelir
    setSide([p].concat(D.places.filter((x) => x.city === p.city && x.id !== p.id)), {}, true);
  }

  // ── Rotalar ───────────────────────────────────────────────
  const isEU = (r) => { const p = D.placeById[r.placeIds[0]]; return p && p.region === 'europe' ? 1 : 0; };
  function renderRoutes() {
    const rs = D.routes.slice().sort((a, b) => (isEU(b) - isEU(a)));
    $view.innerHTML = `
      <header class="top"><div><h1 class="h1">${esc(t('routes'))}</h1><div class="tagline">${esc(t('routesSub'))}</div></div>${settingsBtn()}</header>
      <div class="section" style="display:grid;gap:12px;margin-top:8px">
        ${rs.map((r) => `
          <a class="feature" href="#/rota/${r.id}">
            <div class="meta">${esc(cityName(r.city))} · ${esc(t('places', r.placeIds.length))}</div>
            <div class="title">${esc(L(r, 'title'))}</div>
            <p class="desc">${esc(L(r, 'subtitle'))}</p>
          </a>`).join('')}
      </div>`;
    setSide(uniq(rs.flatMap((r) => r.placeIds.map((id) => D.placeById[id]).filter(Boolean))));
  }
  function renderRoute(id) {
    const r = D.routes.find((x) => x.id === id);
    if (!r) return notFound();
    const ps = r.placeIds.map((pid) => D.placeById[pid]).filter(Boolean);
    $view.innerHTML = `
      <header class="top">${backBtn()}${settingsBtn()}</header>
      <article class="detail" style="padding-top:0">
        <div>
          <div class="kicker"><span class="a">${esc(t('route'))}</span><span class="s">·</span><span class="s">${esc(cityName(r.city))}</span></div>
          <h1>${esc(L(r, 'title'))}</h1>
          <div class="addr">${esc(L(r, 'subtitle'))}</div>
        </div>
        <div id="mini" class="mini-map" role="img" aria-label="${esc(t('routeMap'))}"></div>
        <div class="btns">
          <a class="btn primary" ${extLink(mapsRoute(ps))}>${esc(t('walkRoute'))}</a>
          ${r.sourceId ? `<a class="btn" href="#/kaynak/${r.sourceId}">${esc(t('personPage'))}</a>` : ''}
        </div>
        <section>${ps.map((p, i) => placeRow(p, `<span class="num">${i + 1}</span>`)).join('')}</section>
      </article>`;
    setSide(ps, { numbered: true, line: true });
    if (desktopMQ.matches) return;
    const token = ++mapToken;
    drawMap(document.getElementById('mini'), ps, { numbered: true, line: true, interactive: false }).then((m) => {
      if (token !== mapToken) { if (m) m.remove(); return; }
      mainMap = m;
    });
  }

  // ── Favoriler ─────────────────────────────────────────────
  function renderFavs() {
    const ps = state.favs.places.map((id) => D.placeById[id]).filter(Boolean);
    const ss = state.favs.sources.map((id) => D.sourceById[id]).filter(Boolean);
    $view.innerHTML = `
      <header class="top"><div><h1 class="h1">${esc(t('favourites'))}</h1><div class="tagline">${esc(t('favSub'))}</div></div>${settingsBtn()}</header>
      ${!ps.length && !ss.length ? `<div class="empty"><b>${esc(t('noFavs'))}</b>${esc(t('noFavsHint'))}</div>` : ''}
      ${ss.length ? `<section class="section"><h2 class="eyebrow">${esc(t('peopleWorks'))}</h2>${ss.map(sourceRow).join('')}</section>` : ''}
      ${ps.length ? `<section class="section"><h2 class="eyebrow">${esc(t('placesH'))}</h2>${ps.map((p) => placeRow(p)).join('')}</section>` : ''}`;
    setSide(uniq(ps.concat(ss.flatMap(placesOf))));
  }

  function renderAbout() {
    const mail = CFG.reportEmail;
    $view.innerHTML = `
      <header class="top">${backBtn()}${settingsBtn()}</header>
      <article class="section about">
        <h1 class="h1">${esc(t('aboutTitle'))}</h1>
        <div class="tagline">${esc(t('tagline'))}</div>
        <div class="about-text">${t('aboutP').map((x) => `<p>${esc(x)}</p>`).join('')}</div>
        <p class="about-note">${esc(t('aboutTest'))}</p>
        <div class="btns">${mail ? `<a class="btn" href="mailto:${esc(mail)}">${esc(t('aboutContact'))}: ${esc(mail)}</a>` : ''}<a class="btn" href="privacy.html">${esc(t('privacy'))}</a></div>
      </article>`;
  }

  // ── Harita ────────────────────────────────────────────────
  // Google Maps anahtarı varsa Google; yoksa ya da yüklenemezse OpenStreetMap (anahtar gerekmez).
  const LF = window.L; // Leaflet
  let mainMap = null, mapToken = 0;
  let gmState = CFG.googleMapsKey ? 'idle' : 'off';
  let gmWaiters = [];
  function loadGoogle() {
    if (gmState === 'ready') return Promise.resolve(true);
    if (gmState === 'off' || gmState === 'failed') return Promise.resolve(false);
    return new Promise((resolve) => {
      gmWaiters.push(resolve);
      if (gmState === 'loading') return;
      gmState = 'loading';
      const done = (ok) => { gmState = ok ? 'ready' : 'failed'; gmWaiters.forEach((r) => r(ok)); gmWaiters = []; };
      window.__acGmReady = () => done(true);
      window.gm_authFailure = () => {
        gmState = 'failed';
        if (location.hash.startsWith('#/harita') || location.hash.startsWith('#/rota/')) route();
      };
      const sc = document.createElement('script');
      sc.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(CFG.googleMapsKey) +
        '&v=weekly&loading=async&libraries=marker&language=' + LANG + '&callback=__acGmReady';
      sc.async = true;
      sc.onerror = () => done(false);
      document.head.appendChild(sc);
    });
  }
  const isDark = () => document.documentElement.dataset.theme === 'dark';
  const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  function popupHTML(p) {
    const who = D.sourcesByPlace[p.id].map((s) => L(s, 'title')).slice(0, 3).join(', ');
    return `<div class="pop-t">${esc(L(p, 'name'))}</div><div class="pop-s">${esc(tl('types', p.type))} · ${esc(cityName(p.city))}${who ? ' · ' + esc(who) : ''}</div><a class="pop-a" href="#/mekan/${p.id}">${esc(t('details'))}</a>`;
  }
  const pinHTML = (p, n) => `<div class="pin">${n != null ? n : svg(p.type)}</div>`;
  function drawLeaflet(el, ps, o) {
    const m = LF.map(el, { zoomControl: false, dragging: o.interactive !== false, scrollWheelZoom: !!o.interactive });
    if (o.interactive) LF.control.zoom({ position: 'bottomright' }).addTo(m);
    // OpenStreetMap standart karoları: anahtar gerekmez. Koyu modda CSS filtresiyle karartılır.
    LF.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(m);
    const markers = ps.map((p, i) => LF.marker([p.lat, p.lng], {
      icon: LF.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14], html: pinHTML(p, o.numbered ? i + 1 : null) }),
      title: L(p, 'name'), alt: L(p, 'name') }).bindPopup(popupHTML(p)).addTo(m));
    if (o.line && ps.length > 1) LF.polyline(ps.map((p) => [p.lat, p.lng]), { color: accent(), weight: 3, dashArray: '6 6' }).addTo(m);
    if (ps.length === 1) m.setView([ps[0].lat, ps[0].lng], 16);
    else if (ps.length) m.fitBounds(LF.latLngBounds(ps.map((p) => [p.lat, p.lng])), { padding: [36, 36], maxZoom: 15 });
    else m.setView([48, 10], 4);
    return { remove: () => m.remove(), openFirst: () => markers[0] && markers[0].openPopup() };
  }
  function drawGoogle(el, ps, o) {
    const g = google.maps;
    const m = new g.Map(el, {
      mapId: CFG.googleMapId || 'DEMO_MAP_ID', colorScheme: isDark() ? 'DARK' : 'LIGHT',
      center: ps[0] ? { lat: ps[0].lat, lng: ps[0].lng } : { lat: 48, lng: 10 }, zoom: ps.length === 1 ? 16 : 4,
      disableDefaultUI: !o.interactive, zoomControl: !!o.interactive, fullscreenControl: false, streetViewControl: false,
      mapTypeControl: false, clickableIcons: false, gestureHandling: o.interactive ? 'greedy' : 'none'
    });
    const info = new g.InfoWindow();
    const openers = ps.map((p, i) => {
      const wrap = document.createElement('div');
      wrap.innerHTML = pinHTML(p, o.numbered ? i + 1 : null);
      const mk = new g.marker.AdvancedMarkerElement({ map: m, position: { lat: p.lat, lng: p.lng }, content: wrap.firstElementChild, title: L(p, 'name') });
      const open = () => { info.setContent(`<div style="font-family:Inter,sans-serif;color:#2A211B">${popupHTML(p)}</div>`); info.open({ map: m, anchor: mk }); };
      mk.addListener('click', open);
      return open;
    });
    if (o.line && ps.length > 1) new g.Polyline({ map: m, path: ps.map((p) => ({ lat: p.lat, lng: p.lng })), strokeColor: accent(), strokeOpacity: 0.85, strokeWeight: 3 });
    if (ps.length > 1) {
      const b = new g.LatLngBounds();
      ps.forEach((p) => b.extend({ lat: p.lat, lng: p.lng }));
      m.fitBounds(b, 40);
      g.event.addListenerOnce(m, 'idle', () => { if (m.getZoom() > 15) m.setZoom(15); });
    }
    return { remove: () => { el.innerHTML = ''; }, openFirst: () => openers[0] && openers[0]() };
  }
  async function drawMap(el, ps, opt) {
    const o = opt || {};
    if (await loadGoogle()) {
      try { return drawGoogle(el, ps, o); } catch (e) { gmState = 'failed'; el.innerHTML = ''; }
    }
    if (!LF) { el.innerHTML = `<div class="empty"><b>${esc(t('mapFail'))}</b>${esc(t('mapFailHint'))}</div>`; return null; }
    return drawLeaflet(el, ps, o);
  }
  function renderMap(params) {
    const srcId = params.get('kaynak'), placeId = params.get('mekan');
    let ps, title = '';
    if (srcId && D.sourceById[srcId]) { ps = placesOf(D.sourceById[srcId]); title = L(D.sourceById[srcId], 'title'); }
    else if (placeId && D.placeById[placeId]) { ps = [D.placeById[placeId]]; title = L(ps[0], 'name'); }
    else if (state.mapCity) ps = D.places.filter((p) => p.city === state.mapCity);
    else ps = D.places.filter((p) => p.region === 'europe');
    $view.innerHTML = `
      <div class="map-page">
        <div id="map" role="region" aria-label="${esc(t('mapRegion'))}"></div>
        <div class="map-over">
          ${title ? `<div class="map-title"><span><b>${esc(title)}</b> · ${esc(t('places', ps.length))}</span><a class="more" href="#/harita">${esc(t('allCities'))}</a></div>` : `
          <div class="chips" role="group" aria-label="${esc(t('city'))}">
            <button class="chip" data-city="" aria-pressed="${!state.mapCity}">${esc(t('europe'))}</button>
            ${cityList().map((x) => `<button class="chip" data-city="${esc(x.c)}" aria-pressed="${state.mapCity === x.c}">${esc(cityName(x.c))}</button>`).join('')}
          </div>`}
        </div>
      </div>`;
    const token = ++mapToken;
    drawMap(document.getElementById('map'), ps, { interactive: true }).then((m) => {
      if (token !== mapToken) { if (m) m.remove(); return; }
      mainMap = m;
      if (m && placeId) m.openFirst();
    });
  }

  function notFound() {
    $view.innerHTML = `<div class="empty" style="padding-top:120px"><b>${esc(t('notFound'))}</b><a href="#/">${esc(t('backHome'))}</a></div>`;
  }

  // ── Yönlendirme ───────────────────────────────────────────
  function route() {
    mapToken++;
    if (mainMap) { mainMap.remove(); mainMap = null; }
    const raw = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = raw.split('?');
    const params = new URLSearchParams(qs || '');
    const parts = path.split('/').filter(Boolean);
    const tab = { harita: 'harita', rotalar: 'rotalar', rota: 'rotalar', favoriler: 'favoriler', hakkinda: 'hakkinda' }[parts[0]] || 'kesfet';
    document.querySelectorAll('.tabbar a[data-tab]').forEach((a) => {
      const on = a.dataset.tab === tab;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.body.classList.toggle('page-map', parts[0] === 'harita');
    side = null;
    switch (parts[0]) {
      case undefined: renderExplore(); break;
      case 'harita': renderMap(params); break;
      case 'rotalar': renderRoutes(); break;
      case 'rota': renderRoute(parts[1]); break;
      case 'favoriler': renderFavs(); break;
      case 'kaynak': renderSource(parts[1]); break;
      case 'mekan': renderPlace(parts[1]); break;
      case 'hakkinda': renderAbout(); break;
      default: notFound();
    }
    if (parts[0] !== 'harita') window.scrollTo(0, 0);
    if (side) updateSide(); else { sideToken++; if (sideMap) { sideMap.remove(); sideMap = null; } }
  }

  // ── Olaylar ───────────────────────────────────────────────
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act],[data-kind],[data-kind-go],[data-fav],[data-city],[data-report]');
    if (!el || el.closest('.sheet-bg')) return;
    if (el.dataset.report) { const [k, id] = el.dataset.report.split(':'); openReport(k, id); return; }
    if (el.dataset.kind) { state.kind = el.dataset.kind; renderExplore(); updateSide(); return; }
    if (el.dataset.kindGo) { state.kind = el.dataset.kindGo; renderExplore(); updateSide(); return; }
    if (el.dataset.city != null) { state.mapCity = el.dataset.city || null; route(); return; }
    if (el.dataset.fav) {
      const [type, id] = el.dataset.fav.split(':');
      toggleFav(type, id);
      const on = isFav(type, id);
      el.classList.toggle('on', on); el.setAttribute('aria-pressed', on);
      return;
    }
    const act = el.dataset.act;
    if (act === 'filters') openFilters();
    if (act === 'settings') openSettings();
    if (act === 'clear') { Object.assign(state, { q: '', kind: 'all', fields: [], cities: [], eras: [], ptypes: [], openOnly: false }); renderExplore(); updateSide(); }
  });
  desktopMQ.addEventListener('change', () => route());
  window.addEventListener('hashchange', () => { document.querySelectorAll('.sheet-bg').forEach((x) => x.remove()); route(); });

  // ── Başlat ────────────────────────────────────────────────
  applyStaticLang();
  loadData().then(route).catch((err) => {
    $view.innerHTML = `<div class="empty" style="padding-top:120px"><b>${esc(t('dataFail'))}</b>${esc(err.message)}<br><br>${esc(t('dataFailHint'))}</div>`;
  });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => { /* yerel ağda https olmadan çalışmayabilir */ });
  }
})();
