/**
 * GMBSync Embeddable Storefront Review Widget v4.7.0 (Shopify OS 2.0 Zero-ID & Universal Web Ready)
 * Zero external dependencies | Shadow DOM isolated | XSS-hardened | Auto-i18n | Light & Dark Themes | Carousel, Grid, Badge & PDP Strip
 * Features: Editorial & Standard Card Styles, Exact/Relative Dates, Desktop Click-Drag Swipe, Touch Momentum Snap,
 *           Container-Responsive Cards, Responsive Grid Load More, Edge Scrollability Fades, Pill-Dot Markers, Autoplay & Full Drawer
 */
(function () {
  'use strict';
  if (window.GMBSyncWidget && typeof window.GMBSyncWidget.init === 'function' && window.GMBSyncWidget.version === '4.7.0') {
    window.GMBSyncWidget.init(document);
    return;
  }

  const API_BASE = 'https://api.gmbsync.com/api/v1/widget/';
  const STYLE_ID = 'gmbsync-widget-v4-styles';
  const INFLIGHT = new Map();
  const CLEANUPS = new WeakMap();

  const GOOGLE_G_SVG = '<svg class="gmb-g-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>';
  const VERIFIED_CHECK_SVG = '<svg class="gmb-v-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/></svg>';
  const CHEVRON_LEFT_SVG = '<svg class="gmb-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 19l-7-7 7-7"/></svg>';
  const CHEVRON_RIGHT_SVG = '<svg class="gmb-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  const ARROW_RIGHT_SVG = '<svg class="gmb-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>';
  const CHEVRON_DOWN_SVG = '<svg class="gmb-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  function escapeHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function safeUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) return escapeHtml(trimmed);
    return '';
  }

  function sanitizeHex(hex, fallback) {
    if (typeof hex === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(hex.trim())) {
      return hex.trim();
    }
    return fallback || '#2563eb';
  }

  function computeAccentTokens(rawHex, theme) {
    const isDark = theme === 'dark';
    const fallback = { accent: '#2563eb', fg: '#ffffff', ink: isDark ? '#93c5fd' : '#1d4ed8' };
    if (typeof rawHex !== 'string') return fallback;
    let h = rawHex.trim().replace(/^#/, '');
    if (h.length === 3 || h.length === 4) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    } else if (h.length === 8) {
      h = h.slice(0, 6);
    }
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return fallback;

    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    const toLin = function (c) {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const relLum = function (rv, gv, bv) {
      return 0.2126 * toLin(rv) + 0.7152 * toLin(gv) + 0.0722 * toLin(bv);
    };
    const contrast = function (l1, l2) {
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const toHex = function (rv, gv, bv) {
      const cl = function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); };
      return '#' + cl(rv) + cl(gv) + cl(bv);
    };

    const lum = relLum(r, g, b);
    const accent = '#' + h.toLowerCase();
    const fg = lum > 0.34 ? '#0f172a' : '#ffffff';

    // Guarantee >= 4.5:1 against both card and subtle surface backgrounds
    const bgTargets = isDark ? [0.0085, 0.021] : [1.0, 0.961];
    let inkR = r, inkG = g, inkB = b;
    for (let step = 0; step < 24; step++) {
      const curLum = relLum(inkR, inkG, inkB);
      const minRatio = Math.min(contrast(curLum, bgTargets[0]), contrast(curLum, bgTargets[1]));
      if (minRatio >= 4.6) break;
      if (isDark) {
        inkR = inkR + (248 - inkR) * 0.16;
        inkG = inkG + (250 - inkG) * 0.16;
        inkB = inkB + (252 - inkB) * 0.16;
      } else {
        inkR *= 0.84;
        inkG *= 0.84;
        inkB *= 0.84;
      }
    }
    return { accent: accent, fg: fg, ink: toHex(inkR, inkG, inkB) };
  }

  function parseBoolAttr(attrVal, fallback) {
    if (attrVal === null || attrVal === undefined || attrVal === '') return fallback;
    const v = String(attrVal).trim().toLowerCase();
    if (v === 'false' || v === '0' || v === 'off' || v === 'no') return false;
    if (v === 'true' || v === '1' || v === 'on' || v === 'yes') return true;
    return fallback;
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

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
    loadMoreReviews: 'Load more reviews'
  };

  function normalizeLangTag(val) {
    if (!val || typeof val !== 'string') return '';
    const trimmed = val.trim();
    if (!trimmed || trimmed.toLowerCase() === 'auto') return '';
    return trimmed;
  }

  function sanitizeCustomCss(rawCss) {
    if (!rawCss || typeof rawCss !== 'string') return '';
    return rawCss
      .slice(0, 10240)
      .replace(/<\s*\/?\s*style[^>]*>/gi, '')
      .replace(/<\s*\/?\s*script[^>]*>/gi, '')
      .replace(/<\s*\//g, '')
      .replace(/@import\b[^;]*(;|$)/gi, '')
      .replace(/javascript\s*:/gi, '')
      .replace(/expression\s*\(/gi, '')
      .replace(/behavior\s*:/gi, '')
      .replace(/-moz-binding\s*:/gi, '')
      .trim();
  }

  let scopeSeq = 0;
  function scopeCustomCss(css, scopeAttr) {
    if (!css || !scopeAttr) return '';
    const prefix = '[data-gmb-scope="' + scopeAttr + '"] ';
    return css.replace(/([^{}@]+)\{/g, function (_, sel) {
      const scoped = sel.split(',').map(function (part) {
        const s = part.trim();
        if (!s || /^from$|^to$|^\d+%$/i.test(s)) return s;
        return prefix + s;
      }).join(', ');
      return scoped + '{';
    });
  }

  function getShadowMount(container) {
    if (!container) return null;
    if (container.shadowRoot) return container.shadowRoot;
    if (typeof container.attachShadow === 'function') {
      try {
        return container.attachShadow({ mode: 'open' });
      } catch (_) {
        return null;
      }
    }
    return null;
  }

  function resolveLocale(container, w) {
    const raw = normalizeLangTag(container && container.getAttribute('data-lang'))
      || normalizeLangTag(w && w.language)
      || normalizeLangTag(document.documentElement && document.documentElement.lang)
      || normalizeLangTag(navigator && navigator.language)
      || 'en';
    const clean = String(raw || 'en').trim().replace('_', '-');
    let base = (clean.split('-')[0] || 'en').toLowerCase();
    if (base === 'no') base = 'nb';
    const apiI18n = (w && w.i18n && typeof w.i18n === 'object') ? w.i18n : {};
    const dict = Object.assign({}, EN_I18N, apiI18n);
    return { locale: clean || 'en', base: base || 'en', t: dict };
  }

  function renderStarsSvg(rating) {
    const rounded = Math.max(0, Math.min(5, Math.round(Number(rating) || 5)));
    let html = '<span class="gmb-stars" role="img" aria-label="' + rounded + ' out of 5 stars">';
    for (let i = 1; i <= 5; i++) {
      const cls = i <= rounded ? 'gmb-star gmb-star-on' : 'gmb-star gmb-star-off';
      html += '<svg class="' + cls + '" viewBox="0 0 20 20" aria-hidden="true"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>';
    }
    html += '</span>';
    return html;
  }

  function formatRelativeDate(val, locale, t) {
    const fallbackLabel = (t && t.verifiedReview) || 'Verified review';
    if (!val) return fallbackLabel;
    let ts = typeof val === 'number' ? (val < 1e12 ? val * 1000 : val) : Date.parse(val);
    if (!Number.isFinite(ts) && /^\d+$/.test(String(val))) {
      const num = Number(val);
      ts = num < 1e12 ? num * 1000 : num;
    }
    if (!Number.isFinite(ts)) {
      const rawStr = String(val).trim();
      if (rawStr && rawStr.length <= 36) return rawStr;
      return fallbackLabel;
    }
    const diffDays = Math.max(0, Math.floor((Date.now() - ts) / 86400000));
    let unit = 'day';
    let count = -diffDays;
    if (diffDays >= 365) {
      unit = 'year';
      count = -Math.floor(diffDays / 365);
    } else if (diffDays >= 30) {
      unit = 'month';
      count = -Math.floor(diffDays / 30);
    } else if (diffDays >= 7) {
      unit = 'week';
      count = -Math.floor(diffDays / 7);
    }
    try {
      if (typeof Intl !== 'undefined' && typeof Intl.RelativeTimeFormat === 'function') {
        const rtf = new Intl.RelativeTimeFormat(locale || 'en', { numeric: 'auto' });
        return rtf.format(count, unit);
      }
    } catch (_) {}
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    const abs = Math.abs(count);
    return abs + ' ' + unit + (abs === 1 ? '' : 's') + ' ago';
  }

  function formatExactDate(val, locale, t) {
    if (!val) return formatRelativeDate(val, locale, t);
    let ts = NaN;
    if (typeof val === 'number') {
      ts = val < 1e12 ? val * 1000 : val;
    } else {
      const raw = String(val).trim();
      if (/^\d{9,13}$/.test(raw)) {
        const num = Number(raw);
        ts = num < 1e12 ? num * 1000 : num;
      } else if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
        const isoNorm = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(raw)
          ? raw.replace(/\s+/, 'T') + (/[zZ]|[+-]\d{2}:?\d{2}$/.test(raw) ? '' : 'Z')
          : raw;
        ts = Date.parse(isoNorm);
      }
    }
    if (!Number.isFinite(ts)) {
      return formatRelativeDate(val, locale, t);
    }
    try {
      if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
        return new Intl.DateTimeFormat(locale || 'en', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ts));
      }
    } catch (_) {}
    return formatRelativeDate(val, locale, t);
  }

  function getInitials(name) {
    const clean = String(name || 'Customer').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return escapeHtml((parts[0][0] + parts[parts.length - 1][0]).toUpperCase());
    }
    return escapeHtml(clean.slice(0, 2).toUpperCase() || 'G');
  }

  const WIDGET_CSS = [
      ':host{display:block;}',
      '@property --gmb-fade-start{syntax:"<length>";inherits:false;initial-value:0px;}',
      '@property --gmb-fade-end{syntax:"<length>";inherits:false;initial-value:0px;}',
      '.gmb-root{--gmb-accent:#2563eb;--gmb-accent-fg:#ffffff;--gmb-accent-ink:#1d4ed8;--gmb-bg:#ffffff;--gmb-surface:#f8fafc;--gmb-surface-hover:#f1f5f9;--gmb-border:rgba(15,23,42,0.08);--gmb-text:#0f172a;--gmb-muted:#475569;--gmb-sub:#334155;--gmb-shadow:0 4px 16px rgba(15,23,42,0.06),0 1px 3px rgba(15,23,42,0.04);--gmb-radius-card:18px;--gmb-radius-btn:11px;--gmb-radius-badge:12px;--gmb-radius-reply:12px;font-family:inherit;color:var(--gmb-text);box-sizing:border-box;width:100%;line-height:1.5;color-scheme:light;}',
      '.gmb-root:not(.gmb-floating-left):not(.gmb-floating-right):not(.gmb-drawer-backdrop){max-width:var(--gmb-max-width,1240px);margin-inline:auto;}',
      '.gmb-root.gmb-radius-soft{--gmb-radius-card:10px;--gmb-radius-btn:8px;--gmb-radius-badge:8px;--gmb-radius-reply:8px;}',
      '.gmb-root.gmb-radius-sharp{--gmb-radius-card:2px;--gmb-radius-btn:2px;--gmb-radius-badge:2px;--gmb-radius-reply:2px;--gmb-shadow:0 1px 4px rgba(15,23,42,0.04);}',
      '.gmb-root *,.gmb-root *::before,.gmb-root *::after{box-sizing:border-box;}',
      '.gmb-root.gmb-dark{--gmb-bg:#0f172a;--gmb-surface:#1e293b;--gmb-surface-hover:#334155;--gmb-border:rgba(248,250,252,0.1);--gmb-text:#f8fafc;--gmb-muted:#94a3b8;--gmb-sub:#cbd5e1;--gmb-shadow:0 8px 24px rgba(0,0,0,0.32);color-scheme:dark;}',
      '.gmb-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;}',
      '.gmb-g-icon{width:18px;height:18px;flex-shrink:0;display:block;}',
      '.gmb-v-icon{width:14px;height:14px;flex-shrink:0;color:var(--gmb-accent-ink);display:inline-block;vertical-align:-2px;}',
      '.gmb-chev{width:17px;height:17px;display:block;flex-shrink:0;}',
      '.gmb-stars{display:inline-flex;align-items:center;gap:2px;vertical-align:middle;}',
      '.gmb-star{width:15px;height:15px;fill:currentColor;flex-shrink:0;}',
      '.gmb-star-on{color:#f59e0b;}',
      '.gmb-star-off{color:#cbd5e1;}',
      '.gmb-dark .gmb-star-off{color:#475569;}',
      '.gmb-root :where(a,button,[tabindex]):focus-visible{outline:2px solid CanvasText;outline-offset:2px;}',
      '.gmb-header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;padding:16px 20px;background:var(--gmb-bg);border:1px solid var(--gmb-border);border-radius:var(--gmb-radius-card);margin-bottom:14px;box-shadow:var(--gmb-shadow);}',
      '.gmb-header.gmb-header-compact{background:transparent;border:none;box-shadow:none;padding:2px 2px 12px;border-radius:0;margin-bottom:8px;}',
      '.gmb-header-left{display:flex;align-items:center;gap:13px;min-width:0;}',
      '.gmb-header-badge{width:42px;height:42px;border-radius:var(--gmb-radius-badge);background:var(--gmb-surface);display:flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '.gmb-header.gmb-header-compact .gmb-header-badge{width:32px;height:32px;background:transparent;}',
      '.gmb-header-badge .gmb-g-icon{width:22px;height:22px;}',
      '.gmb-title-row{display:flex;align-items:center;gap:6px;min-width:0;}',
      '.gmb-biz-title{font-size:15px;font-weight:700;letter-spacing:-0.01em;color:var(--gmb-text);margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:340px;}',
      '.gmb-summary-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:2px;font-size:13px;color:var(--gmb-muted);font-variant-numeric:tabular-nums;}',
      '.gmb-header.gmb-header-compact .gmb-summary-row{margin-top:0;}',
      '.gmb-rating-num{font-weight:700;color:var(--gmb-text);font-size:14px;font-variant-numeric:tabular-nums;}',
      '.gmb-count-btn{background:none;border:none;padding:0;margin:0;font:inherit;color:var(--gmb-muted);cursor:pointer;text-decoration:underline;text-decoration-color:transparent;text-underline-offset:3px;transition:color .15s ease,text-decoration-color .15s ease;}',
      '.gmb-count-btn:hover{color:var(--gmb-text);text-decoration-color:currentColor;}',
      '.gmb-header-actions{display:flex;align-items:center;gap:8px;}',
      '.gmb-cta-btn{display:inline-flex;align-items:center;gap:6px;padding:9px 16px;border-radius:var(--gmb-radius-btn);background:var(--gmb-accent);color:var(--gmb-accent-fg) !important;font-size:12.5px;font-weight:700;text-decoration:none !important;border:none;cursor:pointer;touch-action:manipulation;transition:box-shadow .15s ease,scale .15s ease,opacity .15s ease;white-space:nowrap;box-shadow:0 2px 8px rgba(15,23,42,0.12);}',
      '.gmb-cta-btn:hover{opacity:.94;box-shadow:0 4px 12px rgba(15,23,42,0.18);}',
      '.gmb-cta-btn:active{scale:0.97;}',
      '.gmb-carousel-stage{position:relative;container-type:inline-size;width:100%;}',
      '.gmb-carousel-controls{position:absolute;inset:0 -12px;display:flex;align-items:center;justify-content:space-between;pointer-events:none;z-index:3;}',
      '@container (max-width:560px){.gmb-carousel-controls{inset:0 -4px;}.gmb-carousel{padding:16px 12px 28px;margin:-12px 0 -16px;scroll-padding-inline:12px;}}',
      '.gmb-nav-btn{width:38px;height:38px;border-radius:999px;border:1px solid var(--gmb-border);background:var(--gmb-bg);color:var(--gmb-text);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;pointer-events:auto;touch-action:manipulation;box-shadow:0 4px 14px rgba(15,23,42,0.12);transition:background .15s ease,box-shadow .15s ease,scale .15s ease,opacity .15s ease;}',
      '.gmb-nav-btn:hover:not(:disabled){background:var(--gmb-surface-hover);box-shadow:0 6px 18px rgba(15,23,42,0.18);}',
      '.gmb-nav-btn:active:not(:disabled){scale:0.95;}',
      '.gmb-nav-btn:disabled{opacity:0.35;cursor:default;box-shadow:none;}',
      '.gmb-carousel{--gmb-fade-size:20px;position:relative;display:flex;align-items:stretch;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:18px;padding:20px 18px 34px;margin:-16px -18px -22px;scrollbar-width:none !important;-ms-overflow-style:none !important;touch-action:pan-y pinch-zoom;}',
      '.gmb-carousel::-webkit-scrollbar{display:none !important;width:0 !important;height:0 !important;}',
      '@media (prefers-reduced-motion:no-preference){.gmb-carousel{scroll-behavior:smooth;}}',
      '@media (hover:hover) and (pointer:fine){.gmb-carousel:not(.gmb-fits){cursor:grab;}.gmb-carousel.gmb-dragging{cursor:grabbing;}}',
      '.gmb-carousel.gmb-dragging{scroll-snap-type:none !important;scroll-behavior:auto !important;user-select:none;-webkit-user-select:none;}',
      '.gmb-carousel:not(.gmb-fits){transition:--gmb-fade-start .2s ease,--gmb-fade-end .2s ease;-webkit-mask:linear-gradient(#000,#000) no-clip subtract,linear-gradient(to right,#000,transparent) 0 0/var(--gmb-fade-start) 100% no-repeat no-clip,linear-gradient(to right,transparent,#000) 100% 0/var(--gmb-fade-end) 100% no-repeat no-clip;mask:linear-gradient(#000,#000) no-clip subtract,linear-gradient(to right,#000,transparent) 0 0/var(--gmb-fade-start) 100% no-repeat no-clip,linear-gradient(to right,transparent,#000) 100% 0/var(--gmb-fade-end) 100% no-repeat no-clip;}',
      '.gmb-carousel.gmb-more-start{--gmb-fade-start:var(--gmb-fade-size);}',
      '.gmb-carousel.gmb-more-end{--gmb-fade-end:var(--gmb-fade-size);}',
      '@supports (animation-timeline:scroll()){.gmb-carousel:not(.gmb-fits){animation:gmb-reveal-start linear both,gmb-hide-end linear both;animation-timeline:scroll(self inline);animation-range:0 var(--gmb-fade-size),calc(100% - var(--gmb-fade-size)) 100%;}}',
      '@keyframes gmb-reveal-start{to{--gmb-fade-start:var(--gmb-fade-size);}}',
      '@keyframes gmb-hide-end{from{--gmb-fade-end:var(--gmb-fade-size);}}',
      '.gmb-carousel > .gmb-slide{flex:0 0 86%;max-width:86%;scroll-snap-align:start;display:flex;}',
      '@container (min-width:520px){.gmb-carousel > .gmb-slide{flex:0 0 calc((100% - 16px) * 0.468);max-width:calc((100% - 16px) * 0.468);}}',
      '@container (min-width:860px){.gmb-carousel > .gmb-slide{flex:0 0 calc((100% - 32px) / 3.14);max-width:calc((100% - 32px) / 3.14);}}',
      '.gmb-carousel.gmb-fits{scroll-padding-inline:0;justify-content:center;}',
      '.gmb-carousel.gmb-fits > .gmb-slide{flex:1 1 250px;max-width:380px;}',
      '.gmb-markers{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;gap:2px;margin-top:6px;flex-wrap:wrap;}',
      '.gmb-dot{position:relative;min-width:24px;min-height:24px;width:24px;height:24px;padding:0;border:none;background:transparent;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;}',
      '.gmb-dot::after{content:"";display:block;height:8px;width:8px;border-radius:999px;background:rgba(100,116,139,0.42);transition:width .24s ease,background-color .2s ease,scale .15s ease;}',
      '.gmb-dark .gmb-dot::after{background:rgba(148,163,184,0.42);}',
      '.gmb-dot:hover::after{background:rgba(100,116,139,0.7);}',
      '.gmb-dot:active::after{scale:0.9;}',
      '.gmb-dot[aria-current="true"]{width:32px;}',
      '.gmb-dot[aria-current="true"]::after{width:24px;background:var(--gmb-accent);}',
      '.gmb-autoplay-btn{width:28px;height:28px;margin-left:4px;padding:0;border-radius:999px;border:1px solid var(--gmb-border);background:var(--gmb-bg);color:var(--gmb-text);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;}',
      '.gmb-autoplay-btn:hover{background:var(--gmb-surface-hover);}',
      '.gmb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;}',
      '.gmb-grid.gmb-grid-even{grid-template-columns:repeat(2,minmax(0,1fr));}',
      '@media(max-width:640px){.gmb-grid.gmb-grid-even{grid-template-columns:1fr;}}',
      '.gmb-grid-actions{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:18px;flex-wrap:wrap;}',
      '.gmb-load-more-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:40px;padding:9px 20px;border-radius:var(--gmb-radius-btn);border:1px solid var(--gmb-border);background:var(--gmb-bg);color:var(--gmb-text);font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;touch-action:manipulation;box-shadow:var(--gmb-shadow);transition:border-color .16s ease,color .16s ease,background .16s ease,transform .15s ease;}',
      '.gmb-load-more-btn:hover{border-color:var(--gmb-accent-ink);color:var(--gmb-accent-ink);background:var(--gmb-surface);}',
      '.gmb-load-more-btn:active{transform:scale(0.98);}',
      '.gmb-load-more-btn .gmb-chev{width:15px;height:15px;}',
      '.gmb-load-less-btn{background:transparent;box-shadow:none;color:var(--gmb-muted);font-weight:600;}',
      '.gmb-root.gmb-editorial .gmb-load-more-btn{box-shadow:none;}',
      '.gmb-card{width:100%;background:var(--gmb-bg);border:1px solid var(--gmb-border);border-radius:var(--gmb-radius-card);padding:18px;box-shadow:var(--gmb-shadow);display:flex;flex-direction:column;justify-content:space-between;transition:transform .18s ease,box-shadow .18s ease;}',
      '@media (prefers-reduced-motion:no-preference){.gmb-card:hover{transform:translateY(-2px);box-shadow:0 10px 22px rgba(15,23,42,0.08);}}',
      '.gmb-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:10px;}',
      '.gmb-reviewer{display:flex;align-items:center;gap:10px;min-width:0;}',
      '.gmb-avatar{width:38px;height:38px;border-radius:50%;object-fit:cover;flex-shrink:0;background:var(--gmb-surface);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12.5px;color:var(--gmb-accent-ink);}',
      '.gmb-name-row{display:flex;align-items:center;gap:4px;min-width:0;}',
      '.gmb-name{font-size:13.5px;font-weight:700;color:var(--gmb-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px;}',
      '.gmb-date{font-size:11.5px;color:var(--gmb-muted);display:flex;align-items:center;gap:5px;margin-top:1px;}',
      '.gmb-pin{font-size:10px;font-weight:700;padding:1px 7px;border-radius:99px;background:var(--gmb-surface);color:var(--gmb-accent-ink);}',
      '.gmb-comment{font-size:13.5px;color:var(--gmb-sub);margin:9px 0 0;line-height:1.58;word-break:break-word;}',
      '.gmb-more-btn{background:none;border:none;padding:0;margin-left:5px;color:var(--gmb-accent-ink);font-size:12.5px;font-weight:700;cursor:pointer;touch-action:manipulation;}',
      '.gmb-more-btn:hover{text-decoration:underline;}',
      '.gmb-reply{margin-top:12px;padding:10px 12px;border-radius:var(--gmb-radius-reply);background:var(--gmb-surface);border-left:3px solid var(--gmb-accent);font-size:12px;color:var(--gmb-muted);line-height:1.5;}',
      '.gmb-reply-title{font-weight:700;color:var(--gmb-text);margin-bottom:2px;font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;}',
      '.gmb-end-card{width:100%;background:var(--gmb-surface);border:1px solid var(--gmb-border);border-radius:var(--gmb-radius-card);padding:22px 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;cursor:pointer;touch-action:manipulation;transition:background .18s ease,transform .18s ease;}',
      '.gmb-end-card:hover{background:var(--gmb-surface-hover);transform:translateY(-2px);}',
      '.gmb-end-icon{width:42px;height:42px;border-radius:50%;background:var(--gmb-accent);color:var(--gmb-accent-fg);display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(15,23,42,0.14);}',
      '.gmb-badge{display:inline-flex;align-items:center;gap:11px;background:var(--gmb-bg);border:1px solid var(--gmb-border);border-radius:var(--gmb-radius-card);padding:10px 16px;box-shadow:0 6px 20px rgba(15,23,42,0.09);cursor:pointer;touch-action:manipulation;transition:transform .15s ease,box-shadow .15s ease;text-align:left;font-family:inherit;color:var(--gmb-text);}',
      '.gmb-badge:hover{transform:translateY(-1px);box-shadow:0 8px 24px rgba(15,23,42,0.13);}',
      '.gmb-floating-left{position:fixed;left:18px;bottom:18px;z-index:999990;width:auto;}',
      '.gmb-floating-right{position:fixed;right:18px;bottom:18px;z-index:999990;width:auto;}',
      '@media(max-width:640px){.gmb-floating-left{left:12px;bottom:12px;}.gmb-floating-right{right:12px;bottom:12px;}}',
      '.gmb-strip{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:11px 15px;background:var(--gmb-bg);border:1px solid var(--gmb-border);border-radius:var(--gmb-radius-badge);font-size:13px;box-shadow:var(--gmb-shadow);}',
      '.gmb-strip-left{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}',
      '.gmb-verified{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:600;color:#047857;}',
      '.gmb-dark .gmb-verified{color:#34d399;}',
      '.gmb-setup-card{padding:20px;border:1px dashed var(--gmb-border);border-radius:var(--gmb-radius-card);background:var(--gmb-surface);display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;}',
      '.gmb-drawer-backdrop{position:fixed;inset:0;background:rgba(15,23,42,0.55);backdrop-filter:blur(2px);z-index:999998;display:none;align-items:center;justify-content:flex-end;}',
      '.gmb-drawer-backdrop.gmb-open{display:flex;}',
      '.gmb-drawer{width:100%;max-width:460px;height:100%;background:var(--gmb-bg);color:var(--gmb-text);padding:20px;overflow-y:auto;box-shadow:-8px 0 32px rgba(15,23,42,0.24);display:flex;flex-direction:column;gap:14px;}',
      '.gmb-drawer-filters{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}',
      '.gmb-filter-pill{padding:5px 11px;border-radius:999px;border:none;background:var(--gmb-surface);color:var(--gmb-muted);font-size:11.5px;font-weight:700;cursor:pointer;transition:background .15s ease,color .15s ease;}',
      '.gmb-filter-pill[aria-pressed="true"]{background:var(--gmb-accent);color:var(--gmb-accent-fg);}',
      '.gmb-watermark{margin-top:8px;text-align:right;font-size:11px;color:var(--gmb-muted);}',
      '.gmb-watermark a{color:var(--gmb-muted);text-decoration:none;font-weight:600;}',
      '.gmb-watermark a:hover{color:var(--gmb-text);text-decoration:underline;}',
      '.gmb-source-text{font-size:11px;font-weight:600;letter-spacing:0.03em;color:var(--gmb-muted);flex-shrink:0;line-height:1.4;}',
      '.gmb-root.gmb-header-hidden .gmb-carousel{padding-top:4px;margin-top:0;}',
      '.gmb-root.gmb-editorial{--gmb-border:rgba(15,23,42,0.14);--gmb-shadow:none;--gmb-radius-card:12px;--gmb-radius-btn:8px;--gmb-radius-badge:10px;--gmb-radius-reply:8px;font-family:inherit;}',
      '.gmb-root.gmb-editorial.gmb-dark{--gmb-border:rgba(148,163,184,0.2);--gmb-shadow:none;}',
      '.gmb-root.gmb-editorial.gmb-radius-soft{--gmb-radius-card:8px;}',
      '.gmb-root.gmb-editorial.gmb-radius-sharp{--gmb-radius-card:2px;}',
      '.gmb-root.gmb-editorial .gmb-star-on{color:#b45309;}',
      '.gmb-root.gmb-editorial.gmb-dark .gmb-star-on{color:#f59e0b;}',
      '.gmb-root.gmb-editorial .gmb-card{background:var(--gmb-bg);border:1px solid var(--gmb-border);box-shadow:none;padding:24px 26px;transition:border-color .18s ease;}',
      '@media (prefers-reduced-motion:no-preference){.gmb-root.gmb-editorial .gmb-card:hover{transform:none;box-shadow:none;border-color:rgba(15,23,42,0.26);}.gmb-root.gmb-editorial.gmb-dark .gmb-card:hover{border-color:rgba(148,163,184,0.36);}}',
      '.gmb-root.gmb-editorial .gmb-card-top{margin-bottom:14px;}',
      '.gmb-root.gmb-editorial .gmb-name{font-size:14px;font-weight:600;letter-spacing:-0.005em;}',
      '.gmb-root.gmb-editorial .gmb-date{font-size:12px;margin-top:2px;}',
      '.gmb-root.gmb-editorial .gmb-comment{font-size:14.5px;line-height:1.68;margin:12px 0 0;color:var(--gmb-text);}',
      '.gmb-root.gmb-editorial .gmb-header,.gmb-root.gmb-editorial .gmb-strip,.gmb-root.gmb-editorial .gmb-badge,.gmb-root.gmb-editorial .gmb-end-card{box-shadow:none;border:1px solid var(--gmb-border);}',
      '.gmb-root.gmb-editorial .gmb-end-card:hover{transform:none;}',
      '.gmb-root.gmb-editorial .gmb-nav-btn{box-shadow:0 2px 8px rgba(15,23,42,0.08);border:1px solid var(--gmb-border);}',
      '.gmb-root.gmb-editorial .gmb-nav-btn:hover:not(:disabled){box-shadow:0 4px 12px rgba(15,23,42,0.12);}',
      '.gmb-root.gmb-editorial .gmb-carousel{padding:8px 18px 20px;margin:-4px -18px -12px;}',
      '.gmb-root.gmb-editorial.gmb-header-hidden .gmb-carousel{padding-top:0;margin-top:0;}',
      '@container (max-width:560px){.gmb-root.gmb-editorial .gmb-carousel{padding:8px 12px 20px;margin:-4px 0 -12px;}.gmb-root.gmb-header-hidden .gmb-carousel{padding-top:4px;margin-top:0;}.gmb-root.gmb-editorial.gmb-header-hidden .gmb-carousel{padding-top:0;margin-top:0;}}',
      '.gmb-root.gmb-editorial .gmb-reply{background:transparent;border-left:2px solid var(--gmb-border);border-radius:0;padding:6px 0 6px 12px;}'
    ].join('\n');

  function injectStyles() {
    let style = document.getElementById(STYLE_ID);
    if (style && style.getAttribute('data-v') === '4.12') return;
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      document.head.appendChild(style);
    }
    style.setAttribute('data-v', '4.12');
    style.textContent = WIDGET_CSS;
  }

  function toIsoDateOnly(rawVal) {
    if (!rawVal) return '';
    if (typeof rawVal === 'number' || /^\d{9,13}$/.test(String(rawVal))) {
      var n = Number(rawVal);
      var d = new Date(n > 9999999999 ? n : n * 1000);
      return isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
    }
    var parsed = new Date(String(rawVal));
    return isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
  }

  function hasMatchingSsrSchema(container, loc) {
    const widgetId = container && container.getAttribute('data-widget-id');
    const ssrNodes = [];
    const byId = document.getElementById('gmbsync-ssr-schema');
    if (byId) ssrNodes.push(byId);
    document.querySelectorAll('script.gmbsync-ssr-schema').forEach(function (n) {
      if (ssrNodes.indexOf(n) === -1) ssrNodes.push(n);
    });
    if (!ssrNodes.length) return false;
    if (!widgetId) return true;
    const bizName = String((loc && (loc.business_name || loc.name)) || '').trim().toLowerCase();
    for (let i = 0; i < ssrNodes.length; i++) {
      try {
        const parsed = JSON.parse(ssrNodes[i].textContent || '{}');
        const schemaName = String((parsed && parsed.name) || '').trim().toLowerCase();
        if (!bizName || (schemaName && schemaName === bizName)) return true;
      } catch (_) {
        return true;
      }
    }
    return false;
  }

  function injectJsonLd(container, key, loc, reviews, enabled) {
    if (enabled === false || key === 'preview') return;
    if (hasMatchingSsrSchema(container, loc)) return;
    const total = Number(loc && (loc.total_reviews ?? loc.review_count));
    if (!loc || !total) return;
    const locKey = loc.id || loc.place_id || key;
    const schemaId = 'gmbsync-schema-' + String(locKey).replace(/[^a-zA-Z0-9_-]/g, '');
    if (document.getElementById(schemaId)) return;
    const avg = Number(loc.average_rating ?? loc.rating ?? 5);
    const schemaObj = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: String(loc.business_name || loc.name || 'Verified Business'),
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: avg.toFixed(1),
        reviewCount: total,
        bestRating: '5',
        worstRating: '1'
      }
    };
    if (loc.address) {
      schemaObj.address = String(loc.address).trim();
    }
    if (loc.place_id) {
      schemaObj.sameAs = ['https://www.google.com/maps/place/?q=place_id:' + encodeURIComponent(String(loc.place_id).trim())];
    }
    if (Array.isArray(reviews) && reviews.length > 0) {
      schemaObj.review = reviews.slice(0, 5).map(function (r) {
        const starVal = Math.max(1, Math.min(5, Math.round(Number(r.star_rating) || 5)));
        const revItem = {
          '@type': 'Review',
          author: { '@type': 'Person', name: String(r.reviewer_name || 'Google Reviewer') },
          reviewRating: { '@type': 'Rating', ratingValue: String(starVal), bestRating: '5', worstRating: '1' },
          reviewBody: String(r.comment || (starVal + '-star rating on Google'))
        };
        const isoDate = toIsoDateOnly(r.published_at || r.review_created_at);
        if (isoDate) revItem.datePublished = isoDate;
        return revItem;
      });
    }
    const script = document.createElement('script');
    script.id = schemaId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schemaObj);
    document.head.appendChild(script);
  }

  function buildCardHtml(rev, idx, opts) {
    const showPhoto = opts.showPhoto !== false;
    const showDate = opts.showDate !== false;
    const showGoogleIcon = opts.showGoogleIcon !== false;
    const showVerified = opts.showVerified !== false;
    const showOwnerReplies = opts.showOwnerReplies !== false;
    const dateFormat = opts.dateFormat === 'exact' ? 'exact' : 'relative';
    const t = opts.t;
    const locale = opts.locale || 'en';

    const photo = showPhoto ? safeUrl(rev.reviewer_photo_url) : '';
    const initials = getInitials(rev.reviewer_name);
    const avatarHtml = !showPhoto
      ? ''
      : (photo
          ? '<img class="gmb-avatar" src="' + photo + '" alt="' + escapeHtml(rev.reviewer_name || 'Reviewer') + '" loading="lazy" referrerpolicy="no-referrer" data-gmb-initials="' + initials + '">'
          : '<div class="gmb-avatar" aria-hidden="true">' + initials + '</div>');

    const rawComment = String(rev.comment || '').trim();
    const isLong = rawComment.length > 175;
    const shortComment = isLong ? rawComment.slice(0, 172).trim() + '\u2026' : rawComment;

    const starsVal = Math.max(1, Math.min(5, Math.round(Number(rev.star_rating) || 5)));
    const commentHtml = rawComment
      ? '<p class="gmb-comment" data-full="' + escapeHtml(rawComment) + '" data-short="' + escapeHtml(shortComment) + '">' +
          '<span class="gmb-comment-text">' + escapeHtml(shortComment) + '</span>' +
          (isLong ? '<button type="button" class="gmb-more-btn" aria-expanded="false" data-expanded="0" data-more="' + escapeHtml(t.readMore) + '" data-less="' + escapeHtml(t.showLess) + '">' + escapeHtml(t.readMore) + '</button>' : '') +
        '</p>'
      : '<p class="gmb-comment" style="font-style:italic;color:var(--gmb-muted);">' + escapeHtml(t.starRating.replace('{s}', String(starsVal))) + '</p>';

    const rawReply = String(rev.reply_text || '').trim();
    const isLongReply = rawReply.length > 150;
    const shortReply = isLongReply ? rawReply.slice(0, 147).trim() + '\u2026' : rawReply;
    const replyHtml = showOwnerReplies && rawReply
      ? '<div class="gmb-reply">' +
          '<div class="gmb-reply-title">' + escapeHtml(t.ownerResponse) + '</div>' +
          '<div class="gmb-reply-body" data-full="' + escapeHtml(rawReply) + '" data-short="' + escapeHtml(shortReply) + '">' +
            '<span class="gmb-reply-text">' + escapeHtml(shortReply) + '</span>' +
            (isLongReply ? '<button type="button" class="gmb-more-btn" aria-expanded="false" data-expanded="0" data-more="' + escapeHtml(t.readMore) + '" data-less="' + escapeHtml(t.showLess) + '">' + escapeHtml(t.readMore) + '</button>' : '') +
          '</div>' +
        '</div>'
      : '';

    const pinHtml = Number(rev.is_pinned) === 1 ? '<span class="gmb-pin">' + escapeHtml(t.featured) + '</span>' : '';
    const dateVal = rev.published_at_iso || rev.published_at || rev.review_created_at || rev.date || rev.created_at || rev.relative_time;
    const formattedDate = dateFormat === 'exact'
      ? formatExactDate(dateVal, locale, t)
      : formatRelativeDate(dateVal, locale, t);
    const dateLine = showDate
      ? escapeHtml(formattedDate)
      : ((showVerified || showGoogleIcon) ? escapeHtml(t.verifiedOnGoogle) : '');
    const metaRowHtml = (dateLine || pinHtml)
      ? '<div class="gmb-date">' + dateLine + (dateLine && pinHtml ? ' ' : '') + pinHtml + '</div>'
      : '';
    const sourceBadgeHtml = showGoogleIcon
      ? GOOGLE_G_SVG
      : '<span class="gmb-source-text">Google</span>';

    return (
      '<article class="gmb-card" data-idx="' + idx + '">' +
        '<div>' +
          '<div class="gmb-card-top">' +
            '<div class="gmb-reviewer">' +
              avatarHtml +
              '<div style="min-width:0;">' +
                '<div class="gmb-name-row">' +
                  '<span class="gmb-name">' + escapeHtml(rev.reviewer_name || 'Google Reviewer') + '</span>' +
                  (showVerified ? VERIFIED_CHECK_SVG : '') +
                '</div>' +
                metaRowHtml +
              '</div>' +
            '</div>' +
            sourceBadgeHtml +
          '</div>' +
          renderStarsSvg(rev.star_rating) +
          commentHtml +
        '</div>' +
        replyHtml +
      '</article>'
    );
  }

  function wireAvatarFallbacks(scope) {
    scope.querySelectorAll('img.gmb-avatar[data-gmb-initials]').forEach(function (img) {
      if (img.getAttribute('data-gmb-bound') === '1') return;
      img.setAttribute('data-gmb-bound', '1');
      img.addEventListener('error', function () {
        const div = document.createElement('div');
        div.className = 'gmb-avatar';
        div.setAttribute('aria-hidden', 'true');
        div.textContent = img.getAttribute('data-gmb-initials') || 'G';
        if (img.parentNode) img.parentNode.replaceChild(div, img);
      });
    });
  }

  function wireReadMore(scope, onToggle) {
    scope.querySelectorAll('.gmb-more-btn').forEach(function (btn) {
      if (btn.hasAttribute('data-gmb-open-drawer') || btn.getAttribute('data-gmb-bound') === '1') return;
      btn.setAttribute('data-gmb-bound', '1');
      btn.addEventListener('click', function () {
        const p = btn.closest('[data-full]');
        if (!p) return;
        const span = p.querySelector('.gmb-comment-text, .gmb-reply-text');
        if (!span) return;
        const expanded = btn.getAttribute('data-expanded') === '1';
        if (expanded) {
          span.textContent = p.getAttribute('data-short') || '';
          btn.textContent = btn.getAttribute('data-more') || 'Read more';
          btn.setAttribute('data-expanded', '0');
          btn.setAttribute('aria-expanded', 'false');
        } else {
          span.textContent = p.getAttribute('data-full') || '';
          btn.textContent = btn.getAttribute('data-less') || 'Show less';
          btn.setAttribute('data-expanded', '1');
          btn.setAttribute('aria-expanded', 'true');
        }
        if (typeof onToggle === 'function') onToggle(!expanded);
      });
    });
  }

  function wireCarouselEngine(root, carouselOpts) {
    const stage = root.querySelector('.gmb-carousel-stage');
    const track = root.querySelector('.gmb-carousel');
    if (!stage || !track) return null;

    const slides = Array.from(track.querySelectorAll('.gmb-slide'));
    const prevBtn = stage.querySelector('[data-gmb-prev]');
    const nextBtn = stage.querySelector('[data-gmb-next]');
    const markersNav = root.querySelector('.gmb-markers');
    const statusEl = root.querySelector('.gmb-carousel-status');
    const controlsWrap = stage.querySelector('.gmb-carousel-controls');

    if (!slides.length) return null;

    let snapStops = [];
    let dots = [];
    let activeStopIdx = 0;
    let settledStopIdx = 0;
    let pendingTargetSlide = null;
    let pendingToken = 0;
    let rafId = 0;
    let settleTimer = 0;
    let autoplayTimer = 0;
    let userPaused = prefersReducedMotion();
    let isHovered = false;
    let isFocused = false;
    let isDragging = false;
    let hasExpandedCard = false;
    let autoplayBtn = null;
    const t = carouselOpts.t || EN_I18N;

    function getScrollPaddingStart() {
      const cs = getComputedStyle(track);
      return parseFloat(cs.scrollPaddingInlineStart || cs.scrollPaddingLeft || '0') || 0;
    }

    function getSlideSnapLeft(slide) {
      if (slide === slides[0]) return 0;
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const pad = getScrollPaddingStart();
      return Math.max(0, Math.min(maxScroll, slide.offsetLeft - pad));
    }

    function computeSnapStops() {
      const stops = [];
      for (let i = 0; i < slides.length; i++) {
        const left = getSlideSnapLeft(slides[i]);
        if (!stops.length || Math.abs(left - stops[stops.length - 1].left) > 8) {
          stops.push({ slide: slides[i], left: left, slideIdx: i });
        }
      }
      return stops;
    }

    function updateAutoplayButton() {
      if (!autoplayBtn) return;
      autoplayBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      autoplayBtn.setAttribute('aria-label', userPaused ? t.resumeAutoplay : t.pauseAutoplay);
      autoplayBtn.innerHTML = userPaused
        ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>'
        : '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>';
    }

    function rebuildMarkers() {
      snapStops = computeSnapStops();
      dots = [];
      autoplayBtn = null;
      if (!markersNav) return;
      const showDots = carouselOpts.showControls !== false && snapStops.length > 1;
      const showPause = Boolean(carouselOpts.autoplay && snapStops.length > 1);
      if (!showDots && !showPause) {
        markersNav.innerHTML = '';
        markersNav.style.display = 'none';
        return;
      }
      markersNav.innerHTML = '';
      markersNav.style.display = 'flex';
      if (showDots) {
        snapStops.forEach(function (stop, idx) {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'gmb-dot';
          dot.setAttribute('aria-label', stop.slide.getAttribute('data-marker-name') || ('Go to slide ' + (idx + 1)));
          dot.setAttribute('aria-current', idx === activeStopIdx ? 'true' : 'false');
          dot.addEventListener('click', function () {
            scrollToSlide(stop.slide, false);
          });
          markersNav.appendChild(dot);
          dots.push(dot);
        });
      }
      if (showPause) {
        autoplayBtn = document.createElement('button');
        autoplayBtn.type = 'button';
        autoplayBtn.className = 'gmb-autoplay-btn';
        autoplayBtn.setAttribute('data-gmb-autoplay-toggle', '1');
        updateAutoplayButton();
        autoplayBtn.addEventListener('click', function () {
          userPaused = !userPaused;
          updateAutoplayButton();
          if (userPaused) {
            clearInterval(autoplayTimer);
          } else {
            startAutoplay();
          }
        });
        markersNav.appendChild(autoplayBtn);
      }
    }

    function findNearestStopIdx(scrollPos) {
      if (!snapStops.length) snapStops = computeSnapStops();
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < snapStops.length; i++) {
        const left = getSlideSnapLeft(snapStops[i].slide);
        const d = Math.abs(left - scrollPos);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return bestIdx;
    }

    function findNearestSlideAt(scrollPos) {
      const idx = findNearestStopIdx(scrollPos);
      return (snapStops[idx] && snapStops[idx].slide) || slides[0];
    }

    function setActiveDot(stopIdx) {
      const clamped = Math.max(0, Math.min(Math.max(0, dots.length - 1), stopIdx));
      if (clamped === activeStopIdx && dots[clamped] && dots[clamped].getAttribute('aria-current') === 'true') return;
      activeStopIdx = clamped;
      dots.forEach(function (dot, i) {
        dot.setAttribute('aria-current', i === clamped ? 'true' : 'false');
      });
    }

    function updateScrollabilityHints() {
      const maxScroll = track.scrollWidth - track.clientWidth;
      const fits = maxScroll <= 6;
      track.classList.toggle('gmb-fits', fits);
      const nextStops = computeSnapStops();
      if (nextStops.length !== snapStops.length) {
        rebuildMarkers();
      } else {
        snapStops = nextStops;
      }
      if (controlsWrap) {
        controlsWrap.style.display = (fits || carouselOpts.showControls === false) ? 'none' : 'flex';
      }
      if (markersNav) {
        const hasDotsOrPause = !fits && snapStops.length > 1 && (carouselOpts.showControls !== false || carouselOpts.autoplay);
        markersNav.style.display = hasDotsOrPause ? 'flex' : 'none';
      }
      if (!CSS.supports || !CSS.supports('animation-timeline', 'scroll()')) {
        track.classList.toggle('gmb-more-start', !fits && track.scrollLeft > 6);
        track.classList.toggle('gmb-more-end', !fits && track.scrollLeft < maxScroll - 6);
      }
    }

    function onScrollSettled(silent) {
      const tokenAtSettle = pendingToken;
      if (pendingTargetSlide && tokenAtSettle === pendingToken) {
        pendingTargetSlide = null;
      }

      const stopIdx = findNearestStopIdx(track.scrollLeft);
      setActiveDot(stopIdx);
      updateScrollabilityHints();

      if (prevBtn && nextBtn) {
        prevBtn.disabled = false;
        nextBtn.disabled = false;
      }

      if (!silent && statusEl && stopIdx !== settledStopIdx) {
        statusEl.textContent = 'Slide ' + (stopIdx + 1) + ' of ' + snapStops.length;
      }
      settledStopIdx = stopIdx;
    }

    function scrollToSlide(targetSlide, instant) {
      if (!targetSlide) return;
      pendingTargetSlide = targetSlide;
      pendingToken++;
      const myToken = pendingToken;

      const targetLeft = getSlideSnapLeft(targetSlide);
      const stopIdx = findNearestStopIdx(targetLeft);
      setActiveDot(stopIdx);

      const useSmooth = !instant && !document.hidden && !prefersReducedMotion();
      track.scrollTo({
        left: targetLeft,
        behavior: useSmooth ? 'smooth' : 'auto'
      });

      clearTimeout(settleTimer);
      settleTimer = window.setTimeout(function () {
        if (myToken === pendingToken) {
          pendingTargetSlide = null;
          onScrollSettled(false);
        }
      }, useSmooth ? 420 : 50);
    }

    function stepByDirection(dir) {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      if (maxScroll <= 4) return;
      snapStops = computeSnapStops();
      if (snapStops.length <= 1) return;

      const basePos = pendingTargetSlide ? getSlideSnapLeft(pendingTargetSlide) : track.scrollLeft;
      const curStopIdx = findNearestStopIdx(basePos);

      if (dir > 0) {
        if (curStopIdx >= snapStops.length - 1 || (!pendingTargetSlide && track.scrollLeft >= maxScroll - 8)) {
          scrollToSlide(snapStops[0].slide, false);
        } else {
          scrollToSlide(snapStops[curStopIdx + 1].slide, false);
        }
      } else {
        if (curStopIdx <= 0 || (!pendingTargetSlide && track.scrollLeft <= 8)) {
          scrollToSlide(snapStops[snapStops.length - 1].slide, false);
        } else {
          scrollToSlide(snapStops[curStopIdx - 1].slide, false);
        }
      }
    }

    // Wire Previous / Next buttons & initial markers
    rebuildMarkers();
    if (prevBtn) {
      prevBtn.addEventListener('click', function () { stepByDirection(-1); });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () { stepByDirection(1); });
    }

    // Live rAF-throttled scroll sync (skips during scripted smooth scroll to prevent Safari stutter)
    track.addEventListener('scroll', function () {
      updateScrollabilityHints();
      if (!pendingTargetSlide && !rafId) {
        rafId = requestAnimationFrame(function () {
          rafId = 0;
          if (pendingTargetSlide) return;
          setActiveDot(findNearestStopIdx(track.scrollLeft));
        });
      }
      if (!('onscrollend' in window)) {
        clearTimeout(settleTimer);
        settleTimer = window.setTimeout(function () {
          onScrollSettled(false);
        }, 140);
      }
    }, { passive: true });

    if ('onscrollend' in window) {
      track.addEventListener('scrollend', function () {
        clearTimeout(settleTimer);
        onScrollSettled(false);
      }, { passive: true });
    }

    // Desktop Mouse Click-and-Drag Swipe (preserves native touch/trackpad physics)
    let startX = 0;
    let startScrollLeft = 0;
    let lastX = 0;
    let lastTime = 0;
    let velocityX = 0;
    let movedPx = 0;
    let activePointerId = null;
    let suppressNextClick = false;

    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (track.classList.contains('gmb-fits')) return;
      if (e.target.closest('button, a, input, textarea, select')) return;

      activePointerId = e.pointerId;
      isDragging = false;
      suppressNextClick = false;
      startX = e.clientX;
      lastX = e.clientX;
      lastTime = performance.now();
      velocityX = 0;
      movedPx = 0;
      startScrollLeft = track.scrollLeft;
      pendingTargetSlide = null;
    });

    track.addEventListener('pointermove', function (e) {
      if (activePointerId === null || e.pointerId !== activePointerId) return;
      const dx = e.clientX - startX;
      movedPx = Math.max(movedPx, Math.abs(dx));

      if (!isDragging && movedPx > 6) {
        isDragging = true;
        suppressNextClick = true;
        track.classList.add('gmb-dragging');
        try { track.setPointerCapture(e.pointerId); } catch (_) {}
      }

      if (isDragging) {
        e.preventDefault();
        const now = performance.now();
        const dt = Math.max(1, now - lastTime);
        velocityX = (e.clientX - lastX) / dt;
        lastX = e.clientX;
        lastTime = now;
        track.scrollLeft = startScrollLeft - dx;
      }
    });

    function finishPointerDrag(e) {
      if (activePointerId === null || (e && e.pointerId !== undefined && e.pointerId !== activePointerId)) return;
      const wasDragging = isDragging;
      const pid = activePointerId;
      activePointerId = null;
      isDragging = false;

      if (wasDragging) {
        try { track.releasePointerCapture(pid); } catch (_) {}
        track.classList.remove('gmb-dragging');
        const projected = track.scrollLeft - velocityX * 165;
        const targetSlide = findNearestSlideAt(projected);
        scrollToSlide(targetSlide, false);
        window.setTimeout(function () { suppressNextClick = false; }, 80);
      }
    }

    track.addEventListener('pointerup', finishPointerDrag);
    track.addEventListener('pointercancel', finishPointerDrag);
    track.addEventListener('click', function (e) {
      if (suppressNextClick) {
        e.preventDefault();
        e.stopPropagation();
        suppressNextClick = false;
      }
    }, true);

    // Pause autoplay on hover / focus / expanded Read More / hidden tab
    root.addEventListener('pointerenter', function () { isHovered = true; });
    root.addEventListener('pointerleave', function () { isHovered = false; });
    root.addEventListener('focusin', function () { isFocused = true; });
    root.addEventListener('focusout', function (e) {
      if (!root.contains(e.relatedTarget)) isFocused = false;
    });

    function startAutoplay() {
      clearInterval(autoplayTimer);
      if (!carouselOpts.autoplay || userPaused || slides.length < 2) return;
      const intervalMs = Math.min(15000, Math.max(2200, Number(carouselOpts.autoplaySpeed) || 4500));
      autoplayTimer = window.setInterval(function () {
        if (userPaused || isHovered || isFocused || isDragging || hasExpandedCard) return;
        if (document.hidden || prefersReducedMotion()) return;
        if (track.classList.contains('gmb-fits')) return;
        stepByDirection(1);
      }, intervalMs);
    }

    let resizeObserver = null;
    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(function () {
        updateScrollabilityHints();
      });
      resizeObserver.observe(track);
    }

    // Initial sync (silent — does not announce on load per modern-web-guidance)
    onScrollSettled(true);
    startAutoplay();

    return {
      setHasExpanded: function (val) { hasExpandedCard = Boolean(val); },
      destroy: function () {
        clearInterval(autoplayTimer);
        clearTimeout(settleTimer);
        if (rafId) cancelAnimationFrame(rafId);
        if (resizeObserver) resizeObserver.disconnect();
      }
    };
  }

  function parseOptionalInt(raw, minVal, maxVal) {
    if (raw === null || raw === undefined || String(raw).trim() === '') return null;
    const n = parseInt(String(raw).trim(), 10);
    if (!Number.isFinite(n)) return null;
    return Math.min(maxVal, Math.max(minVal, n));
  }

  function wireGridPagination(root, container, reviews, cardOpts, gridOpts) {
    const gridEl = root.querySelector('.gmb-grid');
    const actionsEl = root.querySelector('.gmb-grid-actions');
    const statusEl = root.querySelector('.gmb-grid-status');
    if (!gridEl || !actionsEl || !Array.isArray(reviews)) return null;

    const desktopInitial = gridOpts.desktopInitial;
    const mobileInitial = gridOpts.mobileInitial;
    const t = gridOpts.t || EN_I18N;
    let visibleCount = gridOpts.initialVisible;
    let userInteracted = false;

    function getCurrentInitial() {
      const cw = container.clientWidth || window.innerWidth || 1024;
      return cw < 640 ? mobileInitial : desktopInitial;
    }

    function syncGridClass() {
      gridEl.classList.toggle('gmb-grid-even', visibleCount === 2 || visibleCount === 4);
    }

    function appendCards(startIdx, endIdx) {
      if (endIdx <= startIdx) return;
      const tmp = document.createElement('div');
      let html = '';
      for (let i = startIdx; i < endIdx; i++) {
        html += buildCardHtml(reviews[i], i, cardOpts);
      }
      tmp.innerHTML = html;
      while (tmp.firstChild) {
        gridEl.appendChild(tmp.firstChild);
      }
      wireAvatarFallbacks(gridEl);
      wireReadMore(gridEl);
    }

    function trimCardsTo(targetCount) {
      while (gridEl.children.length > targetCount) {
        gridEl.removeChild(gridEl.lastElementChild);
      }
    }

    function renderActions() {
      const currentInitial = getCurrentInitial();
      const remaining = Math.max(0, reviews.length - visibleCount);
      if (remaining > 0) {
        actionsEl.style.display = 'flex';
        actionsEl.innerHTML =
          '<button type="button" class="gmb-load-more-btn" data-gmb-load-more>' +
            '<span>' + escapeHtml(t.loadMoreReviews) + ' (' + remaining + ')</span>' +
            CHEVRON_DOWN_SVG +
          '</button>';
        const loadBtn = actionsEl.querySelector('[data-gmb-load-more]');
        if (loadBtn) {
          loadBtn.addEventListener('click', function () {
            userInteracted = true;
            const prevCount = visibleCount;
            const step = Math.max(1, getCurrentInitial() || 6);
            visibleCount = Math.min(reviews.length, visibleCount + step);
            appendCards(prevCount, visibleCount);
            syncGridClass();
            if (statusEl) statusEl.textContent = visibleCount + ' / ' + reviews.length;
            renderActions();
          });
        }
      } else if (userInteracted && currentInitial > 0 && reviews.length > currentInitial) {
        actionsEl.style.display = 'flex';
        actionsEl.innerHTML =
          '<button type="button" class="gmb-load-more-btn gmb-load-less-btn" data-gmb-load-less>' +
            '<span>' + escapeHtml(t.showLess) + '</span>' +
          '</button>';
        const lessBtn = actionsEl.querySelector('[data-gmb-load-less]');
        if (lessBtn) {
          lessBtn.addEventListener('click', function () {
            userInteracted = false;
            const targetInit = getCurrentInitial();
            visibleCount = (targetInit > 0 && reviews.length > targetInit) ? targetInit : reviews.length;
            trimCardsTo(visibleCount);
            syncGridClass();
            if (statusEl) statusEl.textContent = visibleCount + ' / ' + reviews.length;
            renderActions();
            if (root.getBoundingClientRect().top < 0) {
              root.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
            }
          });
        }
      } else {
        actionsEl.innerHTML = '';
        actionsEl.style.display = 'none';
      }
    }

    renderActions();

    let resizeObserver = null;
    if (typeof ResizeObserver === 'function' && desktopInitial !== mobileInitial) {
      resizeObserver = new ResizeObserver(function () {
        if (userInteracted) return;
        const nextInit = getCurrentInitial();
        const nextVisible = (nextInit > 0 && reviews.length > nextInit) ? nextInit : reviews.length;
        if (nextVisible === visibleCount) return;
        if (nextVisible > visibleCount) {
          appendCards(visibleCount, nextVisible);
        } else {
          trimCardsTo(nextVisible);
        }
        visibleCount = nextVisible;
        syncGridClass();
        renderActions();
      });
      resizeObserver.observe(container);
    }

    return {
      destroy: function () {
        if (resizeObserver) resizeObserver.disconnect();
      }
    };
  }

  function wireInteractions(root, container, data, cardOpts, carouselOpts, gridOpts) {
    wireAvatarFallbacks(root);
    const engine = wireCarouselEngine(root, carouselOpts || {});
    const gridEngine = gridOpts ? wireGridPagination(root, container, data.reviews || [], cardOpts, gridOpts) : null;

    wireReadMore(root, function () {
      if (engine) {
        const anyExpanded = Boolean(root.querySelector('.gmb-more-btn[data-expanded="1"]'));
        engine.setHasExpanded(anyExpanded);
      }
    });

    root.querySelectorAll('[data-gmb-open-drawer]').forEach(function (trigger) {
      if (trigger.getAttribute('data-gmb-bound') === '1') return;
      trigger.setAttribute('data-gmb-bound', '1');
      trigger.addEventListener('click', function () {
        openReviewsDrawer(root, data, cardOpts, trigger);
      });
      if (trigger.tagName !== 'BUTTON' && trigger.tagName !== 'A') {
        trigger.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openReviewsDrawer(root, data, cardOpts, trigger);
          }
        });
      }
    });

    if (engine && gridEngine) {
      return {
        destroy: function () {
          engine.destroy();
          gridEngine.destroy();
        }
      };
    }
    return engine || gridEngine;
  }

  function openReviewsDrawer(root, data, cardOpts, triggerEl) {
    let backdrop = document.getElementById('gmbsync-global-drawer');
    if (backdrop) backdrop.remove();

    const prevFocus = triggerEl || document.activeElement;
    const loc = data.location || {};
    const reviews = Array.isArray(data.reviews) ? data.reviews : [];
    const writeUrl = safeUrl(loc.write_review_url);
    const bizName = loc.business_name || loc.name || 'Google Reviews';
    const avgNum = Number(loc.average_rating ?? loc.rating ?? 5);
    const totalNum = Number(loc.total_reviews ?? loc.review_count ?? reviews.length);
    const t = cardOpts.t;
    const locale = cardOpts.locale || 'en';

    backdrop = document.createElement('div');
    backdrop.id = 'gmbsync-global-drawer';
    let drawerClasses = 'gmb-root gmb-drawer-backdrop';
    if (root.classList.contains('gmb-dark')) drawerClasses += ' gmb-dark';
    if (root.classList.contains('gmb-editorial')) drawerClasses += ' gmb-editorial';
    if (root.classList.contains('gmb-radius-soft')) drawerClasses += ' gmb-radius-soft';
    else if (root.classList.contains('gmb-radius-sharp')) drawerClasses += ' gmb-radius-sharp';
    backdrop.className = drawerClasses;
    backdrop.style.setProperty('--gmb-accent', root.style.getPropertyValue('--gmb-accent') || '#2563eb');
    backdrop.style.setProperty('--gmb-accent-fg', root.style.getPropertyValue('--gmb-accent-fg') || '#ffffff');
    backdrop.style.setProperty('--gmb-accent-ink', root.style.getPropertyValue('--gmb-accent-ink') || '#1d4ed8');

    function renderDrawerCards(minStar) {
      const list = minStar ? reviews.filter(function (r) { return Number(r.star_rating || 5) === minStar; }) : reviews;
      if (!list.length) {
        return '<div style="font-size:13px;color:var(--gmb-muted);text-align:center;padding:28px 0;">' + escapeHtml(t.noMatches) + '</div>';
      }
      return list.map(function (r, i) { return buildCardHtml(r, i, cardOpts); }).join('');
    }

    backdrop.innerHTML =
      '<div class="gmb-drawer" role="dialog" aria-modal="true" aria-label="' + escapeHtml(bizName + ' ' + t.googleReviews) + '">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">' +
          '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
            (cardOpts.showGoogleIcon !== false ? '<div class="gmb-header-badge">' + GOOGLE_G_SVG + '</div>' : '') +
            '<div style="min-width:0;">' +
              '<div class="gmb-title-row"><span class="gmb-biz-title">' + escapeHtml(bizName) + '</span>' + (cardOpts.showVerified !== false ? VERIFIED_CHECK_SVG : '') + '</div>' +
              '<div class="gmb-summary-row"><span class="gmb-rating-num">' + avgNum.toFixed(1) + '</span>' + renderStarsSvg(avgNum) + '<span>(' + escapeHtml(totalNum.toLocaleString(locale) + ' ' + t.reviewsWord) + ')</span></div>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="gmb-nav-btn" data-gmb-close-drawer aria-label="' + escapeHtml(t.closeDrawer) + '">&times;</button>' +
        '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
          '<div class="gmb-drawer-filters" role="group" aria-label="' + escapeHtml(t.googleReviews) + '">' +
            '<button type="button" class="gmb-filter-pill" data-drawer-star="0" aria-pressed="true">' + escapeHtml(t.all) + ' (' + reviews.length + ')</button>' +
            '<button type="button" class="gmb-filter-pill" data-drawer-star="5" aria-pressed="false">5 \u2605</button>' +
            '<button type="button" class="gmb-filter-pill" data-drawer-star="4" aria-pressed="false">4 \u2605</button>' +
          '</div>' +
          (cardOpts.showWriteReviewCta !== false && writeUrl ? '<a class="gmb-cta-btn" href="' + writeUrl + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(t.writeReview) + '</a>' : '') +
        '</div>' +
        '<div class="gmb-drawer-list" style="display:flex;flex-direction:column;gap:12px;">' +
          renderDrawerCards(0) +
        '</div>' +
      '</div>';

    const inerted = [];
    Array.from(document.body.children).forEach(function (child) {
      if (child !== backdrop && !child.inert) {
        child.inert = true;
        inerted.push(child);
      }
    });
    document.body.appendChild(backdrop);

    const drawerEl = backdrop.querySelector('.gmb-drawer');
    function getFocusable() {
      if (!drawerEl) return [];
      return Array.from(drawerEl.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(function (el) {
        return el.offsetParent !== null;
      });
    }

    function closeDrawer() {
      backdrop.classList.remove('gmb-open');
      document.removeEventListener('keydown', onKeyDown, true);
      inerted.forEach(function (el) { el.inert = false; });
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      if (prevFocus && typeof prevFocus.focus === 'function' && prevFocus.isConnected) {
        prevFocus.focus();
      }
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDrawer();
        return;
      }
      if (e.key === 'Tab') {
        const focusables = getFocusable();
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !drawerEl.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !drawerEl.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', onKeyDown, true);

    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop || e.target.closest('[data-gmb-close-drawer]')) {
        closeDrawer();
      }
    });

    const listEl = backdrop.querySelector('.gmb-drawer-list');
    backdrop.querySelectorAll('[data-drawer-star]').forEach(function (pill) {
      pill.addEventListener('click', function () {
        const star = Number(pill.getAttribute('data-drawer-star')) || 0;
        backdrop.querySelectorAll('[data-drawer-star]').forEach(function (p) {
          p.setAttribute('aria-pressed', p === pill ? 'true' : 'false');
        });
        if (listEl) {
          listEl.innerHTML = renderDrawerCards(star);
          wireAvatarFallbacks(listEl);
          wireReadMore(listEl);
        }
      });
    });

    wireAvatarFallbacks(backdrop);
    wireReadMore(backdrop);
    backdrop.classList.add('gmb-open');

    const closeBtn = backdrop.querySelector('[data-gmb-close-drawer]');
    if (closeBtn) closeBtn.focus();
  }

  function mountIntoContainer(container, root, customCss) {
    container.innerHTML = '';
    const shadow = getShadowMount(container);
    if (shadow) {
      shadow.innerHTML = '';
      const baseStyle = document.createElement('style');
      baseStyle.setAttribute('data-gmb-base', '1');
      baseStyle.textContent = WIDGET_CSS;
      shadow.appendChild(baseStyle);
      if (customCss) {
        const customStyle = document.createElement('style');
        customStyle.setAttribute('data-gmb-custom-css', '1');
        customStyle.textContent = customCss;
        shadow.appendChild(customStyle);
      }
      shadow.appendChild(root);
      return;
    }
    if (customCss) {
      let scopeAttr = container.getAttribute('data-gmb-scope');
      if (!scopeAttr) {
        scopeAttr = 'gmb-s-' + (++scopeSeq);
        container.setAttribute('data-gmb-scope', scopeAttr);
      }
      const fallbackStyle = document.createElement('style');
      fallbackStyle.setAttribute('data-gmb-custom-css', '1');
      fallbackStyle.textContent = scopeCustomCss(customCss, scopeAttr);
      container.appendChild(fallbackStyle);
    }
    container.appendChild(root);
  }

  function renderThemeEditorPlaceholder(container) {
    injectStyles();
    const root = document.createElement('div');
    root.className = 'gmb-root';
    root.innerHTML =
      '<div class="gmb-setup-card">' +
        '<div style="display:flex;align-items:center;gap:12px;">' +
          '<div class="gmb-header-badge">' + GOOGLE_G_SVG + '</div>' +
          '<div>' +
            '<p class="gmb-biz-title">GMBSync Google Reviews</p>' +
            '<div class="gmb-summary-row">Open the GMBSync app in Shopify Admin and connect your Google Business Profile to display live reviews here.</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    mountIntoContainer(container, root, '');
  }

  function parseReviewTs(r) {
    const raw = r && (r.published_at_iso || r.published_at || r.review_created_at || r.created_at || r.date);
    if (!raw) return 0;
    if (typeof raw === 'number') return raw < 1e12 ? raw * 1000 : raw;
    const s = String(raw).trim();
    if (/^\d{9,13}$/.test(s)) {
      const n = Number(s);
      return n < 1e12 ? n * 1000 : n;
    }
    const ts = Date.parse(/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(s) ? s.replace(/\s+/, 'T') + 'Z' : s);
    return Number.isFinite(ts) ? ts : 0;
  }

  function filterAndSortReviews(rawList, container, w, isWatermarked) {
    let list = Array.isArray(rawList) ? rawList.slice() : [];
    const minAttr = container.getAttribute('data-min-stars');
    if (!isWatermarked && minAttr !== null && minAttr !== '') {
      const minVal = Number(minAttr);
      if (Number.isFinite(minVal) && minVal >= 1 && minVal <= 5) {
        list = list.filter(function (r) { return Number(r.star_rating || 5) >= minVal; });
      }
    }
    const hideTextless = parseBoolAttr(container.getAttribute('data-hide-textless'), w.hide_textless === true || w.hide_textless === 1);
    if (hideTextless) {
      list = list.filter(function (r) { return String(r.comment || '').trim().length > 0; });
    }
    const incRaw = container.getAttribute('data-include-keywords') || container.getAttribute('data-keyword') || w.include_keywords || '';
    const incTerms = String(incRaw).split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    if (incTerms.length) {
      list = list.filter(function (r) {
        const hay = (String(r.comment || '') + ' ' + String(r.reviewer_name || '')).toLowerCase();
        return incTerms.some(function (term) { return hay.indexOf(term) !== -1; });
      });
    }
    const excRaw = container.getAttribute('data-exclude-keywords') || w.exclude_keywords || '';
    const excTerms = String(excRaw).split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    if (excTerms.length) {
      list = list.filter(function (r) {
        const hay = String(r.comment || '').toLowerCase();
        return !excTerms.some(function (term) { return hay.indexOf(term) !== -1; });
      });
    }
    const sortMode = (container.getAttribute('data-sort') || w.sort_by || '').trim().toLowerCase();
    if (sortMode === 'newest' || sortMode === 'highest' || sortMode === 'pinned_newest') {
      list = list.map(function (r, idx) { return { r: r, idx: idx, ts: parseReviewTs(r) }; });
      list.sort(function (a, b) {
        if (sortMode === 'pinned_newest') {
          const pinDiff = (Number(b.r.is_pinned) === 1 ? 1 : 0) - (Number(a.r.is_pinned) === 1 ? 1 : 0);
          if (pinDiff !== 0) return pinDiff;
        }
        if (sortMode === 'highest') {
          const starDiff = (Number(b.r.star_rating) || 0) - (Number(a.r.star_rating) || 0);
          if (starDiff !== 0) return starDiff;
        }
        if (b.ts !== a.ts) return b.ts - a.ts;
        return a.idx - b.idx;
      });
      list = list.map(function (x) { return x.r; });
    }
    const maxAttr = container.getAttribute('data-max-reviews');
    const maxVal = Number(maxAttr !== null && maxAttr !== '' ? maxAttr : w.max_reviews);
    if (Number.isFinite(maxVal) && maxVal > 0) {
      list = list.slice(0, Math.min(50, Math.floor(maxVal)));
    }
    return list;
  }

  function renderWidget(container, key, data) {
    if (!container) return;
    const prevCleanup = CLEANUPS.get(container);
    if (prevCleanup && typeof prevCleanup.destroy === 'function') {
      prevCleanup.destroy();
    }

    injectStyles();
    const w = data.widget || {};
    const loc = data.location || {};
    const isWatermarked = Boolean(w.is_watermarked === true || data.watermark === true);
    const rawReviews = Array.isArray(data.reviews) ? data.reviews : [];
    const reviews = filterAndSortReviews(rawReviews, container, w, isWatermarked);
    const filteredData = Object.assign({}, data, { reviews: reviews });

    const layout = (container.getAttribute('data-layout') || w.layout_type || w.type || 'carousel').toLowerCase();
    const theme = (container.getAttribute('data-theme') || w.theme || 'light').toLowerCase();
    const accent = isWatermarked
      ? sanitizeHex(w.accent_color, '#2563eb')
      : sanitizeHex(container.getAttribute('data-accent') || w.accent_color, '#2563eb');
    const position = (container.getAttribute('data-position') || '').toLowerCase();
    const cornerStyle = (container.getAttribute('data-radius') || w.corner_style || 'rounded').toLowerCase();
    const headerStyle = (container.getAttribute('data-header') || w.header_style || 'full').toLowerCase();
    const rawCardStyle = (container.getAttribute('data-card-style') || w.card_style || 'default').toLowerCase();
    const cardStyle = rawCardStyle === 'editorial' ? 'editorial' : 'default';
    const rawDateFormat = (container.getAttribute('data-date-format') || w.date_format || 'relative').toLowerCase();
    const dateFormat = rawDateFormat === 'exact' ? 'exact' : 'relative';
    const locInfo = resolveLocale(container, w);
    const t = locInfo.t;
    const locale = locInfo.locale;

    const autoplay = parseBoolAttr(container.getAttribute('data-autoplay'), w.autoplay !== false);
    const autoplaySpeed = Number(container.getAttribute('data-autoplay-speed') || w.autoplay_speed || 4500);
    const showControls = parseBoolAttr(container.getAttribute('data-controls'), w.show_controls !== false);

    const avgVal = Number(loc.average_rating ?? loc.rating ?? 5);
    const avg = avgVal.toFixed(1);
    const totalCount = Number(loc.total_reviews ?? loc.review_count ?? reviews.length ?? 0);
    const bizName = loc.business_name || loc.name || t.verifiedOnGoogle;
    const writeUrl = safeUrl(loc.write_review_url);

    const showGoogleIcon = parseBoolAttr(container.getAttribute('data-show-google-icon'), w.show_google_icon !== false);
    const showWriteReviewCta = parseBoolAttr(
      container.getAttribute('data-show-write-review'),
      w.show_write_review_cta !== false && w.show_write_review_cta !== 0 && w.show_write_review_cta !== '0'
    );
    const customCss = sanitizeCustomCss(w.custom_css || data.custom_css || '');
    const cardOpts = {
      showPhoto: parseBoolAttr(container.getAttribute('data-show-reviewer-photo'), w.show_reviewer_photo !== false),
      showDate: parseBoolAttr(container.getAttribute('data-show-date'), w.show_date !== false),
      showGoogleIcon: showGoogleIcon,
      showVerified: parseBoolAttr(container.getAttribute('data-show-verified-badge'), w.show_verified_badge !== false),
      showOwnerReplies: parseBoolAttr(container.getAttribute('data-show-owner-replies'), w.show_owner_replies !== false),
      showWriteReviewCta: showWriteReviewCta,
      cardStyle: cardStyle,
      dateFormat: dateFormat,
      t: t,
      locale: locale
    };

    const carouselOpts = {
      autoplay: autoplay,
      autoplaySpeed: autoplaySpeed,
      showControls: showControls,
      t: t
    };

    injectJsonLd(container, key, loc, rawReviews, w.enable_rich_snippet !== false);

    const root = document.createElement('div');
    let rootClasses = 'gmb-root' + (theme === 'dark' ? ' gmb-dark' : '');
    if (cardStyle === 'editorial') rootClasses += ' gmb-editorial';
    if (headerStyle === 'hidden') rootClasses += ' gmb-header-hidden';
    if (cornerStyle === 'soft') rootClasses += ' gmb-radius-soft';
    else if (cornerStyle === 'sharp') rootClasses += ' gmb-radius-sharp';
    if (layout === 'badge' && (position === 'bottom-left' || position === 'bottom-right')) {
      rootClasses += position === 'bottom-left' ? ' gmb-floating-left' : ' gmb-floating-right';
    }
    const accentTokens = computeAccentTokens(accent, theme);
    root.className = rootClasses;
    root.style.setProperty('--gmb-accent', accentTokens.accent);
    root.style.setProperty('--gmb-accent-fg', accentTokens.fg);
    root.style.setProperty('--gmb-accent-ink', accentTokens.ink);

    const countStr = totalCount.toLocaleString(locale);
    const showWatermark = isWatermarked && (key !== 'preview' || w.is_watermarked === true || data.watermark === true);
    const watermarkHtml = showWatermark
      ? '<div class="gmb-watermark"' + (layout === 'badge' ? ' style="text-align:center;margin-top:4px;"' : '') + '><a href="https://gmbsync.com/" target="_blank" rel="noopener">' + escapeHtml(t.verifiedBy) + '</a></div>'
      : '';

    if (layout === 'badge') {
      root.innerHTML =
        '<button type="button" class="gmb-badge" data-gmb-open-drawer aria-label="' + escapeHtml(bizName + ' ' + avg + ' / 5 - ' + t.viewReviews) + '">' +
          (showGoogleIcon ? GOOGLE_G_SVG : '') +
          '<div>' +
            '<div style="display:flex;align-items:center;gap:6px;">' +
              '<span class="gmb-rating-num">' + avg + '</span>' +
              renderStarsSvg(avgVal) +
            '</div>' +
            '<div style="font-size:11.5px;color:var(--gmb-muted);font-weight:500;">' +
              escapeHtml(totalCount > 0 ? t.basedOn.replace('{n}', countStr) : t.verifiedOnGoogle) +
            '</div>' +
          '</div>' +
        '</button>' +
        watermarkHtml;
    } else if (layout === 'strip') {
      root.innerHTML =
        '<div class="gmb-strip">' +
          '<div class="gmb-strip-left">' +
            (showGoogleIcon ? GOOGLE_G_SVG : '<span class="gmb-source-text">Google</span>') +
            '<span class="gmb-rating-num">' + avg + ' / 5</span>' +
            renderStarsSvg(avgVal) +
            '<span style="color:var(--gmb-muted);font-size:12.5px;">' +
              escapeHtml(totalCount > 0 ? countStr + ' ' + t.googleReviews : t.verifiedOnGoogle) +
            '</span>' +
            (cardOpts.showVerified ? '<span class="gmb-verified">&#10003; ' + escapeHtml(t.verified) + '</span>' : '') +
          '</div>' +
          '<button type="button" class="gmb-more-btn" data-gmb-open-drawer style="margin:0;">' + escapeHtml(t.readReviews) + ' &rarr;</button>' +
        '</div>' +
        watermarkHtml;
    } else {
      const isCarousel = layout !== 'grid';
      const writeBtn = showWriteReviewCta
        ? (writeUrl
            ? '<a class="gmb-cta-btn" href="' + writeUrl + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(t.writeReview) + '</a>'
            : '<button type="button" class="gmb-cta-btn" data-gmb-open-drawer>' + escapeHtml(t.viewReviews) + '</button>')
        : '';
      const actionsHtml = writeBtn ? '<div class="gmb-header-actions">' + writeBtn + '</div>' : '';

      const countLabel = totalCount > 0
        ? '<button type="button" class="gmb-count-btn" data-gmb-open-drawer>' + escapeHtml(countStr + ' ' + t.googleReviews) + '</button>'
        : '<span>' + escapeHtml(t.verifiedOnGoogle) + '</span>';

      let headerHtml = '';
      if (headerStyle === 'hidden') {
        headerHtml = '';
      } else if (headerStyle === 'compact') {
        headerHtml =
          '<div class="gmb-header gmb-header-compact">' +
            '<div class="gmb-header-left">' +
              (showGoogleIcon ? '<div class="gmb-header-badge">' + GOOGLE_G_SVG + '</div>' : '') +
              '<div class="gmb-summary-row">' +
                '<span class="gmb-rating-num">' + avg + '</span>' +
                renderStarsSvg(avgVal) +
                '<span>&bull;</span>' +
                countLabel +
              '</div>' +
            '</div>' +
            actionsHtml +
          '</div>';
      } else {
        headerHtml =
          '<div class="gmb-header">' +
            '<div class="gmb-header-left">' +
              (showGoogleIcon ? '<div class="gmb-header-badge">' + GOOGLE_G_SVG + '</div>' : '') +
              '<div style="min-width:0;">' +
                '<div class="gmb-title-row">' +
                  '<p class="gmb-biz-title">' + escapeHtml(bizName) + '</p>' +
                  (cardOpts.showVerified ? VERIFIED_CHECK_SVG : '') +
                '</div>' +
                '<div class="gmb-summary-row">' +
                  '<span class="gmb-rating-num">' + avg + '</span>' +
                  renderStarsSvg(avgVal) +
                  '<span>&bull;</span>' +
                  countLabel +
                '</div>' +
              '</div>' +
            '</div>' +
            actionsHtml +
          '</div>';
      }

      let gridOpts = null;
      let bodyHtml = '';
      if (!reviews.length) {
        bodyHtml = rawReviews.length
          ? '<p class="gmb-comment" style="text-align:center;padding:18px 0;color:var(--gmb-muted);">' + escapeHtml(t.noMatches) + '</p>'
          : '';
      } else if (isCarousel) {
        const includeEndCard = reviews.length >= 3 && (totalCount > reviews.length || reviews.length >= 6);
        const totalSlides = reviews.length + (includeEndCard ? 1 : 0);

        const slidesHtml = reviews.map(function (r, i) {
          const pos = (i + 1) + ' / ' + totalSlides;
          const reviewerLabel = escapeHtml(r.reviewer_name || ('#' + (i + 1)));
          return (
            '<div class="gmb-slide" role="group" aria-roledescription="slide" aria-label="' + pos + '" data-marker-name="' + reviewerLabel + '">' +
              buildCardHtml(r, i, cardOpts) +
            '</div>'
          );
        }).join('');

        const endSlideHtml = includeEndCard
          ? '<div class="gmb-slide" role="group" aria-roledescription="slide" aria-label="' + totalSlides + ' / ' + totalSlides + '" data-marker-name="' + escapeHtml(t.viewAllReviews) + '">' +
              '<button type="button" class="gmb-end-card" data-gmb-open-drawer>' +
                '<span class="gmb-end-icon">' + ARROW_RIGHT_SVG + '</span>' +
                '<span style="font-size:14px;font-weight:700;color:var(--gmb-text);">' + escapeHtml(t.viewAllReviews) + '</span>' +
                '<span style="font-size:12px;color:var(--gmb-muted);">' + escapeHtml(t.readAllVerified.replace('{n}', countStr)) + '</span>' +
              '</button>' +
            '</div>'
          : '';

        const controlsHtml = (showControls && totalSlides > 1)
          ? '<div class="gmb-carousel-controls">' +
              '<button type="button" class="gmb-nav-btn" data-gmb-prev aria-label="Previous">' + CHEVRON_LEFT_SVG + '</button>' +
              '<button type="button" class="gmb-nav-btn" data-gmb-next aria-label="Next">' + CHEVRON_RIGHT_SVG + '</button>' +
            '</div>'
          : '';

        bodyHtml =
          '<section class="gmb-carousel-stage" aria-roledescription="carousel" aria-label="' + escapeHtml(bizName) + '">' +
            controlsHtml +
            '<div class="gmb-carousel" tabindex="0" role="group">' +
              slidesHtml +
              endSlideHtml +
            '</div>' +
            '<p class="gmb-sr-only gmb-carousel-status" role="status" aria-live="polite"></p>' +
            '<nav class="gmb-markers" aria-label="' + escapeHtml(t.slidesLabel) + '"></nav>' +
          '</section>';
      } else {
        const desktopOverride = parseOptionalInt(container.getAttribute('data-initial-reviews'), 0, 50);
        let desktopInitial = 6;
        if (desktopOverride !== null) {
          desktopInitial = desktopOverride;
        } else if (w && w.grid_initial_count !== undefined && w.grid_initial_count !== null && String(w.grid_initial_count).trim() !== '') {
          const parsedW = parseInt(w.grid_initial_count, 10);
          if (Number.isFinite(parsedW)) desktopInitial = Math.min(50, Math.max(0, parsedW));
        }
        const mobileOverride = parseOptionalInt(container.getAttribute('data-mobile-initial-reviews'), 0, 50);
        const mobileInitial = mobileOverride !== null ? mobileOverride : (desktopInitial > 0 ? Math.min(desktopInitial, 3) : 0);

        const cw = container.clientWidth || window.innerWidth || 1024;
        const initialCount = cw < 640 ? mobileInitial : desktopInitial;
        const initialVisible = (initialCount > 0 && reviews.length > initialCount) ? initialCount : reviews.length;
        const initialReviews = reviews.slice(0, initialVisible);
        const gridCls = (initialVisible === 2 || initialVisible === 4) ? 'gmb-grid gmb-grid-even' : 'gmb-grid';

        gridOpts = {
          desktopInitial: desktopInitial,
          mobileInitial: mobileInitial,
          initialVisible: initialVisible,
          t: t
        };

        bodyHtml =
          '<div class="' + gridCls + '">' +
            initialReviews.map(function (r, i) { return buildCardHtml(r, i, cardOpts); }).join('') +
          '</div>' +
          '<div class="gmb-grid-actions" style="display:none;"></div>' +
          '<p class="gmb-sr-only gmb-grid-status" role="status" aria-live="polite"></p>';
      }

      root.innerHTML = headerHtml + bodyHtml + watermarkHtml;
    }

    mountIntoContainer(container, root, customCss);
    const engine = wireInteractions(root, container, filteredData, cardOpts, carouselOpts, typeof gridOpts !== 'undefined' ? gridOpts : null);
    if (engine) CLEANUPS.set(container, engine);
  }

  function fetchJsonDedup(url) {
    if (INFLIGHT.has(url)) return INFLIGHT.get(url);
    const promise = fetch(url)
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('Widget fetch failed')); })
      .finally(function () {
        setTimeout(function () { INFLIGHT.delete(url); }, 2000);
      });
    INFLIGHT.set(url, promise);
    return promise;
  }

  function loadContainer(container) {
    if (!container || container.getAttribute('data-gmb-loaded') === '1') return;

    const widgetId = (container.getAttribute('data-widget-id') || container.getAttribute('data-location-id') || '').trim();
    const shopDomain = (container.getAttribute('data-shop') || container.getAttribute('data-shop-domain') || (window.Shopify && window.Shopify.shop) || '').trim();
    if (!widgetId && !shopDomain) return;

    container.setAttribute('data-gmb-loaded', '1');
    if (!container.style.minHeight) {
      const hintLayout = (container.getAttribute('data-layout') || '').toLowerCase();
      container.style.minHeight = hintLayout === 'strip' ? '54px' : (hintLayout === 'badge' ? 'auto' : '240px');
    }

    const qs = new URLSearchParams();
    const minStars = container.getAttribute('data-min-stars');
    const maxReviews = container.getAttribute('data-max-reviews');
    const hasClientFilters = Boolean(
      container.getAttribute('data-hide-textless') ||
      container.getAttribute('data-include-keywords') ||
      container.getAttribute('data-keyword') ||
      container.getAttribute('data-exclude-keywords') ||
      container.getAttribute('data-sort')
    );
    const attrLang = normalizeLangTag(container.getAttribute('data-lang'));
    const docLang = normalizeLangTag(document.documentElement && document.documentElement.lang);
    if (minStars) qs.set('min_stars', minStars);
    if (hasClientFilters) {
      qs.set('max_reviews', '50');
    } else if (maxReviews) {
      qs.set('max_reviews', maxReviews);
    }
    if (attrLang) {
      qs.set('lang', attrLang.slice(0, 12));
    } else if (docLang && !/^en(-|$)/i.test(docLang)) {
      qs.set('lang', docLang.slice(0, 12));
    }
    const suffix = qs.toString() ? '?' + qs.toString() : '';

    const endpoint = widgetId
      ? API_BASE + encodeURIComponent(widgetId) + suffix
      : API_BASE + 'shop/' + encodeURIComponent(shopDomain) + suffix;

    const key = widgetId || shopDomain;

    fetchJsonDedup(endpoint)
      .then(function (data) {
        if (data && data.configured === false) {
          if (window.Shopify && window.Shopify.designMode) {
            renderThemeEditorPlaceholder(container);
          } else {
            container.innerHTML = '';
          }
          return;
        }
        if (data && data.location) {
          renderWidget(container, key, data);
        }
      })
      .catch(function () {
        container.removeAttribute('data-gmb-loaded');
      });
  }

  function initWidgets(scopeRoot) {
    const root = scopeRoot && scopeRoot.querySelectorAll ? scopeRoot : document;
    const nodes = root.querySelectorAll('#gmbsync-widget, [data-widget-id], [data-shop].gmbsync-widget, .gmbsync-widget');
    nodes.forEach(loadContainer);
  }

  window.GMBSyncWidget = { version: '4.7.0', init: initWidgets, render: renderWidget };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initWidgets(document); });
  } else {
    initWidgets(document);
  }

  // Shopify Online Store 2.0 Theme Editor live reload & block preview events
  function handleShopifyThemeEvent(e) {
    if (e && e.target && e.target.querySelectorAll) {
      e.target.querySelectorAll('[data-gmb-loaded]').forEach(function (el) {
        el.removeAttribute('data-gmb-loaded');
      });
      initWidgets(e.target);
    } else {
      initWidgets(document);
    }
  }
  document.addEventListener('shopify:section:load', handleShopifyThemeEvent);
  document.addEventListener('shopify:block:select', handleShopifyThemeEvent);
})();
