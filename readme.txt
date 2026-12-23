=== GMBSync - Reviews Widget, Rich Snippets & AI Replies for Google ===
Contributors: jrobertse
Tags: google reviews, google business profile, woocommerce, rich snippets, google maps
Requires at least: 6.0
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 2.10.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Unlimited Google Business Profile reviews (<25KB, no API key) with SSR Rich Snippets, WooCommerce strips, Gutenberg, Elementor & AI replies.

== Description ==

**GMBSync - Reviews Widget, Rich Snippets & AI Replies for Google** is a lightweight, performance-first Google Business Profile reviews plugin for WordPress and WooCommerce.

Unlike legacy review plugins that bundle 200KB+ JavaScript libraries, expose billable Google Maps API keys, enforce strict monthly view caps, or bloat `wp_options` and custom database tables with background WP-Cron scrapers, GMBSync bundles a local, zero-dependency, human-readable widget script in under 25KB gzipped (`0.000` CLS) and fetches only lightweight JSON review data from your GMBSync workspace.

### Why GMBSync Stands Out

* **Sub-20KB Zero-Dependency Local Bundle:** Ships pure vanilla JavaScript (`assets/js/widget.min.js` production + readable `assets/js/widget.js` source for WordPress.org compliance) and scoped CSS (`assets/css/widget.min.css` + readable `assets/css/widget.css`, `17.78 KB` combined gzipped: `14,382 B` JS + `3,824 B` CSS) with `defer` loading, zero external script execution, and zero jQuery or React frontend overhead to preserve 100/100 Mobile and Desktop Core Web Vitals.
* **Wave-1 Server-Rendered Rich Snippet JSON-LD:** Caches your verified rating summary in a lightweight 6-hour WordPress transient and outputs deduplicated `LocalBusiness` + `AggregateRating` + `Review` Schema.org JSON-LD directly in initial HTML (`#gmbsync-ssr-schema`) so search engines and AI assistants read your star score without executing JavaScript.
* **1-Click WooCommerce Product Page Rating Strips:** Automatically embed a compact verified Google Rating Strip, Carousel, or Badge on single product pages (`woocommerce_after_add_to_cart_form`, `woocommerce_single_product_summary`, or `woocommerce_after_single_product_summary`) with zero theme file edits.
* **Native Gutenberg Block, Elementor Widget & Shortcodes:** Insert the native **GMBSync Reviews for Google** block in the Block Editor (`apiVersion: 3`), drag the **GMBSync Reviews for Google** widget in Elementor, or use shortcodes in Bricks, Divi, Beaver Builder, or GeneratePress.
* **Zero `wp_options` Review Table Bloat:** Review syncing runs off-site on GMBSync servers instead of hammering your WordPress database with cron jobs or storing thousands of duplicate review rows locally.
* **Official Google Business Profile OAuth Pagination:** Connect via official Google Business Profile OAuth 2.0 in your GMBSync workspace to bypass the 5-review Google Places API cap, sync your complete review history, and manage owner replies.
* **Optional Brand-Voice AI Replies & Negative Review Alerts:** Draft or automate brand-voice owner replies to 4-5 star Google reviews and receive 1-3 star triage notifications directly from your GMBSync workspace.
* **7 Native Display Layouts & Clean Defaults:** Horizontal swipeable Carousel, Responsive Grid, pure-CSS Masonry Wall, Vertical List, Scrolling Ticker, compact Product Rating Strip, and Inline/Floating Trust Badge (Light, Dark & Auto system themes + custom brand accent color). Optional attribution link is strictly opt-in and disabled by default.
* **Optional Review Shield QR & Feedback Embed:** Use `[gmbsync_invite]` when you want to embed a customer feedback and Google review composer card on a thank-you or review landing page.

### Free Forever vs Optional Paid Plans

Every feature inside this WordPress plugin is **100% unlocked with zero locked plugin code and unlimited monthly widget views** (all 4 display layouts, Wave-1 SSR Rich Snippet JSON-LD, WooCommerce product page auto-embed, Gutenberg block, Elementor widget, shortcodes, and opt-in attribution settings).

