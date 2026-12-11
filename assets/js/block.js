(function (blocks, element, blockEditor, components, i18n) {
  'use strict';

  var el = element.createElement;
  var __ = i18n.__;
  var InspectorControls = blockEditor.InspectorControls;
  var useBlockProps = blockEditor.useBlockProps;
  var PanelBody = components.PanelBody;
  var TextControl = components.TextControl;
  var SelectControl = components.SelectControl;

  var cfg = window.gmbsyncBlockConfig || {};

  blocks.registerBlockType('gmbsync/reviews-widget', {
    apiVersion: 3,
    title: __('GMBSync Reviews for Google', 'gmbsync-reviews-widget-for-google'),
    description: __('Embed live verified Google Business Profile reviews (<15KB local bundle, 0.000 CLS) with Rich Snippet JSON-LD.', 'gmbsync-reviews-widget-for-google'),
    icon: 'star-filled',
    category: 'widgets',
    keywords: ['reviews', 'gmbsync', 'rating', 'testimonials', 'google'],
    attributes: {
      widgetId: { type: 'string', default: '' },
      layout: { type: 'string', default: '' },
      theme: { type: 'string', default: '' },
      minStars: { type: 'string', default: '' },
      initialReviews: { type: 'string', default: '' },
      accent: { type: 'string', default: '' }
    },
    edit: function (props) {
      var attrs = props.attributes;
      var setAttributes = props.setAttributes;
      var blockProps = useBlockProps({
        style: {
          padding: '20px 24px',
          borderRadius: '14px',
          border: '1px solid #cbd5e1',
          background: attrs.theme === 'dark' ? '#0f172a' : '#f8fafc',
          color: attrs.theme === 'dark' ? '#f8fafc' : '#0f172a'
        }
      });

      var activeId = attrs.widgetId || cfg.defaultWidgetId || '';
      var activeLayout = attrs.layout || cfg.defaultLayout || 'carousel';
      var activeTheme = attrs.theme || cfg.defaultTheme || 'light';
      var activeStars = attrs.minStars || cfg.defaultMinStars || '4';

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
              label: __('Layout', 'gmbsync-reviews-widget-for-google'),
              value: attrs.layout,
              options: [
                { label: __('Use Default', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('Carousel Slider', 'gmbsync-reviews-widget-for-google'), value: 'carousel' },
                { label: __('3-Column Masonry Grid', 'gmbsync-reviews-widget-for-google'), value: 'grid' },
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
                { label: __('Dark Mode', 'gmbsync-reviews-widget-for-google'), value: 'dark' }
              ],
              onChange: function (val) { setAttributes({ theme: val }); }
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
              value: attrs.initialReviews,
              options: [
                { label: __('Use Studio Default (6 desktop / 3 mobile)', 'gmbsync-reviews-widget-for-google'), value: '' },
                { label: __('3 Reviews', 'gmbsync-reviews-widget-for-google'), value: '3' },
                { label: __('6 Reviews (3 on mobile)', 'gmbsync-reviews-widget-for-google'), value: '6' },
                { label: __('9 Reviews (3 on mobile)', 'gmbsync-reviews-widget-for-google'), value: '9' },
                { label: __('Show All (No Load More)', 'gmbsync-reviews-widget-for-google'), value: '0' }
              ],
              onChange: function (val) { setAttributes({ initialReviews: val }); }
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
          el(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' } },
            el(
              'div',
              null,
              el('strong', { style: { fontSize: '15px', display: 'block' } }, __('GMBSync Reviews for Google', 'gmbsync-reviews-widget-for-google')),
              el(
                'span',
                { style: { fontSize: '12px', opacity: 0.78 } },
                activeId
                  ? __('Widget: ', 'gmbsync-reviews-widget-for-google') + activeId + ' | ' + activeLayout + ' | ' + activeTheme + ' | ' + activeStars + '+ stars'
                  : __('No Widget ID configured yet. Open Settings -> GMBSync Reviews or set one in the Block Inspector.', 'gmbsync-reviews-widget-for-google')
              )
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
              __('Local Bundle (<15KB)', 'gmbsync-reviews-widget-for-google')
            )
          )
        )
      );
    },
    save: function () {
      return null;
    }
  });
})(window.wp.blocks, window.wp.element, window.wp.blockEditor, window.wp.components, window.wp.i18n);
