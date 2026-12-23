/**
 * GMBSync Embeddable Storefront Review Widget v4.7.0 (Shopify OS 2.0 Zero-ID & Universal Web Ready)
 * Zero external dependencies | Shadow DOM isolated | XSS-hardened | Auto-i18n | Light & Dark Themes | Carousel, Grid, Badge & PDP Strip
 * Features: Editorial & Standard Card Styles, Exact/Relative Dates, Desktop Click-Drag Swipe, Touch Momentum Snap,
 *           Container-Responsive Cards, Responsive Grid Load More, Edge Scrollability Fades, Pill-Dot Markers, Autoplay & Full Drawer
 */
(function () {
  'use strict';
  const D = document;
  const W = window;

  if (W.GMBSyncWidget && typeof W.GMBSyncWidget.init === 'function' && W.GMBSyncWidget.version === '4.7.0') {
    W.GMBSyncWidget.init(D);
    return;
  }

  const API_BASE = 'https://api.gmbsync.com/api/v1/widget/';
  const STYLE_ID = 'gmb-v4-css';
  const ASS = 'adoptedStyleSheets';
  const isFn = (x) => typeof x === 'function';
  const isArr = Array.isArray;
  const isFin = Number.isFinite;
  const lc = (s) => String(s || '').toLowerCase();
  const tr = (s) => String(s || '').trim();
  const ac = (p, c) => p.appendChild(c);
  const gE = (id) => D.getElementById(id);
  const enc = encodeURIComponent;
  const SCRIPT_SRC = (D.currentScript && D.currentScript.src) || '';
  const INFLIGHT = new Map();
  const RES_CACHE = new Map();
  const CANON_CFG = new Map();
  const CLEANUPS = new WeakMap();
  const EXP_META = new WeakMap();
  let CSS_TEXT = '';
  let CSS_SHEET = null;
  let CSS_PROMISE = null;
  let CSS_FAILED = false;
  let CSS_URL_CACHE = '';
  let LAZY_IO = null;

  function resolveCssUrl(scope) {
    if (W.GMBSyncWidgetCss) return String(W.GMBSyncWidgetCss);
    if (CSS_URL_CACHE) return CSS_URL_CACHE;
    const el = (scope && qs(scope, '[data-css-src]')) || qs(D, '[data-css-src]');
    if (el && gd(el, 'css-src')) return (CSS_URL_CACHE = gd(el, 'css-src'));
    if (SCRIPT_SRC) {
      return (CSS_URL_CACHE = SCRIPT_SRC.replace(/(gmbsync-widget|widget(?:\.min)?)\.js(\?.*)?$/, (_, n, q) => n + '.css' + (q || '')));
    }
    return (CSS_URL_CACHE = 'https://gmbsync.com/widget.css');
  }

  function ensureCss(url) {
    if (CSS_SHEET || CSS_TEXT || CSS_FAILED) return Promise.resolve();
    if (CSS_PROMISE) return CSS_PROMISE;
    CSS_PROMISE = fetch(url)
      .then((r) => (r.ok ? r.text() : ''))
      .then((txt) => {
        if (!txt) { CSS_FAILED = true; return; }
        CSS_TEXT = txt;
        if (isFn(CSSStyleSheet) && ASS in D && ASS in ShadowRoot.prototype) {
          try {
            const s = new CSSStyleSheet();
            if (isFn(s.replaceSync)) s.replaceSync(txt);
            CSS_SHEET = s;
          } catch (_) {}
        }
      })
      .catch(() => { CSS_FAILED = true; });
    return CSS_PROMISE;
  }

  function mkStyleLink(url) {
    const lk = ce('link');
    lk.rel = 'stylesheet';
    lk.crossOrigin = 'anonymous';
    lk.href = url;
    return lk;
  }

  function appendFallbackLinkOrStyle(target, attr, url) {
    if (CSS_TEXT) {
      const st = ce('style');
      sa(st, attr, '1');
      st.textContent = CSS_TEXT;
      ac(target, st);
      return;
    }
    if (!url) return;
    const lk = mkStyleLink(url);
    sa(lk, attr, '1');
    ac(target, lk);
  }

  const ga = (el, attr) => el.getAttribute(attr);
  const gd = (el, k) => ga(el, 'data-' + k);
  const sa = (el, attr, val) => el.setAttribute(attr, val);
  const qs = (el, sel) => el.querySelector(sel);
  const qsa = (el, sel) => el.querySelectorAll(sel);
  const on = (el, ev, fn, opt) => el.addEventListener(ev, fn, opt);
  const ce = (tag) => D.createElement(tag);
  const nn = (a, b, c) => (a != null ? a : (b != null ? b : c));
  const setDisp = (el, show) => { if (el) el.style.display = show ? 'flex' : 'none'; };
  const mkBtn = (cls, label, fn) => {
    const b = ce('button');
    b.type = 'button';
    b.className = cls;
    if (label) sa(b, 'aria-label', label);
    if (fn) on(b, 'click', fn);
    return b;
  };
  const aLbl = (s) => ' aria-label="' + escapeHtml(s) + '"';
  const onOnce = (sc, sel, fn) => qsa(sc, sel).forEach((el) => {
    if (ga(el, 'data-gmb-bound') !== '1') { sa(el, 'data-gmb-bound', '1'); fn(el); }
  });
  const btnHtml = (cls, attrs, label) => '<button type="button" class="' + cls + '"' + (attrs ? ' ' + attrs : '') + '>' + label + '</button>';
  const statusLive = (cls, tag) => '<' + (tag || 'p') + ' class="gmb-sr-only ' + cls + '" role="status" aria-live="polite" aria-atomic="true"></' + (tag || 'p') + '>';
  const srcBadge = (g) => (g ? GOOGLE_G_SVG : '<span class="gmb-source-text">Google</span>');
  const svg = (a, b) => '<svg ' + a + ' aria-hidden="true">' + b + '</svg>';
  const chev = (d, sw) => svg('class="gmb-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2.2) + '" stroke-linecap="round" stroke-linejoin="round"', '<path d="' + d + '"/>');

  const GOOGLE_G_SVG = svg('class="gmb-g-icon" viewBox="0 0 24 24"', '<path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9c-.3 1.4-1 2.5-2.2 3.3v2.8h3.6c2.1-1.9 3.3-4.7 3.3-8.1z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8C4 20.5 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.8 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V7.1H2.2C1.4 8.6 1 10.2 1 12s.4 3.5 1.2 4.9l2.9-2.2.7-.6z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.2-3.2C17.5 2.1 15 1 12 1 7.7 1 4 3.5 2.2 7.1l3.7 2.8c.9-2.6 3.3-4.5 6.1-4.5z"/>');
  const VERIFIED_CHECK_SVG = svg('class="gmb-v-icon" viewBox="0 0 20 20" fill="currentColor"', '<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.7-9.3a1 1 0 00-1.4-1.4L9 10.6 7.7 9.3a1 1 0 00-1.4 1.4l2 2a1 1 0 001.4 0l4-4z" clip-rule="evenodd"/>');
  const CHEVRON_LEFT_SVG = chev('M15 19l-7-7 7-7', 2.4);
  const CHEVRON_RIGHT_SVG = chev('M9 5l7 7-7 7', 2.4);
  const ARROW_RIGHT_SVG = chev('M14 5l7 7m0 0l-7 7m7-7H3');
  const CHEVRON_DOWN_SVG = chev('M6 9l6 6 6-6');
  const SPARKLE_SVG = svg('class="gmb-ai-icon" viewBox="0 0 20 20" fill="currentColor"', '<path d="M10 1.5l1.9 5.6L17.5 9l-5.6 1.9L10 16.5l-1.9-5.6L2.5 9l5.6-1.9L10 1.5z"/>');
  const ppSvg = (p) => svg('width="12" height="12" viewBox="0 0 24 24" fill="currentColor"', '<path d="' + (p ? 'M6 4l14 8-14 8z' : 'M6 4h4v16H6zm8 0h4v16h-4z') + '"/>');
  const LANG_RE = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i;
  const validLang = (v) => { const s = String(v || ''); return LANG_RE.test(s) ? s : ''; };
  const INTL_C = new Map();
  const getIntl = (k, mk) => { let f = INTL_C.get(k); if (!f) INTL_C.set(k, (f = mk())); return f; };
  const clearMinH = (el) => { if (el) el.style.minHeight = ''; };
  const mkAiSummary = (txt, t) => txt
    ? '<section class="gmb-ai-summary"' + aLbl(t.aiSummary) + '>' +
        '<div class="gmb-ai-title">' + SPARKLE_SVG + '<span>' + escapeHtml(t.aiSummary) + '</span></div>' +
        '<p class="gmb-ai-text">' + escapeHtml(txt) + '</p>' +
      '</section>'
    : '';

  const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  const escapeHtml = (val) => (val == null ? '' : String(val).replace(/[&<>"']/g, (c) => HTML_ENTITIES[c]));
  const safeUrl = (url) => (typeof url === 'string' && /^https?:\/\//i.test(url.trim()) ? escapeHtml(url.trim()) : '');
  const writeLink = (url, label) => '<a class="gmb-cta-btn" href="' + url + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(label) + '</a>';
  const revDate = (r) => r && (r.published_at_iso || r.published_at || r.review_created_at || r.date || r.created_at || r.relative_time);
  const isTrue = (v) => v === true || v === 1 || v === '1' || v === 'true';
  const fmtName = (raw, fmt) => {
    const s = tr(raw);
    if (!s) return 'Google Reviewer';
    if (fmt !== 'first_only' && fmt !== 'first_initial') return s;
    const p = s.split(/\s+/);
    return fmt === 'first_only' || p.length < 2 ? p[0] : p[0] + ' ' + p[p.length - 1][0].toUpperCase() + '.';
  };
  const hdrBlock = (showG, bizName, showV, avg, stars, countHtml, gap, compact, caption) => {
    const sum = '<div class="gmb-summary-row"><span class="gmb-rating-num">' + avg + '</span>' + stars + '<span>&bull;</span>' + countHtml + '</div>';
    const cap = caption ? '<p class="gmb-caption">' + escapeHtml(caption) + '</p>' : '';
    return '<div class="gmb-flex gmb-mw0" style="gap:' + gap + 'px">' +
      (showG ? '<div class="gmb-header-badge">' + GOOGLE_G_SVG + '</div>' : '') +
      (compact ? (cap ? '<div class="gmb-mw0">' + sum + cap + '</div>' : sum) : '<div class="gmb-mw0"><div class="gmb-title-row"><p class="gmb-biz-title">' + escapeHtml(bizName) + '</p>' + (showV ? VERIFIED_CHECK_SVG : '') + '</div>' + sum + cap + '</div>') +
    '</div>';
  };

  const hexByte = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  function computeAccentTokens(rawHex) {
    const fb = ['#2563eb', '#fff', '#1d4ed8', '#93c5fd'];
    let h = typeof rawHex === 'string' ? rawHex.trim().replace(/^#/, '') : '';
    if (h && h.length < 5) h = h.slice(0, 3).replace(/./g, '$&$&');
    else if (h.length === 8) h = h.slice(0, 6);
    if (!/^[0-9a-f]{6}$/i.test(h)) return fb;
    const base = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    const lin = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const lum = (v) => 0.2126 * lin(v[0]) + 0.7152 * lin(v[1]) + 0.0722 * lin(v[2]);
    const cr = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const l = lum(base);
    const fg = cr(l, 1) >= 4.5 ? '#fff' : (cr(l, 0.0086) >= 4.5 ? '#0f172a' : '#000');
    const adj = (dk) => {
      let c = base.slice();
      for (let s = 0; s < 30 && cr(lum(c), dk ? 0.0212 : 0.956) < 4.65; s++) {
        c = c.map((v, i) => v + ((dk ? 248 + i * 2 : 0) - v) * 0.16);
      }
      return '#' + c.map(hexByte).join('');
    };
    return ['#' + h.toLowerCase(), fg, adj(0), adj(1)];
  }

  function parseBoolAttr(attrVal, fallback) {
    if (attrVal == null || attrVal === '') return fallback;
    const s = String(attrVal).trim();
    return /^(?:false|0|off|no)$/i.test(s) ? false : (/^(?:true|1|on|yes)$/i.test(s) ? true : fallback);
  }

  const prefersReducedMotion = () => Boolean(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const EN_I18N = {
    writeReview: 'Write a Review',
    viewReviews: 'View Reviews',
    reviewsWord: 'reviews',
    googleReviews: 'Google reviews',
    basedOn: 'Based on {n} Google reviews',
    verifiedOnGoogle: 'Verified on Google',
    verified: 'Verified',
    verifiedReview: 'Verified review',
    readMore: 'Read more',
    showLess: 'Show less',
    readReviews: 'Read reviews',
    ownerResponse: 'Owner Response',
    featured: 'Featured',
    viewAllReviews: 'View All Reviews',
    readAllVerified: 'Read {n} verified Google reviews',
    all: 'All',
    noMatches: 'No synced reviews match this filter.',
    starRating: '{s}-star rating on Google',
    verifiedBy: 'Verified by GMBSync',
    slidesLabel: 'Review slides',
    pauseAutoplay: 'Pause review rotation',
    resumeAutoplay: 'Play review rotation',
    closeDrawer: 'Close reviews drawer',
    loadMoreReviews: 'Load more reviews',
    aiSummary: 'AI Review Summary',
    showOriginal: 'Show original',
    showTranslation: 'Show translation',
    prev: 'Previous',
    next: 'Next',
    starsOf5: '{r} out of 5 stars',
    slideOf: 'Slide {i} of {n}'
  };

  function normalizeLangTag(val) {
    const trimmed = typeof val === 'string' ? val.trim() : '';
    return (!trimmed || trimmed.toLowerCase() === 'auto') ? '' : trimmed;
  }

  function sanitizeCustomCss(rawCss) {
    if (typeof rawCss !== 'string' || !rawCss) return '';
    return rawCss
      .slice(0, 10240)
      .replace(/<\s*\/?\s*(?:style|script)[^>]*>|<\s*\/|@import\b[^;]*(;|$)|(?:javascript|behavior|-moz-binding)\s*:|expression\s*\(/gi, '')
      .trim();
  }

  let scopeSeq = 0;
  function scopeCustomCss(css, scopeAttr) {
    if (!css || !scopeAttr) return '';
    const prefix = '[data-gmb-scope="' + scopeAttr + '"] ';
    return css.replace(/([^{}@]+)\{/g, (_, sel) => sel.split(',').map((part) => {
      const s = part.trim();
      return (!s || /^(?:from|to|\d+%)$/i.test(s)) ? s : prefix + s;
    }).join(', ') + '{');
  }

  function getShadowMount(container) {
    if (!container) return null;
    if (container.shadowRoot) return container.shadowRoot;
    try { return container.attachShadow ? container.attachShadow({ mode: 'open' }) : null; } catch (_) { return null; }
  }

  function observeResize(el, fn, useWin) {
    let r = 0;
    const cb = () => { if (!r) r = requestAnimationFrame(() => { r = 0; fn(); }); };
    const cancel = () => { if (r) cancelAnimationFrame(r); r = 0; };
    if (isFn(W.ResizeObserver)) {
      const ro = new ResizeObserver(cb);
      ro.observe(el);
      return () => { cancel(); ro.disconnect(); };
    }
    if (!useWin) return () => {};
    on(W, 'resize', cb);
    return () => { cancel(); W.removeEventListener('resize', cb); };
  }
  const docLang = () => normalizeLangTag(D.documentElement && D.documentElement.lang) || normalizeLangTag(typeof navigator !== 'undefined' && navigator.language);

  function resolveLocale(container, w, isWm) {
    const raw = normalizeLangTag(container && gd(container, 'lang')) || normalizeLangTag(w && w.language) || docLang() || 'en';
    const ai = w && w.i18n;
    const t = { ...EN_I18N, ...ai, ...(w && w.i18n_overrides) };
    if (isWm) t.verifiedBy = (ai && ai.verifiedBy) || EN_I18N.verifiedBy;
    return { locale: raw.replace('_', '-'), t };
  }

  function renderStarsSvg(rating, t) {
    const raw = Number(rating);
    const num = isFin(raw) ? Math.max(0, Math.min(5, raw)) : 5;
    const rounded = Math.round(num);
    let html = '<span class="gmb-stars" role="img"' + aLbl(t.starsOf5.replace('{r}', +num.toFixed(1))) + '>';
    for (let i = 1; i <= 5; i++) {
      html += svg('class="gmb-star ' + (i <= rounded ? 'gmb-star-on' : 'gmb-star-off') + '" viewBox="0 0 20 20"', '<polygon points="10 1.4 12.6 6.7 18.5 7.5 14.2 11.7 15.2 17.5 10 14.7 4.8 17.5 5.8 11.7 1.5 7.5 7.4 6.7"/>');
    }
    return html + '</span>';
  }

  function parseTs(val, isoOnly) {
    if (val == null || val === '') return NaN;
    const norm = (n) => (n < 1e12 ? n * 1000 : n);
    if (typeof val === 'number') return norm(val);
    const raw = String(val).trim();
    if (/^\d+$/.test(raw) && (!isoOnly || (raw.length >= 9 && raw.length <= 13))) return norm(Number(raw));
    if (isoOnly && !/^\d{4}-\d{2}-\d{2}/.test(raw)) return NaN;
    return Date.parse(/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(raw)
      ? raw.replace(/\s+/, 'T') + (/[zZ]|[+-]\d{2}:?\d{2}$/.test(raw) ? '' : 'Z')
      : raw);
  }

  function formatRelativeDate(val, locale, t) {
    const fallbackLabel = (t && t.verifiedReview) || 'Verified review';
    if (!val) return fallbackLabel;
    const ts = parseTs(val, false);
    if (!isFin(ts)) {
      const rawStr = tr(val);
      return rawStr && rawStr.length <= 36 ? rawStr : fallbackLabel;
    }
    const diffDays = Math.max(0, Math.floor((Date.now() - ts) / 86400000));
    const [div, unit] = diffDays >= 365 ? [365, 'year'] : diffDays >= 30 ? [30, 'month'] : diffDays >= 7 ? [7, 'week'] : [1, 'day'];
    const count = -Math.floor(diffDays / div);
    const loc = locale || 'en';
    try {
      return getIntl('r:' + loc, () => new Intl.RelativeTimeFormat(loc, { numeric: 'auto' })).format(count, unit);
    } catch (_) {}
    if (diffDays < 2) return diffDays ? 'Yesterday' : 'Today';
    return -count + ' ' + unit + (count === -1 ? '' : 's') + ' ago';
  }

  function formatExactDate(val, locale, t) {
    const ts = parseTs(val, true);
    const loc = locale || 'en';
    try {
      if (isFin(ts)) return getIntl('d:' + loc, () => new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric' })).format(new Date(ts));
    } catch (_) {}
    return formatRelativeDate(val, locale, t);
  }

  function getInitials(name) {
    const parts = tr(name || 'Customer').split(/\s+/);
    return escapeHtml((parts[1] ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)).toUpperCase());
  }

  function injectHeadStyles() {
    if (gE(STYLE_ID)) return;
    if (CSS_SHEET && ASS in D) {
      try {
        if (!D[ASS].includes(CSS_SHEET)) D[ASS] = [...D[ASS], CSS_SHEET];
        return;
      } catch (_) {}
    }
    if (CSS_TEXT) {
      const style = ce('style');
      style.id = STYLE_ID;
      style.textContent = CSS_TEXT;
      ac(D.head, style);
      return;
    }
    const lk = mkStyleLink(resolveCssUrl(D));
    lk.id = STYLE_ID;
    ac(D.head, lk);
  }

  function injectJsonLd(container, key, loc, reviews, enabled) {
    if (enabled === false || key === 'preview') return;
    const widgetId = container && ga(container, 'data-widget-id');
    const bizLower = lc(tr(loc && (loc.business_name || loc.name)));
    if ([...qsa(D, '#gmbsync-ssr-schema, script.gmbsync-ssr-schema')].some((n) => {
      if (!widgetId) return true;
      try {
        const s = lc(tr((JSON.parse(n.textContent || '{}') || {}).name));
        return !bizLower || (s && s === bizLower);
      } catch (_) { return true; }
    })) return;
    const total = Number(loc && nn(loc.total_reviews, loc.review_count));
    if (!loc || !total) return;
    const schemaId = 'gmbsync-schema-' + String(loc.id || loc.place_id || key).replace(/[^a-zA-Z0-9_-]/g, '');
    if (gE(schemaId)) return;
    const bounds = { bestRating: '5', worstRating: '1' };
    const schemaObj = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: String(loc.business_name || loc.name || 'Verified Business'),
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: Number(nn(loc.average_rating, loc.rating, 5)).toFixed(1),
        reviewCount: total,
        ...bounds
      }
    };
    if (loc.address) schemaObj.address = tr(loc.address);
    if (loc.place_id) schemaObj.sameAs = ['https://www.google.com/maps/place/?q=place_id:' + enc(tr(loc.place_id))];
    if (isArr(reviews) && reviews.length) {
      schemaObj.review = reviews.slice(0, 5).map((r) => {
        const starVal = Math.max(1, Math.min(5, Math.round(Number(r.star_rating) || 5)));
        const revItem = {
          '@type': 'Review',
          author: { '@type': 'Person', name: String(r.reviewer_name || 'Google Reviewer') },
          reviewRating: { '@type': 'Rating', ratingValue: String(starVal), ...bounds },
          reviewBody: String(r.comment || (starVal + '-star rating on Google'))
        };
        const ts = parseTs(revDate(r), false);
        if (isFin(ts)) revItem.datePublished = new Date(ts).toISOString().slice(0, 10);
        return revItem;
      });
    }
    const script = ce('script');
    script.id = schemaId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schemaObj);
    ac(D.head, script);
  }

  const truncText = (str, lim) => (lim > 0 && str.length > lim ? str.slice(0, Math.max(1, lim - 3)).trim() + '\u2026' : str);

  function buildExpandable(tag, cls, textCls, field, raw, limit, t, tr, lang) {
    const disp = tr || raw;
    const isLong = limit > 0 && disp.length > limit;
    const shortVal = isLong ? truncText(disp, limit) : disp;
    const rfAttr = (isLong || tr) ? ' data-rf="' + field + '"' : '';
    const langAttr = lang ? ' lang="' + escapeHtml(lang) + '"' : '';
    return '<' + tag + ' class="' + cls + '"' + rfAttr + '>' +
      '<span class="' + textCls + '"' + langAttr + '>' + escapeHtml(shortVal) + '</span>' +
      (isLong ? btnHtml('gmb-more-btn', 'aria-expanded="false" data-expanded="0"', escapeHtml(t.readMore)) : '') +
      '</' + tag + '>';
  }

  const cardsHtml = (list, opts, offset) => list.map((r, i) => buildCardHtml(r, opts, (offset || 0) + i)).join('');

  function buildCardHtml(rev, opts, idx) {
    const { p: showPhoto, d: showDate, g: showGoogleIcon, v: showVerified, r: showOwnerReplies, t, l: locale, df, nf, tl, at } = opts;
    const dispName = fmtName(rev.reviewer_name, nf);
    const photo = showPhoto ? safeUrl(rev.reviewer_photo_url) : '';
    const initials = getInitials(rev.reviewer_name);
    const avatarHtml = !showPhoto ? '' : (photo
      ? '<img class="gmb-avatar" src="' + photo + '" alt="' + escapeHtml(dispName) + '" loading="lazy" referrerpolicy="no-referrer" data-gmb-initials="' + initials + '">'
      : '<div class="gmb-avatar" aria-hidden="true">' + initials + '</div>');

    const rawComment = String(rev.comment || '').trim();
    const trComment = at ? String(rev.translated_comment || '').trim() : '';
    const hasTrC = Boolean(rawComment && trComment && trComment !== rawComment);
    const activeComment = trComment || rawComment;
    const srcLang = validLang(rev.source_lang);
    const starsVal = Math.max(1, Math.min(5, Math.round(Number(rev.star_rating) || 5)));
    const commentHtml = activeComment
      ? buildExpandable('p', 'gmb-comment', 'gmb-comment-text', 'c', rawComment || trComment, tl, t, hasTrC ? trComment : '', hasTrC ? locale : srcLang)
      : '<p class="gmb-comment gmb-mu gmb-it">' + escapeHtml(t.starRating.replace('{s}', starsVal)) + '</p>';

    const rawReply = String(rev.reply_text || '').trim();
    const trReply = at ? String(rev.translated_reply || '').trim() : '';
    const hasTrR = Boolean(rawReply && trReply && trReply !== rawReply);
    const activeReply = trReply || rawReply;
    const replyHtml = showOwnerReplies && activeReply
      ? '<div class="gmb-reply"><div class="gmb-reply-title">' + escapeHtml(t.ownerResponse) + '</div>' + buildExpandable('div', 'gmb-reply-body', 'gmb-reply-text', 'r', rawReply || trReply, tl ? 150 : 0, t, hasTrR ? trReply : '', hasTrR ? locale : srcLang) + '</div>'
      : '';
    const trToggleHtml = (hasTrC || (showOwnerReplies && hasTrR))
      ? btnHtml('gmb-tr-btn', 'data-orig-on="0"', escapeHtml(t.showOriginal))
      : '';

    const pinHtml = Number(rev.is_pinned) === 1 ? '<span class="gmb-pin">' + escapeHtml(t.featured) + '</span>' : '';
    const dateVal = revDate(rev);
    const formattedDate = df ? formatExactDate(dateVal, locale, t) : formatRelativeDate(dateVal, locale, t);
    const dateLine = showDate ? escapeHtml(formattedDate) : ((showVerified || showGoogleIcon) ? escapeHtml(t.verifiedOnGoogle) : '');
    const metaRowHtml = (dateLine || pinHtml) ? '<div class="gmb-date">' + dateLine + (dateLine && pinHtml ? ' ' : '') + pinHtml + '</div>' : '';

    return '<article class="gmb-card" data-ri="' + (idx || 0) + '">' +
      '<div>' +
        '<div class="gmb-card-top">' +
          '<div class="gmb-reviewer">' +
            avatarHtml +
            '<div class="gmb-mw0">' +
              '<div class="gmb-name-row"><span class="gmb-name">' + escapeHtml(dispName) + '</span>' + (showVerified ? VERIFIED_CHECK_SVG : '') + '</div>' +
              metaRowHtml +
            '</div>' +
          '</div>' +
          srcBadge(showGoogleIcon) +
        '</div>' +
        renderStarsSvg(rev.star_rating, t) +
        commentHtml +
        trToggleHtml +
      '</div>' +
      replyHtml +
    '</article>';
  }

  function wireAvatarFallbacks(scope) {
    onOnce(scope, 'img.gmb-avatar[data-gmb-initials]', (img) => {
      on(img, 'error', () => {
        const div = ce('div');
        div.className = 'gmb-avatar';
        sa(div, 'aria-hidden', 'true');
        div.textContent = ga(img, 'data-gmb-initials') || 'G';
        if (img.parentNode) img.parentNode.replaceChild(div, img);
      });
    });
  }

  function getExpMeta(el, reviews, cardOpts) {
    let m = EXP_META.get(el);
    if (m) return m;
    const card = el.closest('[data-ri]');
    const rev = card && reviews && reviews[Number(ga(card, 'data-ri'))];
    if (!rev) return null;
    const isReply = ga(el, 'data-rf') === 'r';
    const raw = String((isReply ? rev.reply_text : rev.comment) || '').trim();
    const tr = cardOpts && cardOpts.at ? String((isReply ? rev.translated_reply : rev.translated_comment) || '').trim() : '';
    const lim = cardOpts ? (isReply ? (cardOpts.tl ? 150 : 0) : (cardOpts.tl || 0)) : 0;
    const useTr = Boolean(tr && tr !== raw);
    const srcLang = validLang(rev.source_lang);
    m = { orig: raw || tr, tr: useTr ? tr : '', lim, sl: srcLang, tl: (cardOpts && cardOpts.l) || 'en' };
    EXP_META.set(el, m);
    return m;
  }

  const HEX_RE = /^#[0-9a-f]{6}$/i;
  const emitEv = (a, m, st) => {
    try {
      const wid = (m && m.id) || '', ly = (m && m.ly) || '';
      const det = { action: a, type: a === 'widget_view' ? 'loaded' : a, widget_id: wid, layout: ly };
      if (m && m.bn) det.businessName = m.bn;
      if (m && m.rt != null) det.rating = m.rt;
      if (m && m.wl != null) det.white_label = !!m.wl;
      if (st) det.status = st;
      D.dispatchEvent(new CustomEvent('gmbsync:event', { bubbles: true, detail: det }));
      if (isArr(W.dataLayer)) W.dataLayer.push({ event: 'gmbsync_' + a, widget_id: wid, layout: ly });
      if (isFn(W.gtag)) W.gtag('event', 'gmbsync_' + a, { widget_id: wid, layout: ly });
    } catch (_) {}
  };

  function bindMoreBtn(btn, reviews, cardOpts, dict, onToggle) {
    if (ga(btn, 'data-gmb-open-drawer') !== null || ga(btn, 'data-gmb-bound') === '1') return;
    sa(btn, 'data-gmb-bound', '1');
    on(btn, 'click', () => {
      const p = btn.closest('[data-rf]');
      const card = btn.closest('.gmb-card');
      const span = p && qs(p, '.gmb-comment-text, .gmb-reply-text');
      const meta = p && getExpMeta(p, reviews, cardOpts);
      if (!span || !meta) return;
      const trBtn = card && qs(card, '.gmb-tr-btn');
      const origOn = Boolean(trBtn && ga(trBtn, 'data-orig-on') === '1');
      const full = (!origOn && meta.tr) ? meta.tr : meta.orig;
      const expanded = ga(btn, 'data-expanded') === '1';
      span.textContent = expanded ? truncText(full, meta.lim) : full;
      btn.textContent = expanded ? dict.readMore : dict.showLess;
      sa(btn, 'data-expanded', expanded ? '0' : '1');
      sa(btn, 'aria-expanded', String(!expanded));
      if (!expanded && cardOpts && cardOpts.ev) emitEv('read_more', cardOpts.ev);
      if (typeof onToggle === 'function') onToggle(!expanded);
    });
  }

  function wireReadMore(scope, onToggle, t, reviews, cardOpts) {
    const dict = t || EN_I18N;
    qsa(scope, '.gmb-more-btn').forEach((btn) => bindMoreBtn(btn, reviews, cardOpts, dict, onToggle));
    onOnce(scope, '.gmb-tr-btn', (btn) => {
      on(btn, 'click', () => {
        const card = btn.closest('.gmb-card');
        if (!card) return;
        const nextOrig = ga(btn, 'data-orig-on') !== '1';
        qsa(card, '[data-rf]').forEach((el) => {
          const meta = getExpMeta(el, reviews, cardOpts);
          if (!meta || !meta.tr) return;
          const span = qs(el, '.gmb-comment-text, .gmb-reply-text');
          if (!span) return;
          const full = nextOrig ? meta.orig : meta.tr;
          const isLong = meta.lim > 0 && full.length > meta.lim;
          const shortVal = isLong ? truncText(full, meta.lim) : full;
          let more = qs(el, '.gmb-more-btn');
          if (!more && isLong) {
            more = mkBtn('gmb-more-btn', '', null);
            sa(more, 'aria-expanded', 'false');
            sa(more, 'data-expanded', '0');
            more.textContent = dict.readMore;
            el.appendChild(more);
            bindMoreBtn(more, reviews, cardOpts, dict, onToggle);
          }
          if (more) more.style.display = isLong ? '' : 'none';
          const expanded = Boolean(more && isLong && ga(more, 'data-expanded') === '1');
          span.textContent = expanded ? full : shortVal;
          const nextLang = nextOrig ? meta.sl : meta.tl;
          if (nextLang) sa(span, 'lang', nextLang); else span.removeAttribute('lang');
        });
        sa(btn, 'data-orig-on', nextOrig ? '1' : '0');
        btn.textContent = nextOrig ? dict.showTranslation : dict.showOriginal;
        if (cardOpts && cardOpts.ev) emitEv('translate_toggle', cardOpts.ev);
      });
    });
  }

  function wireCarouselEngine(root, cOpts) {
    const stage = qs(root, '.gmb-carousel-stage');
    const track = qs(root, '.gmb-carousel');
    if (!stage || !track) return null;

    const slides = [...qsa(track, '.gmb-slide')];
    if (!slides.length) return null;

    const cl = track.classList;
    const prevBtn = qs(stage, '[data-gmb-prev]');
    const nextBtn = qs(stage, '[data-gmb-next]');
    const markersNav = qs(root, '.gmb-markers');
    const statusEl = qs(root, '.gmb-carousel-status');
    const controlsWrap = qs(stage, '.gmb-carousel-controls');
    const supportsScrollTimeline = W.CSS && CSS.supports && CSS.supports('animation-timeline', 'scroll()');

    let snapStops = [], dots = [], activeStopIdx = 0, settledStopIdx = -1, pendingTargetIdx = -1;
    let cachedMaxScroll = 0, cachedFits = null, cachedPadStart = 0;
    let rafId = 0, layoutRafId = 0, settleTimer = 0, autoplayTimer = 0;
    let userPaused = prefersReducedMotion(), isHovered = false, isFocused = false, hasExpandedCard = false;
    let autoplayBtn = null, drag = null, suppressNextClick = false;
    const t = cOpts.t || EN_I18N;
    const sl = () => track.scrollLeft;

    const computeSnapStops = (lefts) => {
      const stops = [];
      for (let i = 0; i < slides.length; i++) {
        const left = i === 0 ? 0 : Math.max(0, Math.min(cachedMaxScroll, lefts[i] - cachedPadStart));
        if (!stops.length || Math.abs(left - stops[stops.length - 1].left) > 8) stops.push({ slide: slides[i], left: left });
      }
      return stops;
    };

    function updateAutoplayButton() {
      if (!autoplayBtn) return;
      sa(autoplayBtn, 'aria-pressed', String(userPaused));
      sa(autoplayBtn, 'aria-label', userPaused ? t.resumeAutoplay : t.pauseAutoplay);
      autoplayBtn.innerHTML = ppSvg(userPaused);
    }

    function rebuildMarkers(stops) {
      snapStops = stops || snapStops;
      dots = [];
      autoplayBtn = null;
      if (!markersNav) return;
      const showDots = cOpts.sc !== false && snapStops.length > 1;
      const showPause = cOpts.ap && snapStops.length > 1;
      markersNav.innerHTML = '';
      if (!showDots && !showPause) return;
      if (showDots) {
        snapStops.forEach((stop, idx) => {
          const dot = mkBtn('gmb-dot', ga(stop.slide, 'data-marker-name') || t.slideOf.replace('{i}', idx + 1).replace('{n}', snapStops.length), () => scrollToStop(idx));
          sa(dot, 'aria-current', String(idx === activeStopIdx));
          ac(markersNav, dot);
          dots.push(dot);
        });
      }
      if (showPause) {
        autoplayBtn = mkBtn('gmb-autoplay-btn', '', () => {
          userPaused = !userPaused;
          updateAutoplayButton();
          userPaused ? clearInterval(autoplayTimer) : startAutoplay();
        });
        sa(autoplayBtn, 'data-gmb-autoplay-toggle', '1');
        updateAutoplayButton();
        ac(markersNav, autoplayBtn);
      }
    }

    function findNearestStopIdx(scrollPos) {
      let bestIdx = 0, bestDist = Infinity;
      for (let i = 0; i < snapStops.length; i++) {
        const d = Math.abs(snapStops[i].left - scrollPos);
        if (d < bestDist) { bestDist = d; bestIdx = i; }
      }
      return bestIdx;
    }

    function setActiveDot(stopIdx) {
      activeStopIdx = Math.max(0, Math.min(Math.max(0, dots.length - 1), stopIdx));
      dots.forEach((dot, i) => sa(dot, 'aria-current', String(i === activeStopIdx)));
    }

    function syncScrollEdgeHints(scrollLeft) {
      if (supportsScrollTimeline) return;
      cl.toggle('gmb-more-start', !cachedFits && scrollLeft > 6);
      cl.toggle('gmb-more-end', !cachedFits && scrollLeft < cachedMaxScroll - 6);
    }

    function updateLayoutCache() {
      const cs = getComputedStyle(track);
      const pad = parseFloat(cs.scrollPaddingInlineStart || cs.scrollPaddingLeft) || 0;
      const max = Math.max(0, track.scrollWidth - track.clientWidth);
      const fits = max <= 6;
      const pos = sl();
      const lefts = fits ? 0 : slides.map((s) => s.offsetLeft);
      const flipped = cachedFits && !fits;
      cachedPadStart = pad;
      cachedMaxScroll = max;
      cachedFits = fits;
      cl.toggle('gmb-fits', fits);
      if (flipped) {
        layoutRafId = requestAnimationFrame(updateLayoutCache);
        return;
      }
      const next = fits ? [{ slide: slides[0], left: 0 }] : computeSnapStops(lefts);
      if (next.length !== snapStops.length || !dots.length) rebuildMarkers(next);
      else snapStops = next;
      setDisp(controlsWrap, !fits && cOpts.sc !== false);
      setDisp(markersNav, !fits && next.length > 1 && (cOpts.sc !== false || cOpts.ap));
      syncScrollEdgeHints(pos);
      if (settledStopIdx < 0) setActiveDot(settledStopIdx = findNearestStopIdx(pos));
    }

    function onScrollSettled(silent) {
      pendingTargetIdx = -1;
      const pos = sl();
      const stopIdx = findNearestStopIdx(pos);
      setActiveDot(stopIdx);
      syncScrollEdgeHints(pos);
      if (!silent && statusEl && stopIdx !== settledStopIdx) {
        statusEl.textContent = t.slideOf.replace('{i}', stopIdx + 1).replace('{n}', snapStops.length);
      }
      settledStopIdx = stopIdx;
    }

    function scrollToStop(idx) {
      const stop = snapStops[idx];
      if (!stop) return;
      pendingTargetIdx = idx;
      setActiveDot(idx);
      const useSmooth = !D.hidden && !prefersReducedMotion();
      track.scrollTo({ left: stop.left, behavior: useSmooth ? 'smooth' : 'auto' });
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => onScrollSettled(false), useSmooth ? 420 : 50);
    }

    function stepByDirection(dir) {
      if (cachedMaxScroll <= 4 || snapStops.length <= 1) return;
      const pos = sl();
      const cur = pendingTargetIdx >= 0 ? pendingTargetIdx : findNearestStopIdx(pos);
      const last = snapStops.length - 1;
      let nextIdx = cur + dir;
      if (nextIdx > last || (dir > 0 && pendingTargetIdx < 0 && pos >= cachedMaxScroll - 8)) nextIdx = 0;
      else if (nextIdx < 0 || (dir < 0 && pendingTargetIdx < 0 && pos <= 8)) nextIdx = last;
      scrollToStop(nextIdx);
    }

    if (prevBtn) on(prevBtn, 'click', () => stepByDirection(-1));
    if (nextBtn) on(nextBtn, 'click', () => stepByDirection(1));

    on(track, 'scroll', () => {
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          const pos = sl();
          if (pendingTargetIdx < 0) setActiveDot(findNearestStopIdx(pos));
          syncScrollEdgeHints(pos);
        });
      }
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => onScrollSettled(false), 140);
    }, { passive: true });

    on(track, 'pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || cachedFits || e.target.closest('button, a, input, textarea, select')) return;
      suppressNextClick = false;
      pendingTargetIdx = -1;
      drag = { id: e.pointerId, sx: e.clientX, lx: e.clientX, lt: Date.now(), vx: 0, sl: sl(), on: false };
    });

    on(track, 'pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.sx;
      if (!drag.on && Math.abs(dx) > 6) {
        drag.on = suppressNextClick = true;
        cl.add('gmb-dragging');
        try { track.setPointerCapture(e.pointerId); } catch (_) {}
      }
      if (drag.on) {
        e.preventDefault();
        const now = Date.now();
        drag.vx = (e.clientX - drag.lx) / Math.max(1, now - drag.lt);
        drag.lx = e.clientX;
        drag.lt = now;
        track.scrollLeft = drag.sl - dx;
      }
    });

    const finishDrag = (e) => {
      if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return;
      const d = drag;
      drag = null;
      if (d.on) {
        try { track.releasePointerCapture(d.id); } catch (_) {}
        cl.remove('gmb-dragging');
        scrollToStop(findNearestStopIdx(sl() - d.vx * 165));
        setTimeout(() => { suppressNextClick = false; }, 80);
      }
    };

    on(track, 'pointerup', finishDrag);
    on(track, 'pointercancel', finishDrag);
    on(track, 'click', (e) => {
      if (suppressNextClick) { e.preventDefault(); e.stopPropagation(); suppressNextClick = false; }
    }, true);

    on(root, 'pointerenter', () => { isHovered = true; });
    on(root, 'pointerleave', () => { isHovered = false; });
    on(root, 'focusin', () => { isFocused = true; });
    on(root, 'focusout', (e) => { if (!root.contains(e.relatedTarget)) isFocused = false; });

    function startAutoplay() {
      clearInterval(autoplayTimer);
      if (!cOpts.ap || userPaused || slides.length < 2) return;
      autoplayTimer = setInterval(() => {
        if (!userPaused && !isHovered && !isFocused && !(drag && drag.on) && !hasExpandedCard && !D.hidden && !prefersReducedMotion() && !cachedFits) {
          stepByDirection(1);
        }
      }, Math.min(15000, Math.max(2200, Number(cOpts.as) || 4500)));
    }

    const unobserve = observeResize(track, updateLayoutCache, true);
    if (!isFn(W.ResizeObserver)) layoutRafId = requestAnimationFrame(updateLayoutCache);

    startAutoplay();

    return {
      setHasExpanded: (val) => { hasExpandedCard = Boolean(val); },
      destroy: () => {
        clearInterval(autoplayTimer);
        clearTimeout(settleTimer);
        if (rafId) cancelAnimationFrame(rafId);
        if (layoutRafId) cancelAnimationFrame(layoutRafId);
        unobserve();
      }
    };
  }

  function optInt(raw) {
    if (raw == null || String(raw).trim() === '') return null;
    const n = parseInt(String(raw).trim(), 10);
    return Number.isFinite(n) ? Math.min(50, Math.max(0, n)) : null;
  }

  function wireGridPagination(root, container, reviews, cardOpts, gridOpts) {
    const gridEl = qs(root, '.gmb-grid,.gmb-masonry,.gmb-list');
    const actionsEl = qs(root, '.gmb-grid-actions');
    const statusEl = qs(root, '.gmb-grid-status');
    if (!gridEl || !actionsEl || !Array.isArray(reviews)) return null;

    const isGridLayout = gridEl.classList.contains('gmb-grid');
    const { d: desktopInitial, m: mobileInitial, t } = gridOpts;
    let visibleCount = gridOpts.v, userInteracted = false;

    const getCurrentInitial = () => ((container.clientWidth || W.innerWidth || 1024) < 640 ? mobileInitial : desktopInitial);

    function applyVisible(nextCount, announce) {
      if (nextCount > visibleCount) {
        gridEl.insertAdjacentHTML('beforeend', cardsHtml(reviews.slice(visibleCount, nextCount), cardOpts, visibleCount));
        wireAvatarFallbacks(gridEl);
        wireReadMore(gridEl, null, t, reviews, cardOpts);
      } else {
        while (gridEl.children.length > nextCount) gridEl.lastElementChild.remove();
      }
      visibleCount = nextCount;
      if (isGridLayout) gridEl.classList.toggle('gmb-grid-even', visibleCount === 2 || visibleCount === 4);
      if (announce && statusEl) statusEl.textContent = visibleCount + ' / ' + reviews.length;
      renderActions();
    }

    let btn, mode;
    function renderActions() {
      const cur = getCurrentInitial(), rem = Math.max(0, reviews.length - visibleCount);
      mode = rem > 0 ? 1 : (userInteracted && cur > 0 && reviews.length > cur ? 2 : 0);
      setDisp(actionsEl, mode);
      if (!mode) return;
      if (!btn) {
        btn = mkBtn('', '', () => {
          const isMore = mode === 1;
          userInteracted = isMore;
          const init = getCurrentInitial();
          applyVisible(isMore ? Math.min(reviews.length, visibleCount + Math.max(1, init || 6)) : ((init > 0 && reviews.length > init) ? init : reviews.length), 1);
          if (!isMore && root.getBoundingClientRect().top < 0) root.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
        });
        actionsEl.appendChild(btn);
      }
      btn.className = 'gmb-load-more-btn' + (mode === 2 ? ' gmb-load-less-btn' : '');
      btn.innerHTML = mode === 1 ? '<span>' + escapeHtml(t.loadMoreReviews) + ' (' + rem + ')</span>' + CHEVRON_DOWN_SVG : '<span>' + escapeHtml(t.showLess) + '</span>';
    }

    renderActions();

    const destroyRo = desktopInitial !== mobileInitial ? observeResize(container, () => {
      if (userInteracted) return;
      const nextInit = getCurrentInitial();
      const nextVisible = (nextInit > 0 && reviews.length > nextInit) ? nextInit : reviews.length;
      if (nextVisible !== visibleCount) applyVisible(nextVisible, false);
    }) : () => {};

    return { destroy: destroyRo };
  }

  function wireInteractions(root, container, data, cardOpts, carouselOpts, gridOpts) {
    wireAvatarFallbacks(root);
    const engine = wireCarouselEngine(root, carouselOpts || {});
    const gridEngine = gridOpts ? wireGridPagination(root, container, data.reviews || [], cardOpts, gridOpts) : null;

    wireReadMore(root, () => {
      if (engine) engine.setHasExpanded(Boolean(qs(root, '.gmb-more-btn[data-expanded="1"]')));
    }, cardOpts.t, data.reviews || [], cardOpts);

    const setMqPaused = (wrap, paused) => {
      wrap.classList.toggle('gmb-mq-paused', paused);
      const tb = qs(wrap, '[data-gmb-mq-toggle]');
      if (tb) {
        sa(tb, 'aria-pressed', String(paused));
        sa(tb, 'aria-label', paused ? cardOpts.t.resumeAutoplay : cardOpts.t.pauseAutoplay);
        tb.innerHTML = ppSvg(paused);
      }
    };
    onOnce(root, '[data-gmb-mq-toggle]', (btn) => on(btn, 'click', () => {
      const wrap = btn.closest('.gmb-mq-wrap');
      if (wrap) setMqPaused(wrap, !wrap.classList.contains('gmb-mq-paused'));
    }));
    onOnce(root, '[data-gmb-mq-step]', (btn) => on(btn, 'click', () => {
      const wrap = btn.closest('.gmb-mq-wrap');
      const mq = wrap && qs(wrap, '.gmb-mq');
      if (mq) {
        setMqPaused(wrap, true);
        mq.scrollBy({ left: Number(ga(btn, 'data-gmb-mq-step')) * 336, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
    }));

    onOnce(root, 'a.gmb-cta-btn,a.gmb-badge', (lnk) => on(lnk, 'click', () => {
      if (cardOpts && cardOpts.ev) emitEv('write_review_click', cardOpts.ev);
    }));

    onOnce(root, '[data-gmb-open-drawer]', (trigger) => {
      const open = () => {
        if (cardOpts && cardOpts.ev) emitEv('drawer_open', cardOpts.ev);
        openReviewsDrawer(root, data, cardOpts, trigger);
      };
      on(trigger, 'click', open);
      if (trigger.tagName !== 'BUTTON' && trigger.tagName !== 'A') {
        on(trigger, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      }
    });

    if (engine && gridEngine) return { destroy: () => { engine.destroy(); gridEngine.destroy(); } };
    return engine || gridEngine;
  }

  const locMeta = (l, fallbackCount, fallbackBiz) => ({
    bizName: (l && (l.business_name || l.name)) || fallbackBiz,
    avgNum: Number(nn(l && l.average_rating, l && l.rating, 5)),
    totalNum: Number(nn(l && l.total_reviews, l && l.review_count, fallbackCount) || 0),
    writeUrl: safeUrl(l && l.write_review_url)
  });

  function openReviewsDrawer(root, data, cardOpts, triggerEl) {
    injectHeadStyles();
    let backdrop = gE('gmb-dr');
    if (backdrop) backdrop.remove();

    const prevFocus = triggerEl || D.activeElement;
    const reviews = isArr(data.reviews) ? data.reviews : [];
    const { bizName, avgNum, totalNum, writeUrl } = locMeta(data.location, reviews.length, 'Google Reviews');
    const t = cardOpts.t, locale = cardOpts.l || 'en';

    backdrop = ce('div');
    backdrop.id = 'gmb-dr';
    backdrop.className = 'gmb-root gmb-drawer-backdrop ' +
      [...root.classList].filter((c) => /^gmb-(dark|auto|editorial|radius-|f-|ts-|bs-)/.test(c)).join(' ');
    backdrop.style.cssText = root.style.cssText;

    const renderList = (list) => (list.length
      ? cardsHtml(list, cardOpts)
      : '<div class="gmb-mu gmb-tc gmb-dr-e">' + escapeHtml(t.noMatches) + '</div>');

    backdrop.innerHTML =
      '<div class="gmb-drawer" role="dialog" aria-modal="true"' + aLbl(bizName + ' ' + t.googleReviews) + '>' +
        '<div class="gmb-flex gmb-sb" style="gap:12px">' +
          hdrBlock(cardOpts.g, bizName, cardOpts.v, avgNum.toFixed(1), renderStarsSvg(avgNum, t), '<span>(' + escapeHtml(totalNum.toLocaleString(locale) + ' ' + t.reviewsWord) + ')</span>', 10) +
          btnHtml('gmb-nav-btn', 'data-gmb-close-drawer' + aLbl(t.closeDrawer), '&times;') +
        '</div>' +
        mkAiSummary(cardOpts.ai, t) +
        '<div class="gmb-flex gmb-sb gmb-g8w">' +
          '<div class="gmb-drawer-filters" role="group"' + aLbl(t.googleReviews) + '>' +
            [0, 5, 4, 3, 2, 1].map((s) => btnHtml('gmb-filter-pill', 'data-drawer-star="' + s + '" aria-pressed="' + (s === 0) + '"', s ? s + ' \u2605' : escapeHtml(t.all) + ' (' + reviews.length + ')')).join('') +
          '</div>' +
          (cardOpts.w && writeUrl ? writeLink(writeUrl, t.writeReview) : '') +
        '</div>' +
        statusLive('gmb-drawer-status', 'div') +
        '<div class="gmb-drawer-list gmb-col">' + renderList(reviews) + '</div>' +
      '</div>';

    const inerted = [];
    for (const child of D.body.children) {
      if (child !== backdrop && !child.inert) { child.inert = true; inerted.push(child); }
    }
    ac(D.body, backdrop);

    const drawerEl = qs(backdrop, '.gmb-drawer');
    const closeDrawer = () => {
      backdrop.classList.remove('gmb-open');
      D.removeEventListener('keydown', onKeyDown, true);
      for (const el of inerted) el.inert = false;
      backdrop.remove();
      if (prevFocus && isFn(prevFocus.focus) && prevFocus.isConnected) prevFocus.focus();
    };

    function onKeyDown(e) {
      if (e.key === 'Escape') { e.preventDefault(); closeDrawer(); return; }
      if (e.key === 'Tab' && drawerEl) {
        const focusables = [...qsa(drawerEl, 'a[href],button')].filter((el) => el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0], last = focusables[focusables.length - 1];
        const edge = e.shiftKey ? first : last, wrap = e.shiftKey ? last : first;
        if (D.activeElement === edge || !drawerEl.contains(D.activeElement)) { e.preventDefault(); wrap.focus(); }
      }
    }
    D.addEventListener('keydown', onKeyDown, true);

    on(backdrop, 'click', (e) => { if (e.target === backdrop || e.target.closest('[data-gmb-close-drawer]')) closeDrawer(); });

    const listEl = qs(backdrop, '.gmb-drawer-list');
    const drawerStatusEl = qs(backdrop, '.gmb-drawer-status');
    const starBtns = qsa(backdrop, '[data-drawer-star]');
    const wireCards = (el, list) => { wireAvatarFallbacks(el); wireReadMore(el, null, t, list, cardOpts); };
    starBtns.forEach((pill) => {
      on(pill, 'click', () => {
        const star = Number(ga(pill, 'data-drawer-star')) || 0;
        starBtns.forEach((p) => sa(p, 'aria-pressed', String(p === pill)));
        const list = star ? reviews.filter((r) => Number(r.star_rating || 5) === star) : reviews;
        if (listEl) {
          listEl.innerHTML = renderList(list);
          wireCards(listEl, list);
        }
        if (drawerStatusEl) {
          drawerStatusEl.textContent = list.length + ' / ' + reviews.length + (star ? ' (' + star + '\u2605)' : '');
        }
      });
    });

    wireCards(backdrop, reviews);
    backdrop.classList.add('gmb-open');
    const closeBtn = qs(backdrop, '[data-gmb-close-drawer]');
    if (closeBtn) closeBtn.focus();
  }

  function mountIntoContainer(container, root, customCss) {
    container.innerHTML = '';
    const cssUrl = resolveCssUrl(container);
    const shadow = getShadowMount(container);
    const appendStyle = (target, attr, css) => {
      const s = ce('style');
      sa(s, attr, '1');
      s.textContent = css;
      ac(target, s);
    };
    if (shadow) {
      shadow.innerHTML = '';
      if (CSS_SHEET && ASS in shadow) shadow[ASS] = [CSS_SHEET];
      else appendFallbackLinkOrStyle(shadow, 'data-gmb-base', cssUrl);
      if (customCss) appendStyle(shadow, 'data-gmb-custom-css', customCss);
      ac(shadow, root);
      return;
    }
    injectHeadStyles();
    if (customCss) {
      let scopeAttr = ga(container, 'data-gmb-scope');
      if (!scopeAttr) {
        scopeAttr = 'gmb-s-' + (++scopeSeq);
        sa(container, 'data-gmb-scope', scopeAttr);
      }
      appendStyle(container, 'data-gmb-custom-css', scopeCustomCss(customCss, scopeAttr));
    }
    ac(container, root);
  }

  function renderThemeEditorPlaceholder(container) {
    ensureCss(resolveCssUrl(container)).then(() => {
      const root = ce('div');
      root.className = 'gmb-root';
      root.innerHTML =
        '<div class="gmb-setup-card"><div class="gmb-flex" style="gap:12px">' +
        '<div class="gmb-header-badge">' + GOOGLE_G_SVG + '</div>' +
        '<div><p class="gmb-biz-title">GMBSync Google Reviews</p>' +
        '<div class="gmb-summary-row">Open GMBSync in Shopify Admin to connect your Google Business Profile.</div>' +
        '</div></div></div>';
      mountIntoContainer(container, root, '');
    });
  }

  function filterAndSortReviews(rawList, container, w, isWm) {
    let list = isArr(rawList) ? rawList.slice() : [];
    const minAttr = gd(container, 'min-stars');
    if (!isWm && minAttr != null && minAttr !== '') {
      const m = Number(minAttr);
      if (isFin(m) && m >= 1 && m <= 5) list = list.filter((r) => Number(r.star_rating || 5) >= m);
    }
    if (parseBoolAttr(gd(container, 'hide-textless'), isTrue(w.hide_textless))) {
      list = list.filter((r) => tr(r.comment).length > 0);
    }
    const ft = (raw, inc) => {
      const terms = String(raw || '').split(',').map((s) => lc(tr(s))).filter(Boolean);
      if (terms.length) list = list.filter((r) => {
        const hay = lc(String(r.comment || '') + (inc ? ' ' + String(r.reviewer_name || '') : ''));
        return inc === terms.some((t) => hay.includes(t));
      });
    };
    ft(gd(container, 'include-keywords') || gd(container, 'keyword') || w.include_keywords, true);
    ft(gd(container, 'exclude-keywords') || w.exclude_keywords, false);
    const sm = lc(tr(gd(container, 'sort') || w.sort_by));
    if (sm === 'random') {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    } else if (/^(newest|highest|pinned_newest)$/.test(sm)) {
      list = list.map((r, idx) => ({ r, idx, ts: parseTs(revDate(r), true) || 0 }))
        .sort((a, b) => {
          const p = sm === 'pinned_newest' ? (Number(b.r.is_pinned) === 1 ? 1 : 0) - (Number(a.r.is_pinned) === 1 ? 1 : 0) : 0;
          const s = !p && sm === 'highest' ? (Number(b.r.star_rating) || 0) - (Number(a.r.star_rating) || 0) : 0;
          return p || s || (b.ts !== a.ts ? b.ts - a.ts : a.idx - b.idx);
        })
        .map((x) => x.r);
    }
    const maxAttr = gd(container, 'max-reviews');
    const maxVal = Number(maxAttr != null && maxAttr !== '' ? maxAttr : w.max_reviews);
    return isFin(maxVal) && maxVal > 0 ? list.slice(0, Math.min(50, Math.floor(maxVal))) : list;
  }

  function renderWidget(container, key, data) {
    if (!container) return;
    const prevCleanup = CLEANUPS.get(container);
    if (prevCleanup && isFn(prevCleanup.destroy)) prevCleanup.destroy();

    if (!CSS_SHEET && !CSS_TEXT && !CSS_FAILED) {
      ensureCss(resolveCssUrl(container)).then(() => renderWidget(container, key, data));
      return;
    }
    const w = data.widget || {};
    const loc = data.location || {};
    const isWatermarked = Boolean(w.is_watermarked === true || data.watermark === true);
    const rawReviews = isArr(data.reviews) ? data.reviews : [];
    const reviews = filterAndSortReviews(rawReviews, container, w, isWatermarked);
    const filteredData = { ...data, reviews };

    const attrStr = (k, apiVal, def) => lc(gd(container, k) || apiVal || def);
    const flag = (k, apiVal) => parseBoolAttr(gd(container, k), apiVal !== false);
    const layout = attrStr('layout', w.layout_type || w.type, 'carousel');
    const theme = attrStr('theme', w.theme);
    const accent = isWatermarked ? w.accent_color : (gd(container, 'accent') || w.accent_color);
    const position = lc(tr(gd(container, 'position') || w.floating_position));
    const cornerStyle = attrStr('radius', w.corner_style);
    const headerStyle = attrStr('header', w.header_style);
    const isEditorial = attrStr('card-style', w.card_style) === 'editorial';
    const isExactDate = attrStr('date-format', w.date_format) === 'exact';
    const { locale, t } = resolveLocale(container, w, isWatermarked);

    const autoplay = flag('autoplay', w.autoplay);
    const autoplaySpeed = Number(gd(container, 'autoplay-speed') || w.autoplay_speed || 4500);
    const showControls = flag('controls', w.show_controls);

    const { bizName, avgNum: avgVal, totalNum: totalCount, writeUrl } = locMeta(loc, reviews.length, t.verifiedOnGoogle);
    const hdrTitle = tr(w.custom_title) || bizName;
    const hdrCaption = tr(w.custom_caption);
    const rawTL = w.review_text_length;
    const textLimit = rawTL != null && rawTL !== '' && Number(rawTL) === 0 ? 0 : (Number(rawTL) > 0 ? Math.floor(Number(rawTL)) : 175);
    const rawSummary = data.ai_summary || w.ai_summary;
    const summaryText = isTrue(w.show_ai_summary) && typeof rawSummary === 'string' ? tr(rawSummary) : '';
    const avg = avgVal.toFixed(1);
    const starsHtml = renderStarsSvg(avgVal, t);

    const sf = (k, apiVal) => flag('show-' + k, apiVal);
    const showGoogleIcon = sf('google-icon', w.show_google_icon);
    const swc = w.show_write_review_cta;
    const showWriteReviewCta = parseBoolAttr(gd(container, 'show-write-review'), swc !== false && swc !== 0 && swc !== '0');
    const customCss = sanitizeCustomCss(w.custom_css || data.custom_css || '');
    const evMeta = {
      id: w.id || key || '',
      ly: layout,
      bn: bizName,
      rt: Number(avg),
      wl: Boolean(w.white_label === true || data.white_label === true || !isWatermarked)
    };
    const cardOpts = {
      p: sf('reviewer-photo', w.show_reviewer_photo),
      d: sf('date', w.show_date),
      g: showGoogleIcon,
      v: sf('verified-badge', w.show_verified_badge),
      r: sf('owner-replies', w.show_owner_replies),
      w: showWriteReviewCta,
      df: isExactDate,
      nf: String(w.reviewer_name_format || 'full').trim().toLowerCase(),
      tl: textLimit,
      at: isTrue(w.auto_translate_reviews),
      ai: summaryText,
      t,
      l: locale,
      ev: evMeta
    };

    const carouselOpts = { ap: autoplay, as: autoplaySpeed, sc: showControls, t };
    let gridOpts = null;

    injectJsonLd(container, key, loc, rawReviews, w.enable_rich_snippet !== false);

    const pick = (v, re, p) => (re.test(v) ? ' gmb-' + p + v : '');
    const wmAttr = (k, v, d) => (isWatermarked ? d : attrStr(k, v, d));
    const fontFam = wmAttr('font', w.font_family, 'inherit');
    const titleSz = wmAttr('title-size', w.title_size, 'md');
    const bodySz = wmAttr('body-size', w.body_size, 'md');
    const hideMobile = parseBoolAttr(gd(container, 'hide-mobile'), isTrue(w.hide_mobile));
    const badgeClick = attrStr('badge-click', w.badge_click, 'drawer');
    const root = ce('div');
    let rootClasses = 'gmb-root' + pick(theme, /^(dark|auto)$/, '') +
      (isEditorial ? ' gmb-editorial' : '') +
      (headerStyle === 'hidden' ? ' gmb-header-hidden' : '') +
      pick(cornerStyle, /^(soft|sharp)$/, 'radius-') +
      pick(fontFam, /^(system|serif|mono)$/, 'f-') +
      pick(titleSz, /^(sm|lg)$/, 'ts-') +
      pick(bodySz, /^(sm|lg)$/, 'bs-') +
      (hideMobile ? ' gmb-hide-m' : '') +
      (layout === 'badge' ? pick(position, /^bottom-(left|right)$/, 'floating-') : '');
    const at = computeAccentTokens(accent);
    let styleVars = '--gmb-accent:' + at[0] + ';--gmb-accent-fg:' + at[1] + ';--gmb-accent-ink-l:' + at[2] + ';--gmb-accent-ink-d:' + at[3];
    if (!isWatermarked) {
      if (theme !== 'auto') {
        const cBg = String(gd(container, 'card-bg') || w.card_bg_color || '').trim();
        const cTx = String(gd(container, 'text-color') || w.text_color || '').trim();
        if (HEX_RE.test(cBg)) styleVars += ';--gmb-bg:' + cBg;
        if (HEX_RE.test(cTx)) styleVars += ';--gmb-text:' + cTx;
      }
      const cSt = String(gd(container, 'star-color') || w.star_color || '').trim();
      if (HEX_RE.test(cSt)) styleVars += ';--gmb-star:' + cSt;
    }
    root.className = rootClasses;
    root.style.cssText = styleVars;

    const countStr = totalCount.toLocaleString(locale);
    const gReviewsLabel = totalCount > 0 ? countStr + ' ' + t.googleReviews : t.verifiedOnGoogle;
    const watermarkHtml = isWatermarked
      ? '<div class="gmb-watermark' + (layout === 'badge' ? ' gmb-tc gmb-mt4' : '') + '"><a href="https://gmbsync.com/" target="_blank" rel="noopener">' + escapeHtml(t.verifiedBy) + '</a></div>'
      : '';

    if (layout === 'badge') {
      const bInner = (showGoogleIcon ? GOOGLE_G_SVG : '') +
        '<div>' +
          '<div class="gmb-flex" style="gap:6px"><span class="gmb-rating-num">' + avg + '</span>' + starsHtml + '</div>' +
          '<div class="gmb-mu gmb-b-sub">' + escapeHtml(totalCount > 0 ? t.basedOn.replace('{n}', countStr) : t.verifiedOnGoogle) + '</div>' +
        '</div>' +
        '<span class="gmb-sr-only"> \u2014 ' + escapeHtml(t.viewAllReviews) + '</span>';
      root.innerHTML = (badgeClick === 'google' && writeUrl
        ? '<a class="gmb-badge" href="' + writeUrl + '" target="_blank" rel="noopener noreferrer">' + bInner + '</a>'
        : btnHtml('gmb-badge', 'data-gmb-open-drawer', bInner)) + watermarkHtml;
    } else if (layout === 'strip') {
      root.innerHTML =
        '<div class="gmb-strip">' +
          '<div class="gmb-strip-left">' +
            srcBadge(showGoogleIcon) +
            '<span class="gmb-rating-num">' + avg + ' / 5</span>' + starsHtml +
            '<span class="gmb-mu gmb-fs125">' + escapeHtml(gReviewsLabel) + '</span>' +
            (cardOpts.v ? '<span class="gmb-verified">&#10003; ' + escapeHtml(t.verified) + '</span>' : '') +
          '</div>' +
          btnHtml('gmb-more-btn', 'data-gmb-open-drawer style="margin:0"', escapeHtml(t.readReviews) + ' &rarr;') +
        '</div>' + watermarkHtml;
    } else {
      const isTicker = layout === 'ticker';
      const isMulti = layout === 'grid' || layout === 'masonry' || layout === 'list';
      const isCarousel = !isMulti && !isTicker;
      const writeBtn = showWriteReviewCta
        ? (writeUrl ? writeLink(writeUrl, t.writeReview) : btnHtml('gmb-cta-btn', 'data-gmb-open-drawer', escapeHtml(t.viewReviews)))
        : '';
      const countLabel = totalCount > 0
        ? btnHtml('gmb-count-btn', 'data-gmb-open-drawer', escapeHtml(gReviewsLabel))
        : '<span>' + escapeHtml(t.verifiedOnGoogle) + '</span>';
      const isCompact = headerStyle === 'compact';
      const headerHtml = headerStyle === 'hidden' ? '' :
        '<div class="gmb-header' + (isCompact ? ' gmb-header-compact' : '') + '">' +
          hdrBlock(showGoogleIcon, hdrTitle, cardOpts.v, avg, starsHtml, countLabel, 13, isCompact, hdrCaption) +
          (writeBtn ? '<div class="gmb-header-actions">' + writeBtn + '</div>' : '') +
        '</div>';
      const summaryHtml = mkAiSummary(summaryText, t);

      let bodyHtml = '';
      if (!reviews.length) {
        bodyHtml = rawReviews.length ? '<p class="gmb-comment gmb-tc gmb-mu gmb-p18">' + escapeHtml(t.noMatches) + '</p>' : '';
      } else if (isTicker) {
        const mqHtml = cardsHtml(reviews, cardOpts);
        bodyHtml = '<section class="gmb-mq-wrap"' + aLbl(bizName) + '>' +
          '<div class="gmb-mq-ctrl">' +
            btnHtml('gmb-autoplay-btn gmb-mq-step', 'data-gmb-mq-step="-1"' + aLbl(t.prev), CHEVRON_LEFT_SVG) +
            btnHtml('gmb-autoplay-btn gmb-mq-step', 'data-gmb-mq-step="1"' + aLbl(t.next), CHEVRON_RIGHT_SVG) +
            btnHtml('gmb-autoplay-btn gmb-mq-btn', 'data-gmb-mq-toggle aria-pressed="false"' + aLbl(t.pauseAutoplay), ppSvg(0)) +
          '</div>' +
          '<div class="gmb-mq" tabindex="0" role="region"' + aLbl(t.slidesLabel) + ' style="--gmb-mq-dur:' + Math.max(20, reviews.length * 6) + 's">' +
            '<div class="gmb-mq-track">' + mqHtml + '</div>' +
            '<div class="gmb-mq-track" aria-hidden="true" inert>' + mqHtml + '</div>' +
          '</div></section>';
      } else if (isCarousel) {
        const includeEndCard = reviews.length >= 3 && (totalCount > reviews.length || reviews.length >= 6);
        const totalSlides = reviews.length + (includeEndCard ? 1 : 0);
        const wrapSlide = (lbl, marker, inner) => '<div class="gmb-slide" role="group" aria-roledescription="slide"' + aLbl(lbl) + ' data-marker-name="' + escapeHtml(marker) + '">' + inner + '</div>';
        const slidesHtml = reviews.map((r, i) => wrapSlide((i + 1) + ' / ' + totalSlides, fmtName(r.reviewer_name, cardOpts.nf) || ('#' + (i + 1)), buildCardHtml(r, cardOpts, i))).join('');
        const endSlideHtml = includeEndCard ? wrapSlide(totalSlides + ' / ' + totalSlides, t.viewAllReviews,
          btnHtml('gmb-end-card', 'data-gmb-open-drawer',
            '<span class="gmb-end-icon">' + ARROW_RIGHT_SVG + '</span>' +
            '<span class="gmb-ec-t">' + escapeHtml(t.viewAllReviews) + '</span>' +
            '<span class="gmb-mu gmb-fs12">' + escapeHtml(t.readAllVerified.replace('{n}', countStr)) + '</span>'
          )
        ) : '';
        const controlsHtml = (showControls && totalSlides > 1)
          ? '<div class="gmb-carousel-controls">' + btnHtml('gmb-nav-btn', 'data-gmb-prev' + aLbl(t.prev), CHEVRON_LEFT_SVG) + btnHtml('gmb-nav-btn', 'data-gmb-next' + aLbl(t.next), CHEVRON_RIGHT_SVG) + '</div>'
          : '';
        bodyHtml =
          '<section class="gmb-carousel-stage" aria-roledescription="carousel"' + aLbl(bizName) + '>' +
            controlsHtml +
            '<div class="gmb-carousel" tabindex="0" role="group"' + aLbl(t.slidesLabel) + '>' + slidesHtml + endSlideHtml + '</div>' +
            statusLive('gmb-carousel-status') +
            '<nav class="gmb-markers"' + aLbl(t.slidesLabel) + '></nav>' +
          '</section>';
      } else {
        const desktopInitial = nn(optInt(gd(container, 'initial-reviews')), optInt(w && w.grid_initial_count), 6);
        const mobileInitial = nn(optInt(gd(container, 'mobile-initial-reviews')), desktopInitial > 0 ? Math.min(desktopInitial, 3) : 0);
        const initialCount = ((container.clientWidth || W.innerWidth || 1024) < 640) ? mobileInitial : desktopInitial;
        const initialVisible = (initialCount > 0 && reviews.length > initialCount) ? initialCount : reviews.length;
        gridOpts = { d: desktopInitial, m: mobileInitial, v: initialVisible, t: t };
        const feedCls = layout === 'masonry' ? 'gmb-masonry' : (layout === 'list' ? 'gmb-list' : ('gmb-grid' + ((initialVisible === 2 || initialVisible === 4) ? ' gmb-grid-even' : '')));
        bodyHtml =
          '<div class="' + feedCls + '">' +
            cardsHtml(reviews.slice(0, initialVisible), cardOpts) +
          '</div>' +
          '<div class="gmb-grid-actions" style="display:none"></div>' +
          statusLive('gmb-grid-status');
      }
      root.innerHTML = headerHtml + summaryHtml + bodyHtml + watermarkHtml;
    }

    mountIntoContainer(container, root, customCss);
    clearMinH(container);
    const engine = wireInteractions(root, container, filteredData, cardOpts, carouselOpts, gridOpts);
    emitEv('widget_view', evMeta);
    if (engine) CLEANUPS.set(container, engine);
  }

  function fetchJsonDedup(url) {
    if (RES_CACHE.has(url)) return Promise.resolve(RES_CACHE.get(url));
    if (INFLIGHT.has(url)) return INFLIGHT.get(url);
    const promise = fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        RES_CACHE.set(url, data);
        INFLIGHT.delete(url);
        return data;
      })
      .catch((err) => {
        INFLIGHT.delete(url);
        throw err;
      });
    INFLIGHT.set(url, promise);
    return promise;
  }

  const hasCF = (el) => ['hide-textless', 'include-keywords', 'keyword', 'exclude-keywords', 'sort'].some((k) => gd(el, k));
  const isDM = () => W.Shopify && W.Shopify.designMode;

  function containerBaseInfo(container) {
    const widgetId = (gd(container, 'widget-id') || gd(container, 'location-id') || '').trim();
    const shopDomain = (gd(container, 'shop') || gd(container, 'shop-domain') || (W.Shopify && W.Shopify.shop) || '').trim();
    if (!widgetId && !shopDomain) return null;
    const attrLang = normalizeLangTag(gd(container, 'lang'));
    const pageLang = docLang();
    const langK = attrLang ? 'lang' : (pageLang ? 'page_lang' : '');
    const langV = (attrLang || pageLang || '').slice(0, 12);
    const p = widgetId ? enc(widgetId) : 'shop/' + enc(shopDomain);
    return { key: widgetId || shopDomain, path: p, baseKey: p + (langK ? '?' + langK + '=' + enc(langV) : ''), langK, langV };
  }

  function loadContainer(container) {
    if (!container || ga(container, 'data-gmb-loaded') === '1') return;
    const info = containerBaseInfo(container);
    if (!info) return;

    sa(container, 'data-gmb-loaded', '1');
    const hintLayout = (gd(container, 'layout') || '').toLowerCase();
    if (!container.style.minHeight) {
      if (hintLayout === 'strip') container.style.minHeight = '54px';
      else if (/^(carousel|grid|masonry|list|ticker)$/.test(hintLayout)) container.style.minHeight = '240px';
    }

    const cfg = CANON_CFG.get(info.baseKey);
    const q = [];
    const addQ = (k, v) => v && q.push(k + '=' + enc(v));
    if (cfg) {
      if (cfg.i !== null) addQ('min_stars', String(cfg.i));
      if (cfg.x !== null) addQ('max_reviews', String(cfg.x));
    } else {
      addQ('min_stars', gd(container, 'min-stars'));
      addQ('max_reviews', hasCF(container) ? '50' : gd(container, 'max-reviews'));
    }
    if (info.langK) addQ(info.langK, info.langV);

    const endpoint = API_BASE + info.path + (q.length ? '?' + q.join('&') : '');
    const fail = (st) => { clearMinH(container); emitEv('error', { id: info.key, ly: hintLayout }, st); };
    Promise.all([fetchJsonDedup(endpoint), ensureCss(resolveCssUrl(container))])
      .then(([d]) => {
        if (d && d.configured === false) {
          clearMinH(container);
          isDM() ? renderThemeEditorPlaceholder(container) : (container.innerHTML = '');
        } else if (d && d.location) renderWidget(container, info.key, d);
        else fail(d ? 404 : 0);
      })
      .catch((e) => { container.removeAttribute('data-gmb-loaded'); fail(typeof e === 'number' ? e : 0); });
  }

  function isNearViewport(el) {
    const l = (gd(el, 'layout') || '').toLowerCase();
    if (l === 'badge' || l === 'strip' || isDM()) return true;
    const r = el.getBoundingClientRect();
    return r.top <= (W.innerHeight || D.documentElement.clientHeight || 900) + 450 && r.bottom >= -450;
  }

  function initWidgets(scopeRoot) {
    const root = scopeRoot && scopeRoot.querySelectorAll ? scopeRoot : D;
    const nodes = [...qsa(root, '#gmbsync-widget, [data-widget-id], .gmbsync-widget')];
    if (!nodes.length) return;

    const counts = new Map();
    nodes.forEach((el) => {
      const info = containerBaseInfo(el);
      if (!info) return;
      counts.set(info.baseKey, (counts.get(info.baseKey) || 0) + 1);
      const minRaw = gd(el, 'min-stars');
      const maxRaw = hasCF(el) ? '50' : gd(el, 'max-reviews');
      const c = CANON_CFG.get(info.baseKey) || { i: null, x: null, n: 0, s: new Set() };
      const mv = minRaw != null && minRaw !== '' ? Number(minRaw) : NaN;
      if (Number.isFinite(mv)) { c.s.add(mv); c.i = c.i === null ? mv : Math.min(c.i, mv); }
      else c.n = 1;
      const xv = maxRaw != null && maxRaw !== '' ? Number(maxRaw) : NaN;
      if (Number.isFinite(xv)) c.x = c.x === null ? xv : Math.max(c.x, xv);
      CANON_CFG.set(info.baseKey, c);
    });
    CANON_CFG.forEach((c, k) => {
      if ((counts.get(k) || 0) > 1) {
        if (c.s.size > 1 || (c.n && c.s.size)) c.i = 1;
        if (c.x !== null) c.x = Math.max(c.x, 50);
      }
    });

    nodes.forEach((el) => {
      if (ga(el, 'data-gmb-loaded') === '1') return;
      if (!isFn(W.IntersectionObserver) || isNearViewport(el)) {
        loadContainer(el);
      } else {
        if (!LAZY_IO) {
          LAZY_IO = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                LAZY_IO.unobserve(entry.target);
                loadContainer(entry.target);
              }
            });
          }, { rootMargin: '450px 0px' });
        }
        LAZY_IO.observe(el);
      }
    });
  }

  W.GMBSyncWidget = { version: '4.7.0', init: initWidgets, render: renderWidget };

  if (D.readyState === 'loading') on(D, 'DOMContentLoaded', () => initWidgets(D));
  else initWidgets(D);

  function handleShopifyThemeEvent(e) {
    const scope = e && e.target && e.target.querySelectorAll ? e.target : D;
    if (scope !== D) qsa(scope, '[data-gmb-loaded]').forEach((el) => el.removeAttribute('data-gmb-loaded'));
    initWidgets(scope);
  }
  on(D, 'shopify:section:load', handleShopifyThemeEvent);
  on(D, 'shopify:block:select', handleShopifyThemeEvent);
})();
