/**
 * GMBSync Wave-1 Server-Rendered Reviews Progressive Enhancement
 * - Collapsible "Read more / Show less" for long quotes (100% visible when JS is disabled)
 * - Smooth prev/next circular arrow navigation
 * - Active pill-dot synchronization & click navigation
 * - Keyboard Left/Right arrow navigation
 */
(function () {
  'use strict';

  function enhanceRoot(root) {
    if (!root || root.dataset.gmbsyncSsrReady === '1') {
      return;
    }
    root.dataset.gmbsyncSsrReady = '1';

    var readMoreLabel = root.getAttribute('data-read-more') || 'Read more';
    var showLessLabel = root.getAttribute('data-show-less') || 'Show less';
    var loadMoreLabel = root.getAttribute('data-load-more') || 'Load more reviews';
    var track = root.querySelector('.gmbsync-ssr-track');
    var cards = track ? Array.prototype.slice.call(track.querySelectorAll('.gmbsync-ssr-card')) : [];

    function bindClampToggle(textEl, parentEl, clampedClass) {
      if (!textEl || !parentEl) return;
      var fullHeight = textEl.scrollHeight;
      textEl.classList.add(clampedClass);
      var clampedHeight = textEl.clientHeight;
      if (fullHeight <= clampedHeight + 4) {
        textEl.classList.remove(clampedClass);
        return;
      }
      var toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'gmbsync-ssr-toggle';
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.textContent = readMoreLabel;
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
      parentEl.appendChild(toggleBtn);
    }

    // 1. Progressive "Read more / Show less" clamping for long quotes and owner replies
    cards.forEach(function (card) {
      bindClampToggle(
        card.querySelector('.gmbsync-ssr-quote-text'),
        card.querySelector('.gmbsync-ssr-quote'),
        'gmbsync-ssr-quote--clamped'
      );
      bindClampToggle(
        card.querySelector('.gmbsync-ssr-reply-text'),
        card.querySelector('.gmbsync-ssr-reply'),
        'gmbsync-ssr-reply--clamped'
      );
    });

    // 1b. Responsive Grid "Load more reviews" pagination (desktop default 6, mobile default 3)
    if (root.getAttribute('data-layout') === 'grid' && cards.length > 0) {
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
          var cw = root.clientWidth || window.innerWidth || 1024;
          return cw < 640 ? mobileInitial : desktopInitial;
        };

        var visibleCount = (function () {
          var init = getInitialGridCount();
          return (init > 0 && cards.length > init) ? init : cards.length;
        })();
        var userExpanded = false;

        var actionsWrap = document.createElement('div');
        actionsWrap.className = 'gmbsync-ssr-actions';
        var attrEl = root.querySelector('.gmbsync-ssr-attribution');
        if (attrEl) {
          root.insertBefore(actionsWrap, attrEl);
        } else {
          root.appendChild(actionsWrap);
        }

        var syncGridCards = function () {
          for (var idx = 0; idx < cards.length; idx++) {
            cards[idx].classList.toggle('gmbsync-ssr-card--collapsed', idx >= visibleCount);
          }

          var curInit = getInitialGridCount();
          var remaining = Math.max(0, cards.length - visibleCount);
          actionsWrap.innerHTML = '';

          if (remaining > 0) {
            actionsWrap.hidden = false;
            var moreBtn = document.createElement('button');
            moreBtn.type = 'button';
            moreBtn.className = 'gmbsync-ssr-load-more';
            moreBtn.textContent = loadMoreLabel + ' (' + remaining + ')';
            moreBtn.addEventListener('click', function () {
              userExpanded = true;
              var step = Math.max(1, getInitialGridCount() || 6);
              visibleCount = Math.min(cards.length, visibleCount + step);
              syncGridCards();
            });
            actionsWrap.appendChild(moreBtn);
          } else if (userExpanded && curInit > 0 && cards.length > curInit) {
            actionsWrap.hidden = false;
            var lessBtn = document.createElement('button');
            lessBtn.type = 'button';
            lessBtn.className = 'gmbsync-ssr-load-more gmbsync-ssr-load-less';
            lessBtn.textContent = showLessLabel;
            lessBtn.addEventListener('click', function () {
              userExpanded = false;
              var targetInit = getInitialGridCount();
              visibleCount = (targetInit > 0 && cards.length > targetInit) ? targetInit : cards.length;
              syncGridCards();
              if (root.getBoundingClientRect().top < 0) {
                root.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              }
            });
            actionsWrap.appendChild(lessBtn);
          } else {
            actionsWrap.hidden = true;
          }
        };

        syncGridCards();
        if (desktopInitial !== mobileInitial) {
          window.addEventListener('resize', function () {
            if (userExpanded) return;
            var nextInit = getInitialGridCount();
            var nextVis = (nextInit > 0 && cards.length > nextInit) ? nextInit : cards.length;
            if (nextVis !== visibleCount) {
              visibleCount = nextVis;
              syncGridCards();
            }
          }, { passive: true });
        }
      }
      return;
    }

    // 2. Carousel controls, pill-dot sync, and keyboard navigation
    if (root.getAttribute('data-layout') !== 'carousel' || !track || cards.length <= 1) {
      return;
    }

    var prevBtn = root.querySelector('.gmbsync-ssr-btn--prev');
    var nextBtn = root.querySelector('.gmbsync-ssr-btn--next');
    var dotsWrap = root.querySelector('.gmbsync-ssr-dots');
    var dots = dotsWrap ? Array.prototype.slice.call(dotsWrap.querySelectorAll('.gmbsync-ssr-dot')) : [];

    function getStepSize() {
      if (cards.length > 1) {
        var delta = cards[1].offsetLeft - cards[0].offsetLeft;
        if (delta > 0) {
          return delta;
        }
      }
      return cards[0] ? cards[0].offsetWidth + 20 : track.clientWidth;
    }

    function getActiveIndex() {
      var step = getStepSize();
      if (step <= 0) {
        return 0;
      }
      var maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      if (maxScroll > 0 && track.scrollLeft >= maxScroll - 4) {
        return cards.length - 1;
      }
      var idx = Math.round(track.scrollLeft / step);
      return Math.max(0, Math.min(cards.length - 1, idx));
    }

    function syncControls() {
      var maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      var hasOverflow = maxScroll > 4;

      if (prevBtn) {
        prevBtn.hidden = !hasOverflow;
        prevBtn.disabled = track.scrollLeft <= 2;
      }
      if (nextBtn) {
        nextBtn.hidden = !hasOverflow;
        nextBtn.disabled = track.scrollLeft >= maxScroll - 2;
      }
      if (dotsWrap) {
        dotsWrap.hidden = !hasOverflow;
      }

      if (!hasOverflow) {
        return;
      }

      var activeIdx = getActiveIndex();
      dots.forEach(function (dot, i) {
        var isActive = i === activeIdx;
        dot.classList.toggle('is-active', isActive);
        dot.setAttribute('aria-current', isActive ? 'true' : 'false');
      });
    }

    function scrollToIndex(index) {
      var targetIdx = Math.max(0, Math.min(cards.length - 1, index));
      var targetCard = cards[targetIdx];
      if (!targetCard) {
        return;
      }
      track.scrollTo({
        left: targetCard.offsetLeft,
        behavior: 'smooth'
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        var step = getStepSize();
        track.scrollBy({ left: -step, behavior: 'smooth' });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        var step = getStepSize();
        track.scrollBy({ left: step, behavior: 'smooth' });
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
        track.scrollBy({ left: getStepSize(), behavior: 'smooth' });
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        track.scrollBy({ left: -getStepSize(), behavior: 'smooth' });
      }
    });

    var rafId = 0;
    function scheduleSync() {
      if (rafId) {
        return;
      }
      rafId = window.requestAnimationFrame(function () {
        rafId = 0;
        syncControls();
      });
    }

    track.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });

    syncControls();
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
