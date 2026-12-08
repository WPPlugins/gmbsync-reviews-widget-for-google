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

  function updateShortcodeBuilder() {
    var layoutEl = document.getElementById('gmbsyncBuilderLayout');
    var themeEl = document.getElementById('gmbsyncBuilderTheme');
    var starsEl = document.getElementById('gmbsyncBuilderStars');
    var themeRow = document.getElementById('gmbsyncBuilderThemeRow');
    var starsRow = document.getElementById('gmbsyncBuilderStarsRow');
    var outEl = document.getElementById('gmbsyncBuilderOutput');
    var locInput = document.getElementById('gmbsync_default_location_id');
    if (!layoutEl || !outEl) return;

    var layout = layoutEl.value;
    var theme = themeEl ? themeEl.value : 'light';
    var stars = starsEl ? starsEl.value : '4';

    if (layout === 'invite') {
      if (themeRow) themeRow.style.display = 'none';
      if (starsRow) starsRow.style.display = 'none';
      var locId = locInput ? locInput.value.trim() : '';
      outEl.textContent = locId ? '[gmbsync_invite id="' + locId + '"]' : '[gmbsync_invite]';
      return;
    }

    if (themeRow) themeRow.style.display = '';
    if (starsRow) starsRow.style.display = layout === 'badge' ? 'none' : '';

    if (layout === 'strip') {
      var stripParts = ['gmbsync_strip'];
      if (theme !== 'light') stripParts.push('theme="' + theme + '"');
      if (stars !== '4') stripParts.push('min_stars="' + stars + '"');
      outEl.textContent = '[' + stripParts.join(' ') + ']';
      return;
    }

    if (layout === 'badge') {
      var badgeParts = ['gmbsync_badge'];
      if (theme !== 'light') badgeParts.push('theme="' + theme + '"');
      outEl.textContent = '[' + badgeParts.join(' ') + ']';
      return;
    }

    var parts = ['gmbsync'];
    if (layout !== 'carousel') parts.push('layout="' + layout + '"');
    if (theme !== 'light') parts.push('theme="' + theme + '"');
    if (stars !== '4') parts.push('min_stars="' + stars + '"');
    outEl.textContent = '[' + parts.join(' ') + ']';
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
          closeAll(null);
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
    ['gmbsyncBuilderLayout', 'gmbsyncBuilderTheme', 'gmbsyncBuilderStars', 'gmbsync_default_location_id'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', updateShortcodeBuilder);
        el.addEventListener('input', updateShortcodeBuilder);
      }
    });
    updateShortcodeBuilder();

    var copyBtn = document.getElementById('gmbsyncBuilderCopy');
    var outEl = document.getElementById('gmbsyncBuilderOutput');
    if (copyBtn && outEl) {
      copyBtn.addEventListener('click', function () {
        var text = outEl.textContent || '';
        if (!text || !navigator.clipboard) return;
        navigator.clipboard.writeText(text).then(function () {
          var orig = copyBtn.textContent;
          copyBtn.textContent = getStr('copied', 'Copied');
          setTimeout(function () { copyBtn.textContent = orig; }, 1800);
        });
      });
    }

    var verifyBtn = document.getElementById('gmbsync-verify-btn');
    var widgetInput = document.getElementById('gmbsync_default_widget_id');
    var resultEl = document.getElementById('gmbsync-verify-result');
    if (verifyBtn && widgetInput && resultEl) {
      verifyBtn.addEventListener('click', function () {
        var wid = widgetInput.value.trim();
        if (!wid) {
          resultEl.className = 'gmbsync-verify-result gmbsync-verify-err';
          resultEl.textContent = getStr('enterWidgetId', 'Enter a Widget ID (wdg_...) first.');
          widgetInput.focus();
          return;
        }
        var orig = verifyBtn.textContent;
        verifyBtn.disabled = true;
        verifyBtn.textContent = getStr('verifying', 'Verifying...');
        resultEl.textContent = '';

        postAjax('gmbsync_verify_widget', { widget_id: wid })
          .then(function (res) {
            if (res && res.success && res.data) {
              resultEl.className = 'gmbsync-verify-result gmbsync-verify-ok';
              var tmpl = getStr('verifiedSummary', 'Verified: %1$s (%2$s/5 across %3$s Google reviews). Save Settings to activate.');
              resultEl.textContent = tmpl
                .replace('%1$s', function () { return String(res.data.business_name || ''); })
                .replace('%2$s', function () { return Number(res.data.average_rating).toFixed(1); })
                .replace('%3$s', function () { return String(res.data.total_reviews); });
            } else {
              resultEl.className = 'gmbsync-verify-result gmbsync-verify-err';
              resultEl.textContent = (res && res.data && res.data.message) ? res.data.message : getStr('verifyFailed', 'Verification failed.');
            }
          })
          .catch(function () {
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
            refreshBtn.textContent = (res && res.success)
              ? getStr('seoUpdated', 'SEO Cache Updated')
              : getStr('refreshFailed', 'Refresh Failed');
            setTimeout(function () {
              refreshBtn.textContent = orig;
              refreshBtn.disabled = false;
            }, 2200);
          })
          .catch(function () {
            refreshBtn.textContent = orig;
            refreshBtn.disabled = false;
          });
      });
    }
  });
})();
