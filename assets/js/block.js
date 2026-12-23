(function (blocks, element, blockEditor, components, i18n, serverSideRender) {
  'use strict';

  var el = element.createElement;
  var useRef = element.useRef;
  var useEffect = element.useEffect;
  var __ = i18n.__;
  var InspectorControls = blockEditor.InspectorControls;
  var useBlockProps = blockEditor.useBlockProps;
  var PanelBody = components.PanelBody;
  var TextControl = components.TextControl;
  var SelectControl = components.SelectControl;
  var ServerSideRender = typeof serverSideRender === 'function'
    ? serverSideRender
    : (serverSideRender && serverSideRender.default ? serverSideRender.default : null);

  var cfg = window.gmbsyncBlockConfig || {};

  function buildLanguageOptions() {
    var opts = [{ label: __('Use Default', 'gmbsync-reviews-widget-for-google'), value: '' }];
    var langs = cfg.languages || {
      auto: __('Auto-Detect (Browser / Site)', 'gmbsync-reviews-widget-for-google'),
      en: 'English (en)',
      de: 'Deutsch (de)',
      fr: 'Français (fr)',
      es: 'Español (es)',
      pt: 'Português (pt)',
      it: 'Italiano (it)',
      nl: 'Nederlands (nl)',
      pl: 'Polski (pl)',
      lt: 'Lietuvių (lt)',
      lv: 'Latviešu (lv)',
      et: 'Eesti (et)',
      sv: 'Svenska (sv)',
      nb: 'Norsk Bokmål (nb)',
      da: 'Dansk (da)',
      fi: 'Suomi (fi)',
      cs: 'Čeština (cs)',
      ro: 'Română (ro)',
      uk: 'Українська (uk)',
      af: 'Afrikaans (af)'
    };
    Object.keys(langs).forEach(function (code) {
      opts.push({ label: langs[code], value: code });
    });
    return opts;
  }

  blocks.registerBlockType('gmbsync/reviews-widget', {
    apiVersion: 3,
    title: __('GMBSync Reviews for Google', 'gmbsync-reviews-widget-for-google'),
    description: __('Embed live verified Google Business Profile reviews (<25KB local bundle, 0.000 CLS) with Rich Snippet JSON-LD.', 'gmbsync-reviews-widget-for-google'),
    icon: 'star-filled',
    category: 'widgets',
    keywords: ['reviews', 'gmbsync', 'rating', 'testimonials', 'google'],
    attributes: {
      widgetId: { type: 'string', default: '' },
      render: { type: 'string', default: '' },
      layout: { type: 'string', default: '' },
      theme: { type: 'string', default: '' },
      cardStyle: { type: 'string', default: '' },
      radius: { type: 'string', default: '' },
      header: { type: 'string', default: '' },
      dateFormat: { type: 'string', default: '' },
      language: { type: 'string', default: '' },
      minStars: { type: 'string', default: '' },
      gridInitialCount: { type: 'string', default: '' },
      initialReviews: { type: 'string', default: '' },
      showWriteReview: { type: 'boolean', default: true },
      showWriteReviewMode: { type: 'string', default: '' },
      hideTextless: { type: 'string', default: '' },
      sortBy: { type: 'string', default: '' },
      includeKeywords: { type: 'string', default: '' },
      excludeKeywords: { type: 'string', default: '' },
      floatingPosition: { type: 'string', default: '' },
      badgeClick: { type: 'string', default: '' },
      hideMobile: { type: 'string', default: '' },
      font: { type: 'string', default: '' },
      titleSize: { type: 'string', default: '' },
      bodySize: { type: 'string', default: '' },
      cardBg: { type: 'string', default: '' },
      textColor: { type: 'string', default: '' },
      starColor: { type: 'string', default: '' },
      accent: { type: 'string', default: '' }
    },
    edit: function (props) {
      var attrs = props.attributes;
      var setAttributes = props.setAttributes;
      var previewWrapRef = useRef(null);

      var activeId = (attrs.widgetId || cfg.defaultWidgetId || '').trim();
      var activeRender = attrs.render || cfg.defaultRender || 'js';
      var activeLayout = attrs.layout || cfg.defaultLayout || 'studio';
      var activeTheme = attrs.theme || cfg.defaultTheme || 'light';
      var activeStars = attrs.minStars || cfg.defaultMinStars || 'studio';
      var gridCountVal = attrs.gridInitialCount !== '' ? attrs.gridInitialCount : (attrs.initialReviews || '');
      var showWriteModeVal = attrs.showWriteReviewMode !== ''
        ? attrs.showWriteReviewMode
        : (attrs.showWriteReview === false ? 'false' : '');

      var blockProps = useBlockProps({
        style: {
          padding: activeId ? '12px' : '20px 24px',
          borderRadius: '14px',
          border: '1px solid #cbd5e1',
          background: activeTheme === 'dark' ? '#0f172a' : '#f8fafc',
          color: activeTheme === 'dark' ? '#f8fafc' : '#0f172a'
        }
      });

      useEffect(function () {
        var root = previewWrapRef.current;
        if (!root || !activeId) return;

        function hydrateWidgets() {
          if (window.GMBSyncWidget && typeof window.GMBSyncWidget.init === 'function') {
            var nodes = root.querySelectorAll('.gmbsync-widget[data-gmb-loaded], .gmbsync-widget[data-gl]');
            nodes.forEach(function (n) {
              n.removeAttribute('data-gmb-loaded');
              n.removeAttribute('data-gl');
            });
            window.GMBSyncWidget.init(root);
          }
        }

        hydrateWidgets();

        if (typeof MutationObserver === 'function') {
          var obs = new MutationObserver(function () {
            hydrateWidgets();
          });
          obs.observe(root, { childList: true, subtree: true });
          return function () { obs.disconnect(); };
        }
      }, [
        activeId,
        attrs.render,
        attrs.layout,
        attrs.theme,
        attrs.cardStyle,
        attrs.radius,
        attrs.header,
        attrs.dateFormat,
        attrs.language,
        attrs.minStars,
        attrs.gridInitialCount,
        attrs.initialReviews,
        attrs.showWriteReview,
        attrs.showWriteReviewMode,
        attrs.hideTextless,
        attrs.sortBy,
        attrs.includeKeywords,
        attrs.excludeKeywords,
        attrs.floatingPosition,
        attrs.badgeClick,
        attrs.hideMobile,
        attrs.font,
        attrs.titleSize,
        attrs.bodySize,
        attrs.cardBg,
        attrs.textColor,
        attrs.starColor,
        attrs.accent
      ]);

      return el(
        element.Fragment,
        null,
        el(
          InspectorControls,
          null,
          el(
            PanelBody,
            { title: __('GMBSync Widget Settings', 'gmbsync-reviews-widget-for-google'), initialOpen: true },
            el(TextControl, {
              label: __('Widget ID Override', 'gmbsync-reviews-widget-for-google'),
              help: __('Leave blank to use your default Widget ID from Settings -> GMBSync Reviews.', 'gmbsync-reviews-widget-for-google'),
              value: attrs.widgetId,
              placeholder: cfg.defaultWidgetId || 'wdg_...',
              onChange: function (val) { setAttributes({ widgetId: val }); }
            }),
            el(SelectControl, {
              label: __('Render Mode', 'gmbsync-reviews-widget-for-google'),
              value: attrs.render,
              options: [
                { label: __('Use Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Client JS (<25KB, Live Interactive)', 'gmbsync-reviews-widget-for-google'), value: 'js' },
                { label: __('Wave-1 SSR HTML (Zero-JS SEO)', 'gmbsync-reviews-widget-for-google'), value: 'ssr' }
              ],
              onChange: function (val) { setAttributes({ render: val }); }
            }),
            el(SelectControl, {
              label: __('Layout', 'gmbsync-reviews-widget-for-google'),
              value: attrs.layout,
              options: [
                { label: __('Use Studio Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Carousel Slider', 'gmbsync-reviews-widget-for-google'), value: 'carousel' },
                { label: __('Responsive Review Grid', 'gmbsync-reviews-widget-for-google'), value: 'grid' },
                { label: __('Masonry Wall', 'gmbsync-reviews-widget-for-google'), value: 'masonry' },
                { label: __('Vertical List', 'gmbsync-reviews-widget-for-google'), value: 'list' },
                { label: __('Scrolling Ticker', 'gmbsync-reviews-widget-for-google'), value: 'ticker' },
                { label: __('Compact Rating Strip', 'gmbsync-reviews-widget-for-google'), value: 'strip' },
                { label: __('Inline Trust Badge', 'gmbsync-reviews-widget-for-google'), value: 'badge' }
              ],
              onChange: function (val) { setAttributes({ layout: val }); }
            }),
            el(SelectControl, {
              label: __('Surface Theme', 'gmbsync-reviews-widget-for-google'),
              value: attrs.theme,
              options: [
                { label: __('Use Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Light Mode', 'gmbsync-reviews-widget-for-google'), value: 'light' },
                { label: __('Dark Mode', 'gmbsync-reviews-widget-for-google'), value: 'dark' },
                { label: __('Auto (System Preference)', 'gmbsync-reviews-widget-for-google'), value: 'auto' }
              ],
              onChange: function (val) { setAttributes({ theme: val }); }
            }),
            el(SelectControl, {
              label: __('Card Style', 'gmbsync-reviews-widget-for-google'),
              value: attrs.cardStyle,
              options: [
                { label: __('Use Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Standard Card', 'gmbsync-reviews-widget-for-google'), value: 'default' },
                { label: __('Editorial / Minimal', 'gmbsync-reviews-widget-for-google'), value: 'editorial' }
              ],
              onChange: function (val) { setAttributes({ cardStyle: val }); }
            }),
            el(SelectControl, {
              label: __('Corner Style', 'gmbsync-reviews-widget-for-google'),
              value: attrs.radius,
              options: [
                { label: __('Use Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Rounded', 'gmbsync-reviews-widget-for-google'), value: 'rounded' },
                { label: __('Soft', 'gmbsync-reviews-widget-for-google'), value: 'soft' },
                { label: __('Sharp', 'gmbsync-reviews-widget-for-google'), value: 'sharp' }
              ],
              onChange: function (val) { setAttributes({ radius: val }); }
            }),
            el(SelectControl, {
              label: __('Summary Header', 'gmbsync-reviews-widget-for-google'),
              value: attrs.header,
              options: [
                { label: __('Use Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Full Card', 'gmbsync-reviews-widget-for-google'), value: 'full' },
                { label: __('Minimal', 'gmbsync-reviews-widget-for-google'), value: 'compact' },
                { label: __('Hidden', 'gmbsync-reviews-widget-for-google'), value: 'hidden' }
              ],
              onChange: function (val) { setAttributes({ header: val }); }
            }),
            el(SelectControl, {
              label: __('Review Date Format', 'gmbsync-reviews-widget-for-google'),
              value: attrs.dateFormat,
              options: [
                { label: __('Use Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Relative (e.g. 2 weeks ago)', 'gmbsync-reviews-widget-for-google'), value: 'relative' },
                { label: __('Exact Date', 'gmbsync-reviews-widget-for-google'), value: 'exact' }
              ],
              onChange: function (val) { setAttributes({ dateFormat: val }); }
            }),
            el(SelectControl, {
              label: __('Widget Language', 'gmbsync-reviews-widget-for-google'),
              value: attrs.language,
              options: buildLanguageOptions(),
              onChange: function (val) { setAttributes({ language: val }); }
            }),
            el(SelectControl, {
              label: __('Minimum Star Rating', 'gmbsync-reviews-widget-for-google'),
              value: attrs.minStars,
              options: [
                { label: __('Use Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('5 Stars Only', 'gmbsync-reviews-widget-for-google'), value: '5' },
                { label: __('4+ Stars', 'gmbsync-reviews-widget-for-google'), value: '4' },
                { label: __('3+ Stars', 'gmbsync-reviews-widget-for-google'), value: '3' },
                { label: __('All Reviews', 'gmbsync-reviews-widget-for-google'), value: '1' }
              ],
              onChange: function (val) { setAttributes({ minStars: val }); }
            }),
            el(SelectControl, {
              label: __('Initial Grid Reviews (Before Load More)', 'gmbsync-reviews-widget-for-google'),
              value: gridCountVal,
              options: [
                { label: __('Use Studio Default (6 desktop / 3 mobile)', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('3 Reviews', 'gmbsync-reviews-widget-for-google'), value: '3' },
                { label: __('6 Reviews (3 on mobile)', 'gmbsync-reviews-widget-for-google'), value: '6' },
                { label: __('9 Reviews (3 on mobile)', 'gmbsync-reviews-widget-for-google'), value: '9' },
                { label: __('Show All (No Load More)', 'gmbsync-reviews-widget-for-google'), value: '0' }
              ],
              onChange: function (val) { setAttributes({ gridInitialCount: val, initialReviews: val }); }
            }),
            el(SelectControl, {
              label: __('Show "Write a Review" Button', 'gmbsync-reviews-widget-for-google'),
              value: showWriteModeVal,
              options: [
                { label: __('Use Studio Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Show', 'gmbsync-reviews-widget-for-google'), value: 'true' },
                { label: __('Hide', 'gmbsync-reviews-widget-for-google'), value: 'false' }
              ],
              onChange: function (val) { setAttributes({ showWriteReviewMode: val, showWriteReview: val !== 'false' }); }
            }),
            el(SelectControl, {
              label: __('Sort Reviews', 'gmbsync-reviews-widget-for-google'),
              value: attrs.sortBy,
              options: [
                { label: __('Use Studio Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Pinned + Newest', 'gmbsync-reviews-widget-for-google'), value: 'pinned_newest' },
                { label: __('Newest First', 'gmbsync-reviews-widget-for-google'), value: 'newest' },
                { label: __('Highest Rated First', 'gmbsync-reviews-widget-for-google'), value: 'highest' }
              ],
              onChange: function (val) { setAttributes({ sortBy: val }); }
            }),
            el(SelectControl, {
              label: __('Hide Star-Only Reviews (No Text)', 'gmbsync-reviews-widget-for-google'),
              value: attrs.hideTextless,
              options: [
                { label: __('Use Studio Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Hide Empty Reviews', 'gmbsync-reviews-widget-for-google'), value: 'true' },
                { label: __('Show All Reviews', 'gmbsync-reviews-widget-for-google'), value: 'false' }
              ],
              onChange: function (val) { setAttributes({ hideTextless: val }); }
            }),
            el(TextControl, {
              label: __('Include Keywords (comma-separated)', 'gmbsync-reviews-widget-for-google'),
              help: __('Leave blank to inherit Widget Studio setting.', 'gmbsync-reviews-widget-for-google'),
              value: attrs.includeKeywords,
              onChange: function (val) { setAttributes({ includeKeywords: val }); }
            }),
            el(TextControl, {
              label: __('Exclude Keywords (comma-separated)', 'gmbsync-reviews-widget-for-google'),
              help: __('Leave blank to inherit Widget Studio setting.', 'gmbsync-reviews-widget-for-google'),
              value: attrs.excludeKeywords,
              onChange: function (val) { setAttributes({ excludeKeywords: val }); }
            }),
            el(SelectControl, {
              label: __('Badge Placement', 'gmbsync-reviews-widget-for-google'),
              value: attrs.floatingPosition,
              options: [
                { label: __('Use Studio Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Inline in Content', 'gmbsync-reviews-widget-for-google'), value: 'inline' },
                { label: __('Floating Bottom Left', 'gmbsync-reviews-widget-for-google'), value: 'bottom-left' },
                { label: __('Floating Bottom Right', 'gmbsync-reviews-widget-for-google'), value: 'bottom-right' }
              ],
              onChange: function (val) { setAttributes({ floatingPosition: val }); }
            }),
            el(SelectControl, {
              label: __('Badge Click Action', 'gmbsync-reviews-widget-for-google'),
              value: attrs.badgeClick,
              options: [
                { label: __('Use Studio Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Open Reviews Drawer', 'gmbsync-reviews-widget-for-google'), value: 'drawer' },
                { label: __('Open Google Review Link', 'gmbsync-reviews-widget-for-google'), value: 'google' }
              ],
              onChange: function (val) { setAttributes({ badgeClick: val }); }
            }),
            el(SelectControl, {
              label: __('Hide Badge on Mobile', 'gmbsync-reviews-widget-for-google'),
              value: attrs.hideMobile,
              options: [
                { label: __('Use Studio Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Hide on Mobile', 'gmbsync-reviews-widget-for-google'), value: 'true' },
                { label: __('Show on Mobile', 'gmbsync-reviews-widget-for-google'), value: 'false' }
              ],
              onChange: function (val) { setAttributes({ hideMobile: val }); }
            }),
            el(SelectControl, {
              label: __('Font Family', 'gmbsync-reviews-widget-for-google'),
              value: attrs.font,
              options: [
                { label: __('Use Studio Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Inherit Site Font', 'gmbsync-reviews-widget-for-google'), value: 'inherit' },
                { label: __('System Sans', 'gmbsync-reviews-widget-for-google'), value: 'system' },
                { label: __('Serif', 'gmbsync-reviews-widget-for-google'), value: 'serif' },
                { label: __('Monospace', 'gmbsync-reviews-widget-for-google'), value: 'mono' }
              ],
              onChange: function (val) { setAttributes({ font: val }); }
            }),
            el(SelectControl, {
              label: __('Heading Size', 'gmbsync-reviews-widget-for-google'),
              value: attrs.titleSize,
              options: [
                { label: __('Use Studio Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Small', 'gmbsync-reviews-widget-for-google'), value: 'sm' },
                { label: __('Medium', 'gmbsync-reviews-widget-for-google'), value: 'md' },
                { label: __('Large', 'gmbsync-reviews-widget-for-google'), value: 'lg' }
              ],
              onChange: function (val) { setAttributes({ titleSize: val }); }
            }),
            el(SelectControl, {
              label: __('Review Text Size', 'gmbsync-reviews-widget-for-google'),
              value: attrs.bodySize,
              options: [
                { label: __('Use Studio Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Small', 'gmbsync-reviews-widget-for-google'), value: 'sm' },
                { label: __('Medium', 'gmbsync-reviews-widget-for-google'), value: 'md' },
                { label: __('Large', 'gmbsync-reviews-widget-for-google'), value: 'lg' }
              ],
              onChange: function (val) { setAttributes({ bodySize: val }); }
            }),
            el(TextControl, {
              label: __('Card Background Hex Override', 'gmbsync-reviews-widget-for-google'),
              help: __('Leave blank to inherit Widget Studio surface color.', 'gmbsync-reviews-widget-for-google'),
              value: attrs.cardBg,
              placeholder: '#ffffff',
              onChange: function (val) { setAttributes({ cardBg: val }); }
            }),
            el(TextControl, {
              label: __('Text Color Hex Override', 'gmbsync-reviews-widget-for-google'),
              help: __('Leave blank to inherit Widget Studio text color.', 'gmbsync-reviews-widget-for-google'),
              value: attrs.textColor,
              placeholder: '#0f172a',
              onChange: function (val) { setAttributes({ textColor: val }); }
            }),
            el(TextControl, {
              label: __('Star Color Hex Override', 'gmbsync-reviews-widget-for-google'),
              help: __('Leave blank to inherit Widget Studio star color.', 'gmbsync-reviews-widget-for-google'),
              value: attrs.starColor,
              placeholder: '#f59e0b',
              onChange: function (val) { setAttributes({ starColor: val }); }
            }),
            el(TextControl, {
              label: __('Brand Accent Hex', 'gmbsync-reviews-widget-for-google'),
              value: attrs.accent,
              placeholder: cfg.defaultAccent || '#2563eb',
              onChange: function (val) { setAttributes({ accent: val }); }
            })
          )
        ),
        el(
          'div',
          blockProps,
          activeId && ServerSideRender
            ? el(
                'div',
                { ref: previewWrapRef },
                el(ServerSideRender, {
                  block: 'gmbsync/reviews-widget',
                  attributes: attrs
                })
              )
            : el(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' } },
                el(
                  'div',
                  null,
                  el('strong', { style: { fontSize: '15px', display: 'block', marginBottom: '4px' } }, __('GMBSync Reviews for Google', 'gmbsync-reviews-widget-for-google')),
                  el(
                    'span',
                    { style: { fontSize: '12px', opacity: 0.85, display: 'block' } },
                    activeId
                      ? __('Widget: ', 'gmbsync-reviews-widget-for-google') + activeId + ' | ' + activeRender.toUpperCase() + ' | ' + activeLayout + ' | ' + activeTheme + ' | ' + activeStars + '+ stars'
                      : __('Enter a Widget ID in the Block Inspector or configure your default Widget ID in Settings -> GMBSync Reviews to preview live reviews.', 'gmbsync-reviews-widget-for-google')
                  ),
                  !activeId && cfg.settingsUrl
                    ? el(
                        'a',
                        {
                          href: cfg.settingsUrl,
                          target: '_blank',
                          rel: 'noopener noreferrer',
                          style: { display: 'inline-block', marginTop: '8px', fontSize: '12px', fontWeight: 700, color: activeTheme === 'dark' ? '#93c5fd' : '#2563eb' }
                        },
                        __('Open Settings -> GMBSync Reviews', 'gmbsync-reviews-widget-for-google')
                      )
                    : null
                ),
                el(
                  'span',
                  {
                    style: {
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: '999px',
                      background: '#2563eb',
                      color: '#ffffff'
                    }
                  },
                  __('Local Bundle (<25KB)', 'gmbsync-reviews-widget-for-google')
                )
              )
        )
      );
    },
    save: function () {
      return null;
    }
  });
})(
  window.wp.blocks,
  window.wp.element,
  window.wp.blockEditor,
  window.wp.components,
  window.wp.i18n,
  window.wp.serverSideRender
);
