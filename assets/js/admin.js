(function () {
  'use strict';

  function getStr(key, fallback) {
    var cfg = window.gmbsyncAdminData || {};
    var map = cfg.i18n || {};
    return map[key] || fallback;
  }

  function postAjax(action, params) {
    var cfg = window.gmbsyncAdminData || {};
    var body = new URLSearchParams();
    body.set('action', action);
    body.set('nonce', cfg.nonce || '');
    Object.keys(params || {}).forEach(function (k) {
      body.set(k, String(params[k]));
    });
    return fetch(cfg.ajaxUrl || window.ajaxurl || '/wp-admin/admin-ajax.php', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      body: body.toString()
    }).then(function (res) {
      return res.json();
    });
  }

  var BUILDER_SAMPLE_REVIEWS = [
    {
      reviewer_name: 'Emily Mitchell',
      relative_time: '2 days ago',
      star_rating: 5,
      comment: 'Fast turnaround and super helpful team. Everything worked cleanly right out of the box.',
      reply_text: 'Thank you Emily! We appreciate your review.'
    },
    {
      reviewer_name: 'David Kowalski',
      relative_time: '1 week ago',
      star_rating: 5,
      comment: 'Clear communication, fair pricing, and great attention to detail from start to finish.',
      reply_text: null
    },
    {
      reviewer_name: 'Sarah Jenkins',
      relative_time: '2 weeks ago',
      star_rating: 5,
      comment: 'Consistently reliable service. Would gladly recommend to anyone.',
      reply_text: 'Thanks Sarah!'
    },
    {
      reviewer_name: 'Marcus Vance',
      relative_time: '3 weeks ago',
      star_rating: 4,
      comment: 'Great experience overall and quick follow-up when we had questions.',
      reply_text: null
    }
  ];

  function refreshBuilderPreview(opts) {
    var wrap = document.getElementById('gmbsyncBuilderPreviewWrap');
    var target = document.getElementById('gmbsyncBuilderPreviewTarget');
    var noteEl = document.getElementById('gmbsyncBuilderPreviewNote');
    if (!wrap || !target) return;

    if (opts.layout === 'invite') {
      wrap.classList.remove('is-dark');
      target.innerHTML = '<p class="gmbsync-preview-empty">' + getStr('invitePreview', 'Review Shield invites embed https://gmbsync.com/review on the frontend.') + '</p>';
      if (noteEl) noteEl.textContent = '';
      return;
    }

    var isDarkPreview = opts.theme === 'dark' || (
      opts.theme === 'auto' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    );
    wrap.classList.toggle('is-dark', Boolean(isDarkPreview));

    if (!window.GMBSyncWidget) {
      target.innerHTML = '';
      return;
    }

    var widgetInput = document.getElementById('gmbsync_default_widget_id');
    var accentInput = document.getElementById('gmbsync_default_accent_color');
    var widgetId = widgetInput ? widgetInput.value.trim().replace(/[^A-Za-z0-9_\-]/g, '') : '';
    var accent = (accentInput && /^#[0-9a-fA-F]{3,8}$/.test(accentInput.value.trim()))
      ? accentInput.value.trim()
      : '#2563eb';

    if (widgetId && typeof window.GMBSyncWidget.init === 'function') {
      if (noteEl) noteEl.textContent = getStr('livePreview', 'Live preview for your Widget ID');
      target.className = 'gmbsync-widget';
      target.removeAttribute('data-gmb-loaded');
      target.removeAttribute('data-gl');
      target.setAttribute('data-widget-id', widgetId);
      target.setAttribute('data-layout', opts.layout);
      target.setAttribute('data-theme', opts.theme);
      target.setAttribute('data-min-stars', opts.stars);
      target.setAttribute('data-card-style', opts.cardStyle);
      target.setAttribute('data-accent', accent);
      target.setAttribute('data-show-write-review', opts.showWriteReview ? 'true' : 'false');
      if (opts.language && opts.language !== 'auto') {
        target.setAttribute('data-lang', opts.language);
      } else {
        target.removeAttribute('data-lang');
      }
      if (opts.layout === 'grid') {
        target.setAttribute('data-initial-reviews', opts.gridInitial);
      } else {
        target.removeAttribute('data-initial-reviews');
      }
      window.GMBSyncWidget.init(wrap);
      return;
    }

    if (typeof window.GMBSyncWidget.render === 'function') {
      if (noteEl) noteEl.textContent = getStr('samplePreview', 'Sample preview (enter your Widget ID to preview live reviews)');
      target.className = '';
      target.removeAttribute('data-widget-id');
      target.removeAttribute('data-gmb-loaded');
      target.removeAttribute('data-gl');
      target.setAttribute('data-layout', opts.layout);
      target.setAttribute('data-theme', opts.theme);
      target.setAttribute('data-card-style', opts.cardStyle);
      target.setAttribute('data-accent', accent);
      target.setAttribute('data-show-write-review', opts.showWriteReview ? 'true' : 'false');
      if (opts.language && opts.language !== 'auto') {
        target.setAttribute('data-lang', opts.language);
      } else {
        target.removeAttribute('data-lang');
      }
      if (opts.layout === 'grid') {
        target.setAttribute('data-initial-reviews', opts.gridInitial);
      } else {
        target.removeAttribute('data-initial-reviews');
      }

      var minStarsNum = parseInt(opts.stars, 10) || 4;
      var filtered = BUILDER_SAMPLE_REVIEWS.filter(function (r) {
        return r.star_rating >= minStarsNum;
      });
      var gridInitNum = parseInt(opts.gridInitial, 10);

      window.GMBSyncWidget.render(target, 'preview', {
        widget: {
          layout_type: opts.layout,
          theme: opts.theme,
          card_style: opts.cardStyle,
          language: opts.language === 'auto' ? '' : opts.language,
          accent_color: accent,
          min_stars: minStarsNum,
          grid_initial_count: Number.isFinite(gridInitNum) ? gridInitNum : 6,
          show_write_review_cta: opts.showWriteReview,
          show_controls: true,
          show_reviewer_photo: true,
          show_date: true,
          show_verified_badge: true,
          show_owner_replies: true,
          enable_rich_snippet: false
        },
        location: {
          business_name: 'Sample Google Business',
          average_rating: 4.9,
          total_reviews: 128,
          write_review_url: 'https://search.google.com/local/writereview'
        },
        reviews: filtered,
        watermark: false
      });
    }
  }

  function updateShortcodeBuilder() {
    var layoutEl = document.getElementById('gmbsyncBuilderLayout');
    var renderEl = document.getElementById('gmbsyncBuilderRender');
    var themeEl = document.getElementById('gmbsyncBuilderTheme');
    var cardStyleEl = document.getElementById('gmbsyncBuilderCardStyle');
    var langEl = document.getElementById('gmbsyncBuilderLanguage');
    var starsEl = document.getElementById('gmbsyncBuilderStars');
    var gridInitEl = document.getElementById('gmbsyncBuilderGridInitial');
    var writeChk = document.getElementById('gmbsyncBuilderShowWriteReview');

    var renderRow = document.getElementById('gmbsyncBuilderRenderRow');
    var themeRow = document.getElementById('gmbsyncBuilderThemeRow');
    var cardStyleRow = document.getElementById('gmbsyncBuilderCardStyleRow');
    var langRow = document.getElementById('gmbsyncBuilderLanguageRow');
    var starsRow = document.getElementById('gmbsyncBuilderStarsRow');
    var gridRow = document.getElementById('gmbsyncBuilderGridRow');
    var writeRow = document.getElementById('gmbsyncBuilderWriteReviewRow');
    var outEl = document.getElementById('gmbsyncBuilderOutput');
    var locInput = document.getElementById('gmbsync_default_location_id');
    if (!layoutEl || !outEl) return;

    var layout = layoutEl.value;
    var renderMode = renderEl ? renderEl.value : 'js';
    var theme = themeEl ? themeEl.value : 'light';
    var cardStyle = cardStyleEl ? cardStyleEl.value : 'default';
    var language = langEl ? langEl.value : 'auto';
    var stars = starsEl ? starsEl.value : '4';
    var gridInitial = gridInitEl ? gridInitEl.value : '6';
    var showWriteReview = writeChk ? Boolean(writeChk.checked) : true;

    if (layout === 'invite') {
      if (renderRow) renderRow.style.display = 'none';
      if (themeRow) themeRow.style.display = 'none';
      if (cardStyleRow) cardStyleRow.style.display = 'none';
      if (langRow) langRow.style.display = 'none';
      if (starsRow) starsRow.style.display = 'none';
      if (gridRow) gridRow.style.display = 'none';
      if (writeRow) writeRow.style.display = 'none';
      var locId = locInput ? locInput.value.trim() : '';
      outEl.textContent = locId ? '[gmbsync_invite id="' + locId + '"]' : '[gmbsync_invite]';
      refreshBuilderPreview({ layout: layout });
      return;
    }

    var isFullLayout = layout === 'carousel' || layout === 'grid' || layout === 'masonry' || layout === 'list' || layout === 'ticker';
    if (renderRow) renderRow.style.display = '';
    if (themeRow) themeRow.style.display = '';
    if (cardStyleRow) cardStyleRow.style.display = isFullLayout ? '' : 'none';
    if (langRow) langRow.style.display = '';
    if (starsRow) starsRow.style.display = layout === 'badge' ? 'none' : '';
    if (gridRow) gridRow.style.display = layout === 'grid' ? '' : 'none';
    if (writeRow) writeRow.style.display = isFullLayout ? '' : 'none';

    if (layout === 'strip' && renderMode !== 'ssr') {
      var stripParts = ['gmbsync_strip'];
      if (theme !== 'light') stripParts.push('theme="' + theme + '"');
      if (stars !== '4') stripParts.push('min_stars="' + stars + '"');
      if (language !== 'auto') stripParts.push('lang="' + language + '"');
      outEl.textContent = '[' + stripParts.join(' ') + ']';
    } else if (layout === 'badge' && renderMode !== 'ssr') {
      var badgeParts = ['gmbsync_badge'];
      if (theme !== 'light') badgeParts.push('theme="' + theme + '"');
      if (language !== 'auto') badgeParts.push('lang="' + language + '"');
      outEl.textContent = '[' + badgeParts.join(' ') + ']';
    } else {
      var parts = ['gmbsync'];
      if (renderMode === 'ssr') parts.push('render="ssr"');
      if (layout !== 'carousel') parts.push('layout="' + layout + '"');
      if (theme !== 'light') parts.push('theme="' + theme + '"');
      if (isFullLayout && cardStyle !== 'default') parts.push('card_style="' + cardStyle + '"');
      if (language !== 'auto') parts.push('lang="' + language + '"');
      if (stars !== '4') parts.push('min_stars="' + stars + '"');
      if (layout === 'grid' && gridInitial !== '6') parts.push('initial_reviews="' + gridInitial + '"');
      if (isFullLayout && !showWriteReview) parts.push('show_write_review="false"');
      outEl.textContent = '[' + parts.join(' ') + ']';
    }

    refreshBuilderPreview({
      layout: layout,
      renderMode: renderMode,
      theme: theme,
      cardStyle: cardStyle,
      language: language,
      stars: stars,
      gridInitial: gridInitial,
      showWriteReview: showWriteReview
    });
  }

  function initCustomListboxes() {
    var boxes = Array.prototype.slice.call(document.querySelectorAll('[data-gmbsync-listbox]'));
    if (!boxes.length) return;

    function closeAll(exceptBox) {
      boxes.forEach(function (box) {
        if (exceptBox && box === exceptBox) return;
        var trig = box.querySelector('.gmbsync-listbox-trigger');
        var menu = box.querySelector('.gmbsync-listbox-menu');
        if (menu) menu.hidden = true;
        if (trig) trig.setAttribute('aria-expanded', 'false');
        box.classList.remove('is-open');
      });
    }

    document.addEventListener('pointerdown', function (e) {
      if (!e.target.closest('[data-gmbsync-listbox]')) {
        closeAll(null);
      }
    }, true);

    window.addEventListener('codeways:close-all-popovers', function (e) {
      closeAll(e.detail && e.detail.except ? e.detail.except : null);
    });

    boxes.forEach(function (box) {
      var input = box.querySelector('input[type="hidden"]');
      var trig = box.querySelector('.gmbsync-listbox-trigger');
      var labelEl = box.querySelector('.gmbsync-listbox-label');
      var menu = box.querySelector('.gmbsync-listbox-menu');
      var opts = Array.prototype.slice.call(box.querySelectorAll('[role="option"]'));
      if (!input || !trig || !menu || !opts.length) return;

      function selectOption(opt) {
        var val = opt.getAttribute('data-value') || '';
        var textSpan = opt.querySelector('span');
        input.value = val;
        if (labelEl) labelEl.textContent = textSpan ? textSpan.textContent : opt.textContent.trim();
        opts.forEach(function (o) {
          var sel = o === opt;
          o.classList.toggle('is-selected', sel);
          o.setAttribute('aria-selected', sel ? 'true' : 'false');
        });
        closeAll(null);
        trig.focus();
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }

      function openMenu(focusSelected) {
        window.dispatchEvent(new CustomEvent('codeways:close-all-popovers', { detail: { except: box } }));
        closeAll(box);
        menu.hidden = false;
        trig.setAttribute('aria-expanded', 'true');
        box.classList.add('is-open');
        if (focusSelected) {
          var active = opts.find(function (o) { return o.getAttribute('aria-selected') === 'true'; }) || opts[0];
          if (active) active.focus();
        }
      }

      trig.addEventListener('click', function (e) {
        e.stopPropagation();
        if (menu.hidden) {
          openMenu(true);
        } else {
          closeAll(null);
        }
      });

      trig.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openMenu(true);
        }
      });

      menu.addEventListener('keydown', function (e) {
        var idx = opts.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          opts[(idx + 1) % opts.length].focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          opts[(idx - 1 + opts.length) % opts.length].focus();
        } else if (e.key === 'Home') {
          e.preventDefault();
          opts[0].focus();
        } else if (e.key === 'End') {
          e.preventDefault();
          opts[opts.length - 1].focus();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeAll(null);
          trig.focus();
        } else if (e.key === 'Enter' || e.key === ' ') {
          if (idx >= 0) {
            e.preventDefault();
            selectOption(opts[idx]);
          }
        } else if (e.key === 'Tab') {
          if (e.shiftKey) {
            e.preventDefault();
            closeAll(null);
            trig.focus();
          } else {
            // Move focus to trigger before hiding menu so native Tab advances sequentially instead of dropping to body
            trig.focus();
            closeAll(null);
          }
        }
      });

      opts.forEach(function (opt) {
        opt.addEventListener('click', function () {
          selectOption(opt);
        });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initCustomListboxes();
    [
      'gmbsyncBuilderLayout',
      'gmbsyncBuilderRender',
      'gmbsyncBuilderTheme',
      'gmbsyncBuilderCardStyle',
      'gmbsyncBuilderLanguage',
      'gmbsyncBuilderStars',
      'gmbsyncBuilderGridInitial',
      'gmbsyncBuilderShowWriteReview',
      'gmbsync_default_location_id',
      'gmbsync_default_widget_id',
      'gmbsync_default_accent_color'
    ].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', updateShortcodeBuilder);
        el.addEventListener('input', updateShortcodeBuilder);
      }
    });
    updateShortcodeBuilder();

    var adminLiveEl = null;
    function getAdminLiveRegion() {
      if (adminLiveEl && adminLiveEl.isConnected) return adminLiveEl;
      adminLiveEl = document.getElementById('gmbsync-status-live');
      if (!adminLiveEl) {
        adminLiveEl = document.createElement('div');
        adminLiveEl.id = 'gmbsync-status-live';
        adminLiveEl.className = 'screen-reader-text';
        adminLiveEl.setAttribute('role', 'status');
        adminLiveEl.setAttribute('aria-live', 'polite');
        adminLiveEl.setAttribute('aria-atomic', 'true');
        (document.body || document.documentElement).appendChild(adminLiveEl);
      }
      return adminLiveEl;
    }

    function announceStatus(message) {
      var liveEl = getAdminLiveRegion();
      if (liveEl) liveEl.textContent = message || '';
    }

    var copyBtn = document.getElementById('gmbsyncBuilderCopy');
    var outEl = document.getElementById('gmbsyncBuilderOutput');
    if (copyBtn && outEl) {
      copyBtn.addEventListener('click', function () {
        var text = outEl.textContent || '';
        if (!text || !navigator.clipboard) return;
        navigator.clipboard.writeText(text).then(function () {
          var orig = copyBtn.textContent;
          var copiedMsg = getStr('copied', 'Copied');
          copyBtn.textContent = copiedMsg;
          announceStatus(copiedMsg);
          setTimeout(function () {
            copyBtn.textContent = orig;
            if (adminLiveEl && adminLiveEl.textContent === copiedMsg) {
              adminLiveEl.textContent = '';
            }
          }, 1800);
        });
      });
    }

    var verifyBtn = document.getElementById('gmbsync-verify-btn');
    var widgetInput = document.getElementById('gmbsync_default_widget_id');
    var resultEl = document.getElementById('gmbsync-verify-result');
    if (verifyBtn && widgetInput && resultEl) {
      widgetInput.addEventListener('input', function () {
        if (widgetInput.getAttribute('aria-invalid') === 'true' && widgetInput.value.trim()) {
          widgetInput.removeAttribute('aria-invalid');
        }
      });
      verifyBtn.addEventListener('click', function () {
        var wid = widgetInput.value.trim();
        if (!wid) {
          widgetInput.setAttribute('aria-invalid', 'true');
          resultEl.setAttribute('role', 'alert');
          resultEl.className = 'gmbsync-verify-result gmbsync-verify-err';
          resultEl.textContent = getStr('enterWidgetId', 'Enter a Widget ID (wdg_...) first.');
          widgetInput.focus();
          return;
        }
        widgetInput.removeAttribute('aria-invalid');
        resultEl.setAttribute('role', 'status');
        var orig = verifyBtn.textContent;
        verifyBtn.disabled = true;
        verifyBtn.textContent = getStr('verifying', 'Verifying...');
        resultEl.textContent = '';

        postAjax('gmbsync_verify_widget', { widget_id: wid })
          .then(function (res) {
            if (res && res.success && res.data) {
              widgetInput.removeAttribute('aria-invalid');
              resultEl.setAttribute('role', 'status');
              resultEl.className = 'gmbsync-verify-result gmbsync-verify-ok';
              var tmpl = getStr('verifiedSummary', 'Verified: %1$s (%2$s/5 across %3$s Google reviews). Save Settings to activate.');
              resultEl.textContent = tmpl
                .replace('%1$s', function () { return String(res.data.business_name || ''); })
                .replace('%2$s', function () { return Number(res.data.average_rating).toFixed(1); })
                .replace('%3$s', function () { return String(res.data.total_reviews); });
            } else {
              widgetInput.setAttribute('aria-invalid', 'true');
              resultEl.setAttribute('role', 'alert');
              resultEl.className = 'gmbsync-verify-result gmbsync-verify-err';
              resultEl.textContent = (res && res.data && res.data.message) ? res.data.message : getStr('verifyFailed', 'Verification failed.');
            }
          })
          .catch(function () {
            widgetInput.setAttribute('aria-invalid', 'true');
            resultEl.setAttribute('role', 'alert');
            resultEl.className = 'gmbsync-verify-result gmbsync-verify-err';
            resultEl.textContent = getStr('networkError', 'Network error while verifying widget ID.');
          })
          .finally(function () {
            verifyBtn.disabled = false;
            verifyBtn.textContent = orig;
          });
      });
    }

    var refreshBtn = document.getElementById('gmbsync-refresh-seo-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        var orig = refreshBtn.textContent;
        refreshBtn.disabled = true;
        refreshBtn.textContent = getStr('refreshing', 'Refreshing...');
        postAjax('gmbsync_refresh_seo_cache', {})
          .then(function (res) {
            var statusMsg = (res && res.success)
              ? getStr('seoUpdated', 'SEO Cache Updated')
              : getStr('refreshFailed', 'Refresh Failed');
            refreshBtn.textContent = statusMsg;
            announceStatus(statusMsg);
            setTimeout(function () {
              refreshBtn.textContent = orig;
              refreshBtn.disabled = false;
              if (adminLiveEl && adminLiveEl.textContent === statusMsg) {
                adminLiveEl.textContent = '';
              }
            }, 2200);
          })
          .catch(function () {
            var failMsg = getStr('refreshFailed', 'Refresh Failed');
            refreshBtn.textContent = orig;
            refreshBtn.disabled = false;
            announceStatus(failMsg);
          });
      });
    }
  });
})();