A free GMBSync account at [https://gmbsync.com](https://gmbsync.com) powers off-site Google Business Profile syncing, with optional paid workspace plans if you need faster sync intervals, multiple locations, or automated AI replies:

* **Free Forever ($0/month):** 1 Google Business Profile location, unlimited monthly widget views, all 4 layouts, Wave-1 SSR Rich Snippet JSON-LD, WooCommerce auto-embed, Review Shield link & counter QR standee, weekly + manual sync, and 5 AI reply drafts per month.
* **Pro ($14.99/month or $11.99/month billed annually):** Daily 24-hour automatic sync, 25 AI replies/month, and historical review archive import (Google Takeout / CSV).
* **Growth & AI ($29.99/month or $23.99/month billed annually):** Up to 3 locations, 6-hour GBP OAuth sync (12-hour Places-only fallback), 100 AI replies/month with 24/7 brand-voice 4-5 star autopilot and 1-3 star review alerts, plus Google Business Local Posts scheduling.
* **Agency ($59.99/month or $47.99/month billed annually):** Up to 10 client or franchise locations self-serve (11+ custom volume via `support@gmbsync.com`), 1-hour GBP OAuth priority sync (12-hour Places-only fallback), 1,000 AI replies/month, Remote MCP API access, and multi-location white-label workspace management.

### Available Shortcodes

* `[gmbsync]` or `[gmbsync_reviews]` - Renders your default review widget (Carousel, Grid, Strip, or Badge).
* `[gmbsync id="wdg_12345" layout="carousel" theme="light" min_stars="4" accent="#2563eb"]` - Overrides layout, theme, minimum star filter, or brand accent color per embed.
* `[gmbsync layout="grid" initial_reviews="6"]` - Grid layout automatically shows 6 reviews on desktop and 3 on mobile before a "Load more reviews" button (`initial_reviews="0"` shows all).
* `[gmbsync render="ssr" style="editorial" date_format="exact"]` - Renders semantic Wave-1 server-side HTML (`<section>`, `<figure>`, `<blockquote>`, `<time>`) directly from the shared 6-hour transient cache so every review is 100% readable and indexable even with JavaScript disabled, progressively enhanced with scrollbar-free carousel navigation, pill-dot markers, and collapsible quotes. Supports `style="editorial|default"`, `date_format="exact|relative"`, `header="full|compact|hidden"`, and `show_google_icon="true|false"`.
* `[gmbsync_strip]` - Renders a compact inline rating strip ideal below WooCommerce Add to Cart buttons or pricing sections.
* `[gmbsync_badge position="inline"]` - Embeds an inline or floating trust badge.
* `[gmbsync_invite id="loc_12345"]` - Embeds the optional GMBSync Review Shield customer feedback and Google review composer card.

### Headless PHP Helper for Custom Themes

Theme and block developers can fetch cached Google reviews directly in PHP templates with zero duplicate API calls (backed by the exact same 6-hour WordPress transient cache as Wave-1 JSON-LD):

    $data = gmbsync_get_reviews(
        'wdg_12345', // Optional: defaults to the saved Default Widget ID
        array(
            'min_stars'     => 4,
            'max_reviews'   => 6,
            'lang'          => 'en',
            'force_refresh' => false,
        )
    );

    if ( ! empty( $data['reviews'] ) ) {
        foreach ( $data['reviews'] as $review ) {
            echo esc_html( $review['reviewer_name'] );
            echo esc_html( $review['comment'] );
        }
    }

`gmbsync_get_reviews()` returns a structured array containing `widget`, `location`, `reviews`, and `attribution` (or an empty array safely on failure; pass `'return_wp_error' => true` to receive a `WP_Error` on HTTP failure).

== External services ==

This plugin runs all widget JavaScript locally from its own bundled `assets/js/widget.js` file and connects to external services only for public review JSON data, optional reviewer avatar images, and optional review invite iframes:

1. **GMBSync Public Widget API (`https://api.gmbsync.com/api/v1/widget/{widget_id}`)**
   * **What it is used for:** Retrieves your public synced Google Business Profile star rating, review count, and verified customer review JSON data for frontend widget display, admin connection verification, and optional 6-hour transient caching of server-rendered Schema.org `AggregateRating` JSON-LD.
   * **When it is called:** On frontend pages where a GMBSync block, shortcode, WooCommerce strip, or floating badge is active, when Wave-1 SSR JSON-LD refreshes its 6-hour transient, or when an administrator clicks Verify Connection or Refresh SEO Cache in Settings.
   * **Data sent:** Only the public GMBSync Widget ID configured by the site administrator and optional display filter parameters (`min_stars`, `max_reviews`, `lang`). No visitor personal data or WordPress user data is collected or transmitted.
   * Terms of Service: [https://gmbsync.com/terms](https://gmbsync.com/terms)
   * Privacy Policy: [https://gmbsync.com/privacy](https://gmbsync.com/privacy)
2. **GMBSync Review Link Page (`https://gmbsync.com/review`)**
   * **What it is used for:** Loaded inside an iframe only if a site administrator explicitly inserts the optional `[gmbsync_invite]` shortcode.
   * **Data sent:** Only the public GMBSync Location ID specified by the administrator.
   * Terms of Service: [https://gmbsync.com/terms](https://gmbsync.com/terms)
   * Privacy Policy: [https://gmbsync.com/privacy](https://gmbsync.com/privacy)
3. **Google User Content (`https://lh3.googleusercontent.com`)**
   * **What it is used for:** Displays public Google-hosted reviewer avatar photos returned alongside synced Google Business Profile reviews when reviewer avatars are enabled. Images are loaded directly in the browser with `loading="lazy"` and `referrerpolicy="no-referrer"`, falling back cleanly to reviewer initials if unavailable.
   * **When it is called:** On frontend pages where a GMBSync review widget renders review cards with reviewer avatars enabled.
   * **Data sent:** Standard browser image request to Google's public avatar host with `referrerpolicy="no-referrer"` so your site URL is not sent in the referrer header.
   * Terms of Service: [https://policies.google.com/terms](https://policies.google.com/terms)
   * Privacy Policy: [https://policies.google.com/privacy](https://policies.google.com/privacy)

== Installation ==

1. Install **GMBSync - Reviews Widget, Rich Snippets & AI Replies for Google** from the WordPress Plugin Directory, or upload `gmbsync-reviews-widget-for-google.zip` via **Plugins > Add New > Upload Plugin**.
2. Activate the plugin through the **Plugins** menu in WordPress.
3. Navigate to **Settings > GMBSync Reviews**.
4. Create or sign in to your account at [https://gmbsync.com](https://gmbsync.com), connect your Google Business Profile, and copy your **Widget ID** (`wdg_...`).
5. Paste your Widget ID, click **Verify Connection**, and click **Save GMBSync Settings**.
6. Add the **GMBSync Reviews for Google** Gutenberg block, Elementor widget, WooCommerce product strip toggle, or `[gmbsync]` shortcode to any page.

== Frequently Asked Questions ==

= Do I need a Google Maps / Places API key or Google Cloud billing card? =
No. GMBSync manages official Google Business Profile OAuth synchronization on its own servers so you never need to configure Google Cloud billing or expose API keys inside WordPress.

= Does this plugin load external JavaScript from a third-party server? =
No. All widget JavaScript (`assets/js/widget.js`) is bundled locally inside this plugin and enqueued from your own WordPress site with `defer`. The widget only fetches public review JSON data from `https://api.gmbsync.com/api/v1/widget/{widget_id}`.

= Does this plugin add a "Powered by" or credit link automatically? =
No. External attribution links are disabled by default. Site administrators can optionally enable the "Verified by GMBSync" attribution link in **Settings > GMBSync Reviews** if they choose to.

= Does this plugin output Google Rich Snippet JSON-LD on initial HTML load? =
Yes. When **Server-Rendered AggregateRating JSON-LD** is enabled in Settings, GMBSync caches your verified summary in a 6-hour WordPress transient and outputs deduplicated `LocalBusiness` + `AggregateRating` + `Review` JSON-LD directly in initial HTML (`#gmbsync-ssr-schema`).

= Can I show multiple GMBSync widgets on the same page? =
Yes. Version 2.0 uses class-based widget mount containers (`.gmbsync-widget`) with zero duplicate HTML IDs, so you can place a Product Rating Strip above the fold and a full Review Carousel further down the same page.

= Is WooCommerce supported out of the box? =
Yes. Enable **WooCommerce Product Page Auto-Embed** in **Settings > GMBSync Reviews** to automatically show your verified rating strip below Add to Cart or inside the product summary with zero code edits.

= Is GMBSync compatible with WP Rocket, LiteSpeed Cache, and Cloudflare APO? =
Yes. Because live reviews hydrate asynchronously from JSON while the local script loads with `defer`, full-page HTML caches keep serving fast cached pages without requiring cache purges when new reviews arrive.

== Screenshots ==

1. GMBSync Settings page with live Widget ID connection verification, Wave-1 SSR JSON-LD cache controls, WooCommerce auto-embed, and interactive Shortcode Builder.
2. Responsive Reviews Carousel widget in Light and Dark themes (<25KB gzipped local bundle, 0.000 CLS).
3. Compact Rating Strip automatically positioned below WooCommerce Add to Cart buttons.
4. Native Gutenberg Block Editor inspector with live layout, theme, minimum star filter, and brand accent controls.

== Changelog ==

= 2.10.0 =
* Fixed Settings sanitization and custom ARIA listboxes so empty appearance defaults stay empty and inherit live Widget Studio settings instead of overwriting them with hardcoded values.
* Converted the default "Write a Review" header button setting to a tri-state Studio-default / Show / Hide listbox and fixed SSR empty defaults so fresh installs display the button and preserve paginated Grid defaults (`6`).
* Exposed all 7 display layouts (including Masonry Wall, Vertical List, and Scrolling Ticker), `auto` system theme, and Studio-default options in Settings and the Shortcode Builder (preserving `ticker` on save), plus added font, heading/body size, and color override attributes in Gutenberg and shortcodes.
* Fixed SSR floating badge CSS class selectors (`gmbsync-ssr--floating-bottom-left` / `right`), wired interactive `badge_click` (`drawer` review panel and `google` outbound link), applied `hide_mobile` across all layouts, and extended empty-reviews guards to Masonry, List, and Ticker.
* Added a WCAG 2.2 AA Pause/Play button to the SSR Ticker, made the reduced-motion ticker viewport keyboard-focusable, prevented focusable read-more or translate toggles inside `aria-hidden` ticker clones, and stopped inline `theme="auto"` custom colors from overriding dark-mode contrast tokens.
* Improved WP Admin accessibility with `aria-describedby`, `aria-invalid`, `role="alert"` error announcements, and a dedicated polite live region for clipboard and SEO cache refresh status.
* Preserved `auto` theme, all 7 layouts, `badge_click`, `floating_position`, `hide_mobile`, `ai_summary`, and Widget Studio style/filter metadata in the shared SSR transient normalizer.

= 2.9.0 =
* Aligned Gutenberg block, Elementor widget, and shortcodes with GMBSync Widget Studio defaults (empty controls now inherit live Studio settings instead of overriding them).
* Added filtering, sorting (`pinned_newest`/`newest`/`highest`), keyword include/exclude, `ticker` scrolling marquee, floating badge placement, badge click action, and mobile visibility controls across Gutenberg and Elementor.
* Upgraded Wave-1 SSR (`[gmbsync render="ssr"]`) to render AI Review Summary, custom title & caption, WCAG-checked custom colors/fonts/sizes, translated review text with `"Show original"` toggle, Masonry/List/Ticker CSS layouts, Auto system theme, and floating badge placement.
* Performance & reliability: added `<link rel="preload" as="style">` for local widget CSS when active and emitted `data-css-src` on widget containers as a fallback when optimizers strip inline scripts.
* Accessibility: improved dark-theme Gutenberg preview link contrast (`#93c5fd`, `>=7.5:1`) and removed `tabindex="0"` from static non-carousel SSR tracks.

= 2.8.0 =
* Added dual-file minified storefront assets (`assets/js/widget.min.js` `14,382 B` gzipped, `assets/css/widget.min.css` `3,824 B` gzipped, `assets/js/ssr-reviews.min.js`, and `assets/css/ssr-reviews.min.css`) enqueued automatically unless `SCRIPT_DEBUG` is enabled, while preserving full human-readable source files (`widget.js`, `widget.css`, `ssr-reviews.js`, `ssr-reviews.css`) for WordPress.org Guideline 4 compliance.
* Extracted stylesheet architecture with shared constructable `CSSStyleSheet` (`adoptedStyleSheets`) across Shadow DOM mounts, canonical multi-widget request deduplication, and `IntersectionObserver` lazy hydration for below-the-fold widgets.
* Added pure-CSS Masonry Wall and Vertical List layouts, `inline` Trust Badge placement with mobile hide option, `auto` system theme with system/inherit font stacks, and passive zero-PII `gmbsync:event` / `dataLayer` / `gtag` analytics hooks across Shortcodes, Gutenberg Block, Elementor Widget, and WP Admin (fixing the prior "Masonry Grid" label).
* Fixed WCAG 2.2 AA accessibility issues: preserved keyboard Tab focus across all 17 custom listboxes in WP Admin (`assets/js/admin.js`), added accessible `.gmb-carousel` `aria-label`, and enforced `24x24` minimum button targets (`.gmbsync-ssr-toggle` and widget controls).

= 2.7.0 =
* Added Stale-While-Revalidate SEO & SSR transient caching (6-hour fresh window inside a 7-day transient) with a 60-second stampede lock, non-blocking WP-Cron background refresh (`gmbsync_refresh_widget_cache`), and full lock/cron cleanup in `uninstall.php`.
* Enforced WCAG 2.2 AA `4.5:1` contrast verification on SSR custom accent colors (`class-gmbsync-shortcodes.php`), upgraded focus/border contrast in `admin.css` and `ssr-reviews.css`, and added polite `aria-live` filter status announcements and accessible badge screen-reader labels in `assets/js/widget.js`.
* Bundled local `assets/js/widget.js` unminified and human-readable (`19.45 KB` gzipped, emitted directly from `src/widget.src.js` with readable class names and zero external runtime dependencies) for WordPress.org Guideline 4 compliance.

= 2.6.0 =
* Exposed `render` (`js` / `ssr`), `card_style` (`default` / `editorial`), `language` (`auto` + 19 locales), `grid_initial_count` / `initial_reviews`, and `show_write_review` across Gutenberg Block, Elementor Widget, Shortcodes, and WP Admin Settings & Shortcode Builder.
* Upgraded the Gutenberg Block Editor to render live widget previews directly inside the editor via `wp.serverSideRender` (`wp-server-side-render`) when a Widget ID is configured, with a clean setup prompt when empty.
* Added an inline live widget preview container inside the WP Admin Shortcode Builder powered by the bundled `assets/js/widget.js`.
* Updated bundled `assets/js/widget.js` with `show_write_review_cta` and sanitized `custom_css` support.

= 2.5.0 =
* Upgraded bundled local widget to v4.6.0 with automatic responsive Grid "Load more reviews" pagination (6 cards initially on desktop, 3 on mobile) and Owner Response truncation with inline "Read more / Show less" toggle.
* Added `initial_reviews` and `mobile_initial_reviews` shortcode attributes plus Initial Grid Reviews controls in Gutenberg and Elementor, synced with Widget Studio `grid_initial_count`.
* Added localized "Load more reviews" (`loadMoreReviews`) UI copy across all 19 supported languages and progressive Grid pagination + owner reply clamping in Wave-1 SSR (`[gmbsync render="ssr"]`).

= 2.4.0 =
* Upgraded bundled local widget to v4.5.0 with client-side filter controls (`data-hide-textless`, `data-include-keywords`, `data-exclude-keywords`, `data-sort`, `data-max-reviews`).
* Completed WCAG 2.2 AA accessibility upgrades across both JS and Wave-1 SSR widgets: Pause/Play autoplay toggle, `24x24` carousel dot hit targets, accessible contrast tokens, `aria-expanded` toggles, and keyboard-trapped `inert` review drawer with focus restoration.
* Replaced native `<select>` elements in WP Admin Settings and the Shortcode Builder with custom WAI-ARIA `role="listbox"` controls with full keyboard navigation.

= 2.3.0 =
* Upgraded bundled local widget to v4.4.0 with Editorial / Minimal card style, localized exact date formatting, and optional Google icon toggle (`show_google_icon`).
* Added Wave-1 Server-Side Rendered shortcode mode `[gmbsync render="ssr"]` with semantic initial HTML, hidden native scrollbars, expanding pill-dot pagination, and progressive quote expansion.
* Added documented `gmbsync_get_reviews()` headless PHP helper sharing the existing 6-hour WordPress transient cache with zero duplicate API requests.

= 2.2.0 =
* Auto-localized widget UI across 19 languages (including Lithuanian, German, French, Spanish, Afrikaans, Polish, Dutch, Nordic & Baltic locales) plus native `Intl.RelativeTimeFormat` dates.
* Added responsive `auto-fit` grid, balanced 2x2 grid for 2/4 reviews, centered small-count carousels, and a `1240px` max-width guardrail for full-width page-builder rows.
* Inherited host-theme typography, brand-accent verified badges, Corner Style (`rounded`/`soft`/`sharp`), Summary Header (`full`/`compact`/`hidden`), and new `[gmbsync radius="..." header="..." lang="..."]` shortcode attributes.
* Fixed carousel card shadow clipping with generous scrollport bleed padding and crisp Slide 0 snap alignment.

= 2.1.0 =
* Added 1-Click Return-Trip Connect from Settings -> GMBSync Reviews with nonce verification (`wp_verify_nonce`), automatic Widget ID and Location ID saving, and instant Wave-1 SSR JSON-LD transient refresh.
* Added a primary "Connect Google Reviews Free" CTA button directly inside the setup status card alongside clear connection confirmation notices.

= 2.0.0 =
* Bundled the sub-25KB zero-dependency widget renderer locally inside `assets/js/widget.js` for zero remote script execution and full WordPress.org compliance.
* Made attribution credit link strictly opt-in (`show_credit_link`, disabled by default).
* Added Wave-1 Server-Rendered `LocalBusiness` + `AggregateRating` + `Review` JSON-LD (`#gmbsync-ssr-schema`) backed by a 6-hour WordPress transient with 1-click cache refresh.
* Added native WooCommerce Single Product Rating Strip auto-embed with selectable hook placement.
* Added `strip` (Product Rating Strip) layout and custom brand accent color across Shortcodes, Gutenberg Block, and Elementor Widget.
* Added `[gmbsync_reviews]` and `[gmbsync_strip]` shortcodes and migrated containers to class-based mounts so multiple widgets render cleanly on the same page.
* Upgraded Admin connection tester to nonce-protected server-side WordPress AJAX (`wp_remote_get`), added clean `uninstall.php`, and verified full WordPress 7.1 & Plugin Check compliance.

= 1.0.2 =
* Added Gutenberg Block, Elementor Widget, Interactive Shortcode Builder, and Sitewide Floating Trust Badge.

= 1.0.0 =
* Initial release.

== Upgrade Notice ==

= 2.10.0 =
Preserves Widget Studio inheritance for empty plugin defaults, fixes the fresh-install SSR "Write a Review" button and floating badge positioning, adds Pause/Play and keyboard accessibility to the SSR ticker, isolates `theme="auto"` dark-mode contrast tokens, and improves WP Admin accessibility.

= 2.9.0 =
Syncs Gutenberg, Elementor, and Wave-1 SSR with full Widget Studio parity (filtering, sorting, ticker layout, AI Review Summary, custom colors/fonts, translations, floating badges), preloads widget CSS, and fixes dark-theme preview contrast and static track focus.

= 2.8.0 =
Ships dual-file minified production assets (`17.78 KB` combined gzipped JS+CSS, human-readable sources kept), pure-CSS Masonry & List layouts, inline badge + mobile visibility, `auto` system theme, zero-PII GA4/GTM events, and WCAG 2.2 AA keyboard/target-size fixes.

= 2.7.0 =
Adds Stale-While-Revalidate background WP-Cron transient caching for zero-latency SSR Rich Snippets, WCAG 2.2 AA contrast enforcement, and an unminified, human-readable local `assets/js/widget.js` (`19.45 KB` gzipped, same source as `src/widget.src.js`).

= 2.6.0 =
Adds live Gutenberg ServerSideRender previews, inline WP Admin Shortcode Builder previews, and full `render`, `card_style`, `language`, `grid_initial_count`, and `show_write_review` controls across Gutenberg, Elementor, Shortcodes, and Settings.

= 2.5.0 =
Upgrades the local widget to v4.6.0 and Wave-1 SSR to add responsive Grid "Load more reviews" pagination (6 desktop / 3 mobile) and Owner Response "Read more" truncation to eliminate endless mobile scrolling.

= 2.4.0 =
Upgrades the local widget to v4.5.0 with client-side keyword/text/sort filtering, WCAG 2.2 AA keyboard, contrast, and autoplay accessibility fixes, and accessible ARIA listboxes in WP Admin.

= 2.2.0 =
Auto-localizes the widget across 19 languages, adds balanced `auto-fit` / 2x2 grids and centered small-count carousels, inherits site typography, harmonizes verified badge colors, and removes carousel shadow clipping.

= 2.1.0 =
Adds 1-click return-trip WordPress connection from the GMBSync Dashboard with nonce protection and automatic Wave-1 SEO schema cache refresh.

= 2.0.0 =
Bundles the sub-25KB widget script locally, adds Wave-1 Server-Rendered Rich Snippet JSON-LD, native WooCommerce product rating strips, opt-in attribution settings, and WordPress 7.1 compatibility.
