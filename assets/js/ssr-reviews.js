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
    var track = root.querySelector('.gmbsync-ssr-track');
    var cards = track ? Array.prototype.slice.call(track.querySelectorAll('.gmbsync-ssr-card')) : [];

    // 1. Progressive "Read more / Show less" clamping for long quotes
    cards.forEach(function (card) {
      var textEl = card.querySelector('.gmbsync-ssr-quote-text');
      var quoteEl = card.querySelector('.gmbsync-ssr-quote');
      if (!textEl || !quoteEl) {
        return;
      }

      var fullHeight = textEl.scrollHeight;
      textEl.classList.add('gmbsync-ssr-quote--clamped');
      var clampedHeight = textEl.clientHeight;

      if (fullHeight <= clampedHeight + 4) {
        textEl.classList.remove('gmbsync-ssr-quote--clamped');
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
          textEl.classList.add('gmbsync-ssr-quote--clamped');
          toggleBtn.setAttribute('aria-expanded', 'false');
          toggleBtn.textContent = readMoreLabel;
        } else {
          textEl.classList.remove('gmbsync-ssr-quote--clamped');
          toggleBtn.setAttribute('aria-expanded', 'true');
          toggleBtn.textContent = showLessLabel;
        }
      });

      quoteEl.appendChild(toggleBtn);
    });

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
        dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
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
