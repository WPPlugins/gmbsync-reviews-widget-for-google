/**
 * GMBSync Wave-1 Server-Rendered Reviews Progressive Enhancement
 * - Collapsible "Read more / Show less" for long quotes (100% visible when JS is disabled)
 * - Smooth prev/next circular arrow navigation
 * - Active pill-dot synchronization & click navigation
 * - Keyboard Left/Right arrow navigation
 */
(function () {
  'use strict';

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function scrollBehavior() {
    return prefersReducedMotion() ? 'auto' : 'smooth';
  }

  function enhanceRoot(root) {
    if (!root || root.dataset.gmbsyncSsrReady === '1') {
      return;
    }
    root.dataset.gmbsyncSsrReady = '1';

    var readMoreLabel = root.getAttribute('data-read-more') || 'Read more';
    var showLessLabel = root.getAttribute('data-show-less') || 'Show less';
    var loadMoreLabel = root.getAttribute('data-load-more') || 'Load more reviews';
    var showingStatusTmpl = root.getAttribute('data-showing-status') || 'Showing {visible} of {total} reviews';
    var slideStatusTmpl = root.getAttribute('data-slide-status') || 'Slide {current} of {total}';
    var layout = root.getAttribute('data-layout');
    var track = root.querySelector('.gmbsync-ssr-track');
    var cards = track ? Array.prototype.slice.call(track.querySelectorAll('.gmbsync-ssr-card')) : [];
    var isGrid = layout === 'grid' && cards.length > 0;
    var isCarousel = layout === 'carousel' && Boolean(track) && cards.length > 1;
    var isTicker = layout === 'ticker' && Boolean(track);

    // 0. SSR badge reviews drawer toggle (accessible popover/panel with Escape close)
    var badgeToggle = root.querySelector('[data-gmbsync-badge-toggle="1"]');
    if (badgeToggle) {
      var panelId = badgeToggle.getAttribute('aria-controls');
      var badgePanel = panelId ? document.getElementById(panelId) : root.querySelector('.gmbsync-ssr-badge-panel');
      var badgeClose = badgePanel ? badgePanel.querySelector('[data-gmbsync-badge-close="1"]') : null;
      if (badgePanel) {
        var setBadgeOpen = function (open, moveFocus) {
          badgePanel.hidden = !open;
          badgeToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
          if (open && moveFocus && badgeClose) {
            badgeClose.focus();
          } else if (!open && moveFocus) {
            badgeToggle.focus();
          }
        };
        badgeToggle.addEventListener('click', function () {
          setBadgeOpen(badgePanel.hidden, true);
        });
        if (badgeClose) {
          badgeClose.addEventListener('click', function () {
            setBadgeOpen(false, true);
          });
        }
        root.addEventListener('keydown', function (ev) {
          if (ev.key === 'Escape' && !badgePanel.hidden) {
            ev.preventDefault();
            setBadgeOpen(false, true);
          }
        });
      }
      return;
    }

    var statusEl = root.querySelector('.gmbsync-ssr-status');
    function ensureStatusEl() {
      if (statusEl) {
        return statusEl;
      }
      statusEl = document.createElement('div');
      statusEl.className = 'gmbsync-ssr-status gmbsync-ssr-sr-only';
      statusEl.setAttribute('role', 'status');
      statusEl.setAttribute('aria-live', 'polite');
      statusEl.setAttribute('aria-atomic', 'true');
      root.appendChild(statusEl);
      return statusEl;
    }

    function announce(message) {
      if (!message) return;
      var el = ensureStatusEl();
      if (el.textContent !== message) {
        el.textContent = message;
      }
    }

    var prevBtn = isCarousel ? root.querySelector('.gmbsync-ssr-btn--prev') : null;
    var nextBtn = isCarousel ? root.querySelector('.gmbsync-ssr-btn--next') : null;
    var dotsWrap = isCarousel ? root.querySelector('.gmbsync-ssr-dots') : null;
    var dots = dotsWrap ? Array.prototype.slice.call(dotsWrap.querySelectorAll('.gmbsync-ssr-dot')) : [];
    var cachedStep = 0;
    var cachedRootWidth = 0;
    var lastActiveIdx = -1;

    function getStepSize() {
      if (cachedStep > 0) {
        return cachedStep;
      }
      if (cards.length > 1) {
        var delta = cards[1].offsetLeft - cards[0].offsetLeft;
        if (delta > 0) {
          cachedStep = delta;
          return cachedStep;
        }
      }
      cachedStep = cards[0] ? cards[0].offsetWidth + 20 : (track ? track.clientWidth : 0);
      return cachedStep;
    }

    function readCarouselMetrics() {
      var scrollWidth = track.scrollWidth;
      var clientWidth = track.clientWidth;
      var scrollLeft = track.scrollLeft;
      var maxScroll = Math.max(0, scrollWidth - clientWidth);
      var hasOverflow = maxScroll > 4;
      var step = hasOverflow ? getStepSize() : cachedStep;
      var activeIdx = 0;
      if (hasOverflow && step > 0) {
        if (scrollLeft >= maxScroll - 4) {
          activeIdx = cards.length - 1;
        } else {
          activeIdx = Math.max(0, Math.min(cards.length - 1, Math.round(scrollLeft / step)));
        }
      }
      return {
        scrollLeft: scrollLeft,
        maxScroll: maxScroll,
        hasOverflow: hasOverflow,
        activeIdx: activeIdx
      };
    }

    // 1. Collect all candidate clamp items (skip interactive controls inside aria-hidden ticker clones)
    function bindTranslateToggle(btn, scopeCard) {
      btn.addEventListener('click', function () {
        var showingOrig = btn.getAttribute('aria-pressed') === 'true';
        var nextShowOrig = !showingOrig;
        btn.setAttribute('aria-pressed', nextShowOrig ? 'true' : 'false');
        var trLang = btn.getAttribute('data-tr-lang') || '';
        var lblOrig = btn.getAttribute('data-lbl-orig') || 'Show original';
        var lblTr = btn.getAttribute('data-lbl-tr') || 'Show translation';
        btn.textContent = nextShowOrig ? lblTr : lblOrig;
        var nodes = scopeCard.querySelectorAll('[data-tr][data-orig]');
        for (var ni = 0; ni < nodes.length; ni++) {
          var n = nodes[ni];
          n.textContent = nextShowOrig ? n.getAttribute('data-orig') : n.getAttribute('data-tr');
          if (nextShowOrig) {
            n.removeAttribute('lang');
          } else if (trLang) {
            n.setAttribute('lang', trLang);
          }
        }
      });
    }
    var clampItems = [];
    for (var ci = 0; ci < cards.length; ci++) {
      var card = cards[ci];
      var isClone = card.getAttribute('data-ticker-clone') === '1' || card.getAttribute('aria-hidden') === 'true';
      var trBtn = card.querySelector('.gmbsync-ssr-tr-btn');
      if (trBtn) {
        if (isClone) {
          trBtn.setAttribute('tabindex', '-1');
        } else {
          bindTranslateToggle(trBtn, card);
        }
      }
      var quoteText = card.querySelector('.gmbsync-ssr-quote-text');
      var quoteParent = card.querySelector('.gmbsync-ssr-quote');
      if (quoteText && quoteParent) {
        clampItems.push({
          textEl: quoteText,
          parentEl: quoteParent,
          clampedClass: 'gmbsync-ssr-quote--clamped',
          fullHeight: 0,
          clampedHeight: 0,
          isClone: isClone
        });
      }
      var replyText = card.querySelector('.gmbsync-ssr-reply-text');
      var replyParent = card.querySelector('.gmbsync-ssr-reply');
      if (replyText && replyParent) {
        clampItems.push({
          textEl: replyText,
          parentEl: replyParent,
          clampedClass: 'gmbsync-ssr-reply--clamped',
          fullHeight: 0,
          clampedHeight: 0,
          isClone: isClone
        });
      }
    }

    // Write pass 1: apply clamped class to all candidate quote/reply nodes
    for (var wi = 0; wi < clampItems.length; wi++) {
      clampItems[wi].textEl.classList.add(clampItems[wi].clampedClass);
    }

    // Read pass 1: measure ALL heights and initial container/track geometry in ONE pass
    for (var ri = 0; ri < clampItems.length; ri++) {
      var item = clampItems[ri];
      item.fullHeight = item.textEl.scrollHeight;
      item.clampedHeight = item.textEl.clientHeight;
    }
    if (isGrid) {
      cachedRootWidth = root.clientWidth || window.innerWidth || 1024;
    }
    var initCarouselMetrics = isCarousel ? readCarouselMetrics() : null;

    // Write pass 2: remove clamped class for non-overflowing items or append toggle buttons
    function bindToggleClick(toggleBtn, textEl, clampedClass) {
      toggleBtn.addEventListener('click', function () {
        var expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
        if (expanded) {
          textEl.classList.add(clampedClass);
          toggleBtn.setAttribute('aria-expanded', 'false');
          toggleBtn.textContent = readMoreLabel;
        } else {
          textEl.classList.remove(clampedClass);
          toggleBtn.setAttribute('aria-expanded', 'true');
          toggleBtn.textContent = showLessLabel;
        }
      });
    }

    for (var bi = 0; bi < clampItems.length; bi++) {
      var entry = clampItems[bi];
      if (entry.fullHeight <= entry.clampedHeight + 4) {
        entry.textEl.classList.remove(entry.clampedClass);
      } else if (!entry.isClone) {
        var toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'gmbsync-ssr-toggle';
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.textContent = readMoreLabel;
        bindToggleClick(toggleBtn, entry.textEl, entry.clampedClass);
        entry.parentEl.appendChild(toggleBtn);
      }
    }

    // 1a. Ticker Pause/Play button and keyboard scrolling on reduced-motion viewport
    if (isTicker) {
      var tickerToggle = root.querySelector('.gmbsync-ssr-ticker-toggle');
      if (tickerToggle) {
        var pauseLbl = tickerToggle.getAttribute('data-lbl-pause') || 'Pause scrolling reviews';
        var playLbl = tickerToggle.getAttribute('data-lbl-play') || 'Play scrolling reviews';
        var pauseShort = tickerToggle.getAttribute('data-pause-text') || 'Pause';
        var playShort = tickerToggle.getAttribute('data-play-text') || 'Play';
        var pausedStatus = tickerToggle.getAttribute('data-paused-status') || 'Scrolling reviews paused';
        var playingStatus = tickerToggle.getAttribute('data-playing-status') || 'Scrolling reviews playing';
        var tickerText = tickerToggle.querySelector('.gmbsync-ssr-ticker-toggle-text');
        tickerToggle.addEventListener('click', function () {
          var nextPaused = !root.classList.contains('is-paused');
          root.classList.toggle('is-paused', nextPaused);
          tickerToggle.setAttribute('aria-pressed', nextPaused ? 'true' : 'false');
          tickerToggle.setAttribute('aria-label', nextPaused ? playLbl : pauseLbl);
          if (tickerText) {
            tickerText.textContent = nextPaused ? playShort : pauseShort;
          }
          announce(nextPaused ? pausedStatus : playingStatus);
        });
      }
      var tickerViewport = root.querySelector('.gmbsync-ssr-viewport');
      if (tickerViewport) {
        tickerViewport.addEventListener('keydown', function (ev) {
          if (ev.key === 'ArrowRight') {
            ev.preventDefault();
            tickerViewport.scrollBy({ left: 316, behavior: scrollBehavior() });
          } else if (ev.key === 'ArrowLeft') {
            ev.preventDefault();
            tickerViewport.scrollBy({ left: -316, behavior: scrollBehavior() });
          }
        });
      }
      return;
    }

    // 1b. Responsive Grid "Load more reviews" pagination (desktop default 6, mobile default 3)
    if (isGrid) {
      var rawInit = root.getAttribute('data-initial-reviews');
      var parsedInit = rawInit !== null && rawInit !== '' ? parseInt(rawInit, 10) : 6;
      var desktopInitial = Number.isFinite(parsedInit) ? Math.min(50, Math.max(0, parsedInit)) : 6;
      var rawMob = root.getAttribute('data-mobile-initial-reviews');
      var parsedMob = rawMob !== null && rawMob !== '' ? parseInt(rawMob, 10) : NaN;
      var mobileInitial = Number.isFinite(parsedMob)
        ? Math.min(50, Math.max(0, parsedMob))
        : (desktopInitial > 0 ? Math.min(desktopInitial, 3) : 0);

      if (desktopInitial > 0 || mobileInitial > 0) {
        var getInitialGridCount = function () {
          var cw = cachedRootWidth || window.innerWidth || 1024;
          return cw < 640 ? mobileInitial : desktopInitial;
        };

        var visibleCount = (function () {
          var init = getInitialGridCount();
          return (init > 0 && cards.length > init) ? init : cards.length;
        })();
        var userExpanded = false;
        var actionMode = 'none';

        var actionsWrap = document.createElement('div');
        actionsWrap.className = 'gmbsync-ssr-actions';
        var actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = 'gmbsync-ssr-load-more';
        actionsWrap.appendChild(actionBtn);

        var attrEl = root.querySelector('.gmbsync-ssr-attribution');
        if (attrEl) {
          root.insertBefore(actionsWrap, attrEl);
        } else {
          root.appendChild(actionsWrap);
        }

        var syncGridCards = function (shouldAnnounce, restoreFocus) {
          for (var idx = 0; idx < cards.length; idx++) {
            var shouldCollapse = idx >= visibleCount;
            if (cards[idx].classList.contains('gmbsync-ssr-card--collapsed') !== shouldCollapse) {
              cards[idx].classList.toggle('gmbsync-ssr-card--collapsed', shouldCollapse);
            }
          }

          var curInit = getInitialGridCount();
          var remaining = Math.max(0, cards.length - visibleCount);

          if (remaining > 0) {
            actionMode = 'more';
            actionsWrap.hidden = false;
            actionBtn.hidden = false;
            actionBtn.className = 'gmbsync-ssr-load-more';
            actionBtn.textContent = loadMoreLabel + ' (' + remaining + ')';
            if (restoreFocus && document.activeElement !== actionBtn) {
              actionBtn.focus();
            }
          } else if (userExpanded && curInit > 0 && cards.length > curInit) {
            actionMode = 'less';
            actionsWrap.hidden = false;
            actionBtn.hidden = false;
            actionBtn.className = 'gmbsync-ssr-load-more gmbsync-ssr-load-less';
            actionBtn.textContent = showLessLabel;
            if (restoreFocus && document.activeElement !== actionBtn) {
              actionBtn.focus();
            }
          } else {
            actionMode = 'none';
            actionBtn.hidden = true;
            actionsWrap.hidden = true;
          }

          if (shouldAnnounce) {
            announce(showingStatusTmpl.replace('{visible}', String(visibleCount)).replace('{total}', String(cards.length)));
          }
        };

        actionBtn.addEventListener('click', function () {
          if (actionMode === 'more') {
            userExpanded = true;
            var step = Math.max(1, getInitialGridCount() || 6);
            visibleCount = Math.min(cards.length, visibleCount + step);
            syncGridCards(true, true);
          } else if (actionMode === 'less') {
            userExpanded = false;
            var targetInit = getInitialGridCount();
            visibleCount = (targetInit > 0 && cards.length > targetInit) ? targetInit : cards.length;
            syncGridCards(true, true);
            if (root.getBoundingClientRect().top < 0) {
              root.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' });
            }
          }
        });

        syncGridCards(false, false);
        if (desktopInitial !== mobileInitial) {
          var gridRafId = 0;
          window.addEventListener('resize', function () {
            if (gridRafId) return;
            gridRafId = window.requestAnimationFrame(function () {
              gridRafId = 0;
              cachedRootWidth = root.clientWidth || window.innerWidth || 1024;
              if (userExpanded) return;
              var nextInit = getInitialGridCount();
              var nextVis = (nextInit > 0 && cards.length > nextInit) ? nextInit : cards.length;
              if (nextVis !== visibleCount) {
                visibleCount = nextVis;
                syncGridCards(false, false);
              }
            });
          }, { passive: true });
        }
      }
      return;
    }

    // 2. Carousel controls, pill-dot sync, and keyboard navigation
    if (!isCarousel) {
      return;
    }

    function applyCarouselMetrics(metrics, shouldAnnounce) {
      var hasOverflow = metrics.hasOverflow;
      var scrollLeft = metrics.scrollLeft;
      var maxScroll = metrics.maxScroll;
      var activeIdx = metrics.activeIdx;

      if (prevBtn) {
        if (prevBtn.hidden !== !hasOverflow) prevBtn.hidden = !hasOverflow;
        var prevDisabled = scrollLeft <= 2;
        if (prevBtn.disabled !== prevDisabled) prevBtn.disabled = prevDisabled;
      }
      if (nextBtn) {
        if (nextBtn.hidden !== !hasOverflow) nextBtn.hidden = !hasOverflow;
        var nextDisabled = scrollLeft >= maxScroll - 2;
        if (nextBtn.disabled !== nextDisabled) nextBtn.disabled = nextDisabled;
      }
      if (dotsWrap && dotsWrap.hidden !== !hasOverflow) {
        dotsWrap.hidden = !hasOverflow;
      }

      if (!hasOverflow) {
        return;
      }

      for (var di = 0; di < dots.length; di++) {
        var dot = dots[di];
        var isActive = di === activeIdx;
        var wasActive = dot.classList.contains('is-active');
        if (wasActive !== isActive) {
          dot.classList.toggle('is-active', isActive);
        }
        var nextAria = isActive ? 'true' : 'false';
        if (dot.getAttribute('aria-current') !== nextAria) {
          dot.setAttribute('aria-current', nextAria);
        }
      }

      if (shouldAnnounce && activeIdx !== lastActiveIdx) {
        announce(slideStatusTmpl.replace('{current}', String(activeIdx + 1)).replace('{total}', String(cards.length)));
      }
      lastActiveIdx = activeIdx;
    }

    function syncControls(shouldAnnounce) {
      // Read phase first, write phase second (zero write-then-read interleaving)
      var metrics = readCarouselMetrics();
      applyCarouselMetrics(metrics, shouldAnnounce);
    }

    function scrollToIndex(index) {
      var targetIdx = Math.max(0, Math.min(cards.length - 1, index));
      var targetCard = cards[targetIdx];
      if (!targetCard) {
        return;
      }
      track.scrollTo({
        left: targetCard.offsetLeft,
        behavior: scrollBehavior()
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        var step = getStepSize();
        track.scrollBy({ left: -step, behavior: scrollBehavior() });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        var step = getStepSize();
        track.scrollBy({ left: step, behavior: scrollBehavior() });
      });
    }

    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () {
        scrollToIndex(i);
      });
    });

    track.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        track.scrollBy({ left: getStepSize(), behavior: scrollBehavior() });
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        track.scrollBy({ left: -getStepSize(), behavior: scrollBehavior() });
      }
    });

    var rafId = 0;
    var pendingAnnounce = false;
    function scheduleSync(shouldAnnounce) {
      if (shouldAnnounce) {
        pendingAnnounce = true;
      }
      if (rafId) {
        return;
      }
      rafId = window.requestAnimationFrame(function () {
        var doAnnounce = pendingAnnounce;
        rafId = 0;
        pendingAnnounce = false;
        syncControls(doAnnounce);
      });
    }

    track.addEventListener('scroll', function () {
      scheduleSync(true);
    }, { passive: true });
    window.addEventListener('resize', function () {
      cachedStep = 0;
      scheduleSync(false);
    }, { passive: true });

    applyCarouselMetrics(initCarouselMetrics, false);
  }

  function initAll() {
    var nodes = document.querySelectorAll('.gmbsync-ssr[data-gmbsync-ssr="1"]');
    for (var i = 0; i < nodes.length; i++) {
      enhanceRoot(nodes[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
