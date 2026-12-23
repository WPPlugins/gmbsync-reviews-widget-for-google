<?php
/**
 * Server-Rendered (Wave-1) Schema.org LocalBusiness & AggregateRating JSON-LD.
 *
 * Fetches the public GMBSync widget summary via wp_remote_get() and caches it with
 * Stale-While-Revalidate (6-hour fresh window inside a 7-day WordPress transient)
 * plus a 60-second stampede lock and non-blocking WP-Cron background refresh.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'GMBSync_SEO' ) ) {

	/**
	 * Manages transient-cached Wave-1 JSON-LD output.
	 */
	class GMBSync_SEO {

		/**
		 * Singleton instance.
		 *
		 * @var GMBSync_SEO|null
		 */
		private static $instance = null;

		/**
		 * Widget IDs rendered on the current request.
		 *
		 * @var array
		 */
		private $active_widget_ids = array();

		/**
		 * Whether JSON-LD has already been printed on this request.
		 *
		 * @var bool
		 */
		private $schema_printed = false;

		/**
		 * Request-level in-memory cache keyed by transient key to avoid duplicate transient/HTTP reads.
		 *
		 * @var array
		 */
		private $runtime_cache = array();

		/**
		 * Returns singleton instance.
		 *
		 * @return GMBSync_SEO
		 */
		public static function get_instance() {
			if ( null === self::$instance ) {
				self::$instance = new self();
			}
			return self::$instance;
		}

		/**
		 * Constructor.
		 */
		private function __construct() {
			add_action( 'wp_head', array( $this, 'maybe_output_head_schema' ), 30 );
			add_action( 'wp_footer', array( $this, 'maybe_output_footer_schema' ), 5 );
			add_action( 'gmbsync_refresh_widget_cache', array( $this, 'handle_cron_refresh' ), 10, 3 );
		}

		/**
		 * Tracks a widget rendered in page content so footer fallback can emit schema if needed.
		 *
		 * @param string $widget_id Public GMBSync Widget ID.
		 */
		public function register_active_widget( $widget_id ) {
			$clean = GMBSync_Plugin::sanitize_identifier( $widget_id );
			if ( ! empty( $clean ) && ! in_array( $clean, $this->active_widget_ids, true ) ) {
				$this->active_widget_ids[] = $clean;
			}
		}

		/**
		 * Sanitizes an optional BCP-47 language tag (e.g., 'en', 'fr', 'pt-BR').
		 *
		 * @param string $lang Raw language code.
		 * @return string
		 */
		public static function sanitize_lang( $lang ) {
			$clean = sanitize_text_field( trim( (string) $lang ) );
			if ( '' === $clean || ! preg_match( '/^[a-zA-Z]{2,3}(-[a-zA-Z]{2,4})?$/', $clean ) ) {
				return '';
			}
			return $clean;
		}

		/**
		 * Parses an API review date string or Unix timestamp into ISO YYYY-MM-DD and Unix seconds.
		 *
		 * @param string|int|float $raw_date Raw date from API.
		 * @return array{iso: string, timestamp: int}
		 */
		public static function parse_review_date( $raw_date ) {
			$raw = sanitize_text_field( trim( (string) $raw_date ) );
			if ( '' === $raw ) {
				return array(
					'iso'       => '',
					'timestamp' => 0,
				);
			}

			if ( preg_match( '/^(\d{4}-\d{2}-\d{2})/', $raw, $matches ) ) {
				$ts = strtotime( $raw );
				if ( false === $ts ) {
					$ts = strtotime( $matches[1] . ' 00:00:00 UTC' );
				}
				return array(
					'iso'       => $matches[1],
					'timestamp' => $ts ? (int) $ts : 0,
				);
			}

			if ( preg_match( '/^\d{9,13}(?:\.\d+)?$/', $raw ) ) {
				$ts = (float) $raw;
				if ( $ts > 9999999999 ) {
					$ts = floor( $ts / 1000 );
				}
				$ts_int = (int) $ts;
				if ( $ts_int > 0 ) {
					return array(
						'iso'       => gmdate( 'Y-m-d', $ts_int ),
						'timestamp' => $ts_int,
					);
				}
			}

			$ts = strtotime( $raw );
			if ( false !== $ts && $ts > 0 ) {
				return array(
					'iso'       => gmdate( 'Y-m-d', $ts ),
					'timestamp' => (int) $ts,
				);
			}

			return array(
				'iso'       => '',
				'timestamp' => 0,
			);
		}

		/**
		 * Returns the transient cache key for a widget ID (and optional language / min-stars override).
		 *
		 * Base key without lang/min_stars remains `gmbsync_seo_{md5(widget_id)}` for full
		 * backwards compatibility with Settings and uninstall cleanup.
		 *
		 * @param string $widget_id          Public GMBSync Widget ID.
		 * @param string $lang               Optional BCP-47 language code.
		 * @param int    $min_stars_override Optional lower min_stars override (0 for default).
		 * @return string
		 */
		public static function get_transient_key( $widget_id, $lang = '', $min_stars_override = 0 ) {
			$clean      = GMBSync_Plugin::sanitize_identifier( $widget_id );
			$clean_lang = self::sanitize_lang( $lang );
			$min_stars  = absint( $min_stars_override );

			if ( '' === $clean_lang && 0 === $min_stars ) {
				return 'gmbsync_seo_' . md5( $clean );
			}

			$key_parts = $clean;
			if ( '' !== $clean_lang ) {
				$key_parts .= '|lang:' . strtolower( $clean_lang );
			}
			if ( $min_stars >= 1 && $min_stars <= 5 ) {
				$key_parts .= '|min:' . $min_stars;
			}

			return 'gmbsync_seo_' . md5( $key_parts );
		}

		/**
		 * Returns the 60-second stampede lock transient key matching a widget cache key.
		 *
		 * @param string $widget_id          Public GMBSync Widget ID.
		 * @param string $lang               Optional BCP-47 language code.
		 * @param int    $min_stars_override Optional lower min_stars override (0 for default).
		 * @return string
		 */
		public static function get_lock_key( $widget_id, $lang = '', $min_stars_override = 0 ) {
			$cache_key = self::get_transient_key( $widget_id, $lang, $min_stars_override );
			return 'gmbsync_lock_' . substr( $cache_key, strlen( 'gmbsync_seo_' ) );
		}

		/**
		 * Clears cached SEO & SSR review payload and any active stampede lock for a widget ID.
		 *
		 * @param string $widget_id Public GMBSync Widget ID.
		 * @param string $lang      Optional language code to clear alongside the base cache.
		 */
		public static function clear_cache( $widget_id, $lang = '' ) {
			$clean = GMBSync_Plugin::sanitize_identifier( $widget_id );
			if ( empty( $clean ) ) {
				return;
			}

			$langs_to_clear = array( '' );
			$clean_lang     = self::sanitize_lang( $lang );
			if ( '' !== $clean_lang ) {
				$langs_to_clear[] = $clean_lang;
			}

			$star_variants = array( 0, 1, 2, 3, 4, 5 );
			foreach ( $langs_to_clear as $target_lang ) {
				foreach ( $star_variants as $stars ) {
					$key      = self::get_transient_key( $clean, $target_lang, $stars );
					$lock_key = self::get_lock_key( $clean, $target_lang, $stars );
					delete_transient( $key );
					delete_transient( $lock_key );
					if ( null !== self::$instance ) {
						unset( self::$instance->runtime_cache[ $key ] );
					}
				}
			}
		}

		/**
		 * Acquires a 60-second stampede lock and schedules a single non-blocking WP-Cron refresh.
		 *
		 * @param string $widget_id Public GMBSync Widget ID.
		 * @param string $lang      Optional sanitized language code.
		 * @param int    $min_stars Explicit min_stars override (0 for default).
		 * @return bool True if scheduled, false if locked or invalid.
		 */
		private function schedule_background_refresh( $widget_id, $lang = '', $min_stars = 0 ) {
			$clean      = GMBSync_Plugin::sanitize_identifier( $widget_id );
			$clean_lang = self::sanitize_lang( $lang );
			$min_stars  = ( $min_stars >= 1 && $min_stars <= 5 ) ? (int) $min_stars : 0;
			if ( empty( $clean ) ) {
				return false;
			}

			$lock_key = self::get_lock_key( $clean, $clean_lang, $min_stars );
			if ( false !== get_transient( $lock_key ) ) {
				return false;
			}

			set_transient( $lock_key, time(), 60 );

			if ( ! wp_next_scheduled( 'gmbsync_refresh_widget_cache', array( $clean, $clean_lang, $min_stars ) ) ) {
				wp_schedule_single_event( time(), 'gmbsync_refresh_widget_cache', array( $clean, $clean_lang, $min_stars ) );
			}

			return true;
		}

		/**
		 * WP-Cron callback that refreshes stale or cold widget cache asynchronously.
		 *
		 * @param string $widget_id Public GMBSync Widget ID.
		 * @param string $lang      Optional language code.
		 * @param int    $min_stars Explicit min_stars override (0 for default).
		 */
		public function handle_cron_refresh( $widget_id, $lang = '', $min_stars = 0 ) {
			$clean      = GMBSync_Plugin::sanitize_identifier( $widget_id );
			$clean_lang = self::sanitize_lang( $lang );
			$min_stars  = ( $min_stars >= 1 && $min_stars <= 5 ) ? (int) $min_stars : 0;
			if ( empty( $clean ) ) {
				return;
			}

			$cache_key   = self::get_transient_key( $clean, $clean_lang, $min_stars );
			$existing    = get_transient( $cache_key );
			$max_reviews = ( is_array( $existing ) && isset( $existing['fetched_max_reviews'] ) && (int) $existing['fetched_max_reviews'] > 12 ) ? 50 : 12;

			$this->fetch_and_cache_record( $clean, $clean_lang, $min_stars, true, true, $max_reviews );
		}

		/**
		 * Returns true when an existing cached record only fetched a 12-review summary
		 * but the caller needs a full 50-review SSR payload and more reviews exist.
		 *
		 * @param array $cached  Cached record array.
		 * @param int   $req_max Desired max_reviews (12 or 50).
		 * @return bool
		 */
		private function record_needs_more_reviews( $cached, $req_max ) {
			if ( $req_max <= 12 ) {
				return false;
			}
			if ( isset( $cached['fetched_max_reviews'] ) && (int) $cached['fetched_max_reviews'] > 12 ) {
				return false;
			}
			$cached_reviews = isset( $cached['payload']['reviews'] ) && is_array( $cached['payload']['reviews'] ) ? $cached['payload']['reviews'] : array();
			if ( count( $cached_reviews ) < 12 ) {
				return false;
			}
			if ( isset( $cached['total_reviews'] ) && (int) $cached['total_reviews'] <= count( $cached_reviews ) ) {
				return false;
			}
			return true;
		}

		/**
		 * Fetches and caches (SWR: 6-hour fresh window inside 7-day transient) the normalized widget record
		 * shared by GMBSync_SEO JSON-LD, gmbsync_get_reviews(), and [gmbsync render="ssr"].
		 *
		 * @param string $widget_id          Sanitized GMBSync Widget ID.
		 * @param string $lang               Optional sanitized language code.
		 * @param int    $min_stars_override Optional explicit min_stars query param (0 to omit).
		 * @param bool   $force_refresh      Bypass transient cache when true.
		 * @param bool   $allow_sync         Allow blocking HTTP fetch on cold cache; false schedules WP-Cron.
		 * @param int    $max_reviews        Number of reviews to request (12 for JSON-LD summary, 50 for full SSR).
		 * @return array|WP_Error
		 */
		private function fetch_and_cache_record( $widget_id, $lang = '', $min_stars_override = 0, $force_refresh = false, $allow_sync = true, $max_reviews = 50 ) {
			$clean      = GMBSync_Plugin::sanitize_identifier( $widget_id );
			$clean_lang = self::sanitize_lang( $lang );
			$min_stars  = ( $min_stars_override >= 1 && $min_stars_override <= 5 ) ? (int) $min_stars_override : 0;
			$req_max    = ( (int) $max_reviews > 0 && (int) $max_reviews <= 12 ) ? 12 : 50;

			if ( empty( $clean ) ) {
				return new WP_Error(
					'gmbsync_missing_widget_id',
					__( 'A valid GMBSync Widget ID is required.', 'gmbsync-reviews-widget-for-google' )
				);
			}

			$cache_key = self::get_transient_key( $clean, $clean_lang, $min_stars );
			$lock_key  = self::get_lock_key( $clean, $clean_lang, $min_stars );

			if ( ! $force_refresh && isset( $this->runtime_cache[ $cache_key ] ) ) {
				$mem = $this->runtime_cache[ $cache_key ];
				if ( is_array( $mem ) && ! empty( $mem['empty'] ) ) {
					return new WP_Error(
						'gmbsync_cached_empty',
						__( 'GMBSync widget data is temporarily unavailable.', 'gmbsync-reviews-widget-for-google' )
					);
				}
				if ( is_array( $mem ) && isset( $mem['payload'] ) && is_array( $mem['payload'] ) ) {
					$needs_upgrade = $this->record_needs_more_reviews( $mem, $req_max );
					if ( ! $needs_upgrade || ! $allow_sync || false !== get_transient( $lock_key ) ) {
						$fresh_until = isset( $mem['fresh_until'] ) ? (int) $mem['fresh_until'] : 0;
						if ( time() >= $fresh_until ) {
							$this->schedule_background_refresh( $clean, $clean_lang, $min_stars );
						}
						return $mem;
					}
				}
			}

			if ( ! $force_refresh ) {
				$cached = get_transient( $cache_key );
				if ( is_array( $cached ) ) {
					if ( ! empty( $cached['empty'] ) ) {
						$this->runtime_cache[ $cache_key ] = $cached;
						return new WP_Error(
							'gmbsync_cached_empty',
							__( 'GMBSync widget data is temporarily unavailable.', 'gmbsync-reviews-widget-for-google' )
						);
					}
					if ( isset( $cached['payload'] ) && is_array( $cached['payload'] ) ) {
						$this->runtime_cache[ $cache_key ] = $cached;
						$needs_upgrade                     = $this->record_needs_more_reviews( $cached, $req_max );
						if ( ! $needs_upgrade || ! $allow_sync || false !== get_transient( $lock_key ) ) {
							$fresh_until = isset( $cached['fresh_until'] ) ? (int) $cached['fresh_until'] : 0;
							if ( time() >= $fresh_until ) {
								$this->schedule_background_refresh( $clean, $clean_lang, $min_stars );
							}
							return $cached;
						}
					}
				}
			}

			if ( ! $force_refresh && ! $allow_sync ) {
				$this->schedule_background_refresh( $clean, $clean_lang, $min_stars );
				return new WP_Error(
					'gmbsync_deferred_refresh',
					__( 'GMBSync widget cache refresh scheduled in background.', 'gmbsync-reviews-widget-for-google' )
				);
			}

			if ( ! $force_refresh && false !== get_transient( $lock_key ) ) {
				return new WP_Error(
					'gmbsync_refresh_in_progress',
					__( 'GMBSync widget cache refresh already in progress.', 'gmbsync-reviews-widget-for-google' )
				);
			}

			set_transient( $lock_key, time(), 60 );

			$query_args = array( 'max_reviews' => $req_max );
			if ( '' !== $clean_lang ) {
				$query_args['lang'] = $clean_lang;
			}
			if ( $min_stars > 0 ) {
				$query_args['min_stars'] = $min_stars;
			}

			$is_background_or_admin = is_admin() || ( function_exists( 'wp_doing_cron' ) && wp_doing_cron() ) || $force_refresh;
			$timeout                = $is_background_or_admin ? 5 : 2;

			$url      = add_query_arg( $query_args, GMBSYNC_API_BASE . rawurlencode( $clean ) );
			$response = wp_remote_get(
				$url,
				array(
					'timeout' => $timeout,
					'headers' => array(
						'Accept' => 'application/json',
					),
				)
			);

			if ( is_wp_error( $response ) ) {
				$existing_valid = get_transient( $cache_key );
				if ( is_array( $existing_valid ) && empty( $existing_valid['empty'] ) && isset( $existing_valid['payload'] ) ) {
					$this->runtime_cache[ $cache_key ] = $existing_valid;
					return $existing_valid;
				}
				$empty_marker                      = array( 'empty' => true );
				$this->runtime_cache[ $cache_key ] = $empty_marker;
				set_transient( $cache_key, $empty_marker, 15 * MINUTE_IN_SECONDS );
				return $response;
			}

			$status_code = (int) wp_remote_retrieve_response_code( $response );
			if ( 200 !== $status_code ) {
				$existing_valid = get_transient( $cache_key );
				if ( is_array( $existing_valid ) && empty( $existing_valid['empty'] ) && isset( $existing_valid['payload'] ) ) {
					$this->runtime_cache[ $cache_key ] = $existing_valid;
					return $existing_valid;
				}
				$empty_marker                      = array( 'empty' => true );
				$this->runtime_cache[ $cache_key ] = $empty_marker;
				set_transient( $cache_key, $empty_marker, 15 * MINUTE_IN_SECONDS );
				return new WP_Error(
					'gmbsync_api_http_error',
					sprintf(
						/* translators: %d: HTTP status code */
						__( 'GMBSync API returned HTTP %d.', 'gmbsync-reviews-widget-for-google' ),
						$status_code
					),
					array( 'status' => $status_code )
				);
			}

			$data = json_decode( wp_remote_retrieve_body( $response ), true );
			if ( ! is_array( $data ) || empty( $data['location'] ) || ! is_array( $data['location'] ) ) {
				$existing_valid = get_transient( $cache_key );
				if ( is_array( $existing_valid ) && empty( $existing_valid['empty'] ) && isset( $existing_valid['payload'] ) ) {
					$this->runtime_cache[ $cache_key ] = $existing_valid;
					return $existing_valid;
				}
				$empty_marker                      = array( 'empty' => true );
				$this->runtime_cache[ $cache_key ] = $empty_marker;
				set_transient( $cache_key, $empty_marker, 15 * MINUTE_IN_SECONDS );
				return new WP_Error(
					'gmbsync_invalid_payload',
					__( 'GMBSync API returned an invalid widget payload.', 'gmbsync-reviews-widget-for-google' )
				);
			}

			$loc         = $data['location'];
			$raw_widget  = isset( $data['widget'] ) && is_array( $data['widget'] ) ? $data['widget'] : array();
			$raw_reviews = isset( $data['reviews'] ) && is_array( $data['reviews'] ) ? $data['reviews'] : array();

			$avg      = isset( $loc['average_rating'] ) ? (float) $loc['average_rating'] : ( isset( $loc['rating'] ) ? (float) $loc['rating'] : 0.0 );
			$count    = isset( $loc['total_reviews'] ) ? (int) $loc['total_reviews'] : ( isset( $loc['review_count'] ) ? (int) $loc['review_count'] : count( $raw_reviews ) );
			$biz_name = isset( $loc['business_name'] ) ? sanitize_text_field( (string) $loc['business_name'] ) : ( isset( $loc['name'] ) ? sanitize_text_field( (string) $loc['name'] ) : get_bloginfo( 'name' ) );
			$address  = isset( $loc['address'] ) ? sanitize_text_field( (string) $loc['address'] ) : '';
			$rich_on  = ! isset( $raw_widget['enable_rich_snippet'] ) || false !== $raw_widget['enable_rich_snippet'];

			$card_style = isset( $raw_widget['card_style'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['card_style'] ) ) : 'default';
			if ( ! in_array( $card_style, array( 'default', 'editorial' ), true ) ) {
				$card_style = 'default';
			}

			$date_format = isset( $raw_widget['date_format'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['date_format'] ) ) : 'relative';
			if ( ! in_array( $date_format, array( 'relative', 'exact' ), true ) ) {
				$date_format = 'relative';
			}

			$header_style = isset( $raw_widget['header_style'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['header_style'] ) ) : 'full';
			if ( ! in_array( $header_style, array( 'full', 'compact', 'hidden' ), true ) ) {
				$header_style = 'full';
			}

			$corner_style = isset( $raw_widget['corner_style'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['corner_style'] ) ) : 'rounded';
			if ( ! in_array( $corner_style, array( 'rounded', 'soft', 'sharp' ), true ) ) {
				$corner_style = 'rounded';
			}

			$widget_theme = isset( $raw_widget['theme'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['theme'] ) ) : 'light';
			if ( ! in_array( $widget_theme, array( 'light', 'dark', 'auto' ), true ) ) {
				$widget_theme = 'light';
			}

			$layout_type = isset( $raw_widget['layout_type'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['layout_type'] ) ) : ( isset( $raw_widget['type'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['type'] ) ) : 'carousel' );
			if ( ! in_array( $layout_type, array( 'carousel', 'grid', 'masonry', 'list', 'ticker', 'strip', 'badge' ), true ) ) {
				$layout_type = 'carousel';
			}

			$is_watermarked = isset( $raw_widget['is_watermarked'] ) ? (bool) $raw_widget['is_watermarked'] : false;
			$show_watermark = isset( $raw_widget['show_watermark'] ) ? (bool) $raw_widget['show_watermark'] : $is_watermarked;

			$i18n_clean = array();
			if ( isset( $raw_widget['i18n'] ) && is_array( $raw_widget['i18n'] ) ) {
				foreach ( $raw_widget['i18n'] as $k => $v ) {
					if ( is_string( $v ) ) {
						$clean_key = preg_replace( '/[^A-Za-z0-9_]/', '', (string) $k );
						if ( '' !== $clean_key ) {
							$i18n_clean[ $clean_key ] = sanitize_text_field( $v );
						}
					}
				}
			}

			$widget_accent = isset( $raw_widget['accent_color'] ) ? GMBSync_Plugin::sanitize_hex( (string) $raw_widget['accent_color'] ) : '';

			$widget_min_stars = isset( $raw_widget['min_stars'] ) ? absint( $raw_widget['min_stars'] ) : 4;
			if ( $widget_min_stars < 1 || $widget_min_stars > 5 ) {
				$widget_min_stars = 4;
			}
			$widget_grid_initial = isset( $raw_widget['grid_initial_count'] ) ? min( 50, absint( $raw_widget['grid_initial_count'] ) ) : 6;

			$floating_pos = isset( $raw_widget['floating_position'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['floating_position'] ) ) : 'inline';
			if ( ! in_array( $floating_pos, array( 'inline', 'bottom-left', 'bottom-right' ), true ) ) {
				$floating_pos = 'inline';
			}
			$badge_click = isset( $raw_widget['badge_click'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['badge_click'] ) ) : 'drawer';
			if ( ! in_array( $badge_click, array( 'drawer', 'google' ), true ) ) {
				$badge_click = 'drawer';
			}
			$font_family = isset( $raw_widget['font_family'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['font_family'] ) ) : 'inherit';
			if ( ! in_array( $font_family, array( 'inherit', 'system', 'serif', 'mono' ), true ) ) {
				$font_family = 'inherit';
			}
			$title_size = isset( $raw_widget['title_size'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['title_size'] ) ) : 'md';
			if ( ! in_array( $title_size, array( 'sm', 'md', 'lg' ), true ) ) {
				$title_size = 'md';
			}
			$body_size = isset( $raw_widget['body_size'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['body_size'] ) ) : 'md';
			if ( ! in_array( $body_size, array( 'sm', 'md', 'lg' ), true ) ) {
				$body_size = 'md';
			}
			$sort_by = isset( $raw_widget['sort_by'] ) ? strtolower( sanitize_text_field( (string) $raw_widget['sort_by'] ) ) : '';
			if ( ! in_array( $sort_by, array( '', 'newest', 'highest', 'pinned_newest' ), true ) ) {
				$sort_by = '';
			}

			$normalized_widget = array(
				'id'                     => isset( $raw_widget['id'] ) ? GMBSync_Plugin::sanitize_identifier( (string) $raw_widget['id'] ) : $clean,
				'name'                   => isset( $raw_widget['name'] ) ? sanitize_text_field( (string) $raw_widget['name'] ) : $biz_name,
				'type'                   => $layout_type,
				'layout_type'            => $layout_type,
				'theme'                  => $widget_theme,
				'accent_color'           => $widget_accent,
				'card_bg_color'          => isset( $raw_widget['card_bg_color'] ) ? GMBSync_Plugin::sanitize_hex( (string) $raw_widget['card_bg_color'] ) : '',
				'text_color'             => isset( $raw_widget['text_color'] ) ? GMBSync_Plugin::sanitize_hex( (string) $raw_widget['text_color'] ) : '',
				'star_color'             => isset( $raw_widget['star_color'] ) ? GMBSync_Plugin::sanitize_hex( (string) $raw_widget['star_color'] ) : '',
				'font_family'            => $font_family,
				'title_size'             => $title_size,
				'body_size'              => $body_size,
				'custom_title'           => isset( $raw_widget['custom_title'] ) ? sanitize_text_field( (string) $raw_widget['custom_title'] ) : '',
				'custom_caption'         => isset( $raw_widget['custom_caption'] ) ? sanitize_text_field( (string) $raw_widget['custom_caption'] ) : '',
				'min_stars'              => $widget_min_stars,
				'grid_initial_count'     => $widget_grid_initial,
				'autoplay'               => isset( $raw_widget['autoplay'] ) ? (bool) $raw_widget['autoplay'] : true,
				'autoplay_speed'         => isset( $raw_widget['autoplay_speed'] ) ? absint( $raw_widget['autoplay_speed'] ) : 4500,
				'show_controls'          => isset( $raw_widget['show_controls'] ) ? (bool) $raw_widget['show_controls'] : true,
				'show_owner_replies'     => isset( $raw_widget['show_owner_replies'] ) ? (bool) $raw_widget['show_owner_replies'] : true,
				'show_date'              => isset( $raw_widget['show_date'] ) ? (bool) $raw_widget['show_date'] : true,
				'show_reviewer_photo'    => isset( $raw_widget['show_reviewer_photo'] ) ? (bool) $raw_widget['show_reviewer_photo'] : true,
				'show_google_icon'       => isset( $raw_widget['show_google_icon'] ) ? (bool) $raw_widget['show_google_icon'] : true,
				'show_verified_badge'    => isset( $raw_widget['show_verified_badge'] ) ? (bool) $raw_widget['show_verified_badge'] : true,
				'show_write_review_cta'  => isset( $raw_widget['show_write_review_cta'] ) ? (bool) $raw_widget['show_write_review_cta'] : true,
				'show_ai_summary'        => ! empty( $raw_widget['show_ai_summary'] ),
				'auto_translate_reviews' => ! empty( $raw_widget['auto_translate_reviews'] ),
				'hide_textless'          => ! empty( $raw_widget['hide_textless'] ),
				'sort_by'                => $sort_by,
				'include_keywords'       => isset( $raw_widget['include_keywords'] ) ? sanitize_text_field( (string) $raw_widget['include_keywords'] ) : '',
				'exclude_keywords'       => isset( $raw_widget['exclude_keywords'] ) ? sanitize_text_field( (string) $raw_widget['exclude_keywords'] ) : '',
				'floating_position'      => $floating_pos,
				'badge_click'            => $badge_click,
				'hide_mobile'            => ! empty( $raw_widget['hide_mobile'] ),
				'enable_rich_snippet'    => $rich_on,
				'corner_style'           => $corner_style,
				'header_style'           => $header_style,
				'card_style'             => $card_style,
				'date_format'            => $date_format,
				'language'               => isset( $raw_widget['language'] ) ? self::sanitize_lang( (string) $raw_widget['language'] ) : $clean_lang,
				'i18n'                   => $i18n_clean,
				'is_watermarked'         => $is_watermarked,
				'show_watermark'         => $show_watermark,
			);

			$raw_maps_url = '';
			if ( ! empty( $loc['google_maps_url'] ) ) {
				$raw_maps_url = (string) $loc['google_maps_url'];
			} elseif ( ! empty( $loc['maps_url'] ) ) {
				$raw_maps_url = (string) $loc['maps_url'];
			}
			$normalized_location = array(
				'id'               => isset( $loc['id'] ) ? GMBSync_Plugin::sanitize_identifier( (string) $loc['id'] ) : '',
				'name'             => $biz_name,
				'business_name'    => $biz_name,
				'address'          => $address,
				'place_id'         => isset( $loc['place_id'] ) ? sanitize_text_field( (string) $loc['place_id'] ) : '',
				'rating'           => round( $avg, 2 ),
				'average_rating'   => round( $avg, 2 ),
				'review_count'     => max( 0, $count ),
				'total_reviews'    => max( 0, $count ),
				'write_review_url' => isset( $loc['write_review_url'] ) ? esc_url_raw( (string) $loc['write_review_url'] ) : '',
				'google_maps_url'  => '' !== $raw_maps_url ? esc_url_raw( $raw_maps_url ) : '',
			);

			$normalized_reviews = array();
			$sample_reviews     = array();

			foreach ( $raw_reviews as $rev ) {
				if ( ! is_array( $rev ) ) {
					continue;
				}
				$star = isset( $rev['star_rating'] ) ? (int) $rev['star_rating'] : ( isset( $rev['rating'] ) ? (int) $rev['rating'] : 0 );
				if ( $star < 1 || $star > 5 ) {
					continue;
				}

				$author = isset( $rev['reviewer_name'] ) && '' !== trim( (string) $rev['reviewer_name'] )
					? sanitize_text_field( (string) $rev['reviewer_name'] )
					: __( 'Verified Customer', 'gmbsync-reviews-widget-for-google' );

				$body  = isset( $rev['comment'] ) ? sanitize_textarea_field( (string) $rev['comment'] ) : '';
				$reply = isset( $rev['reply_text'] ) ? sanitize_textarea_field( (string) $rev['reply_text'] ) : '';
				$photo = isset( $rev['reviewer_photo_url'] ) ? esc_url_raw( (string) $rev['reviewer_photo_url'] ) : '';

				$raw_date = '';
				if ( isset( $rev['published_at_iso'] ) && '' !== (string) $rev['published_at_iso'] ) {
					$raw_date = sanitize_text_field( (string) $rev['published_at_iso'] );
				} elseif ( isset( $rev['published_at'] ) && '' !== (string) $rev['published_at'] ) {
					$raw_date = sanitize_text_field( (string) $rev['published_at'] );
				} elseif ( isset( $rev['review_created_at'] ) && '' !== (string) $rev['review_created_at'] ) {
					$raw_date = sanitize_text_field( (string) $rev['review_created_at'] );
				} elseif ( isset( $rev['created_at'] ) && '' !== (string) $rev['created_at'] ) {
					$raw_date = sanitize_text_field( (string) $rev['created_at'] );
				} elseif ( isset( $rev['date'] ) && '' !== (string) $rev['date'] ) {
					$raw_date = sanitize_text_field( (string) $rev['date'] );
				}

				$parsed_date      = self::parse_review_date( $raw_date );
				$published_at_iso = isset( $rev['published_at_iso'] ) && '' !== (string) $rev['published_at_iso']
					? sanitize_text_field( (string) $rev['published_at_iso'] )
					: ( $parsed_date['timestamp'] > 0 ? gmdate( 'c', $parsed_date['timestamp'] ) : '' );

				$normalized_reviews[] = array(
					'id'                 => isset( $rev['id'] ) ? sanitize_text_field( (string) $rev['id'] ) : '',
					'reviewer_name'      => $author,
					'reviewer_photo_url' => $photo,
					'star_rating'        => $star,
					'comment'            => $body,
					'review_created_at'  => isset( $rev['review_created_at'] ) ? sanitize_text_field( (string) $rev['review_created_at'] ) : $raw_date,
					'published_at'       => isset( $rev['published_at'] ) ? sanitize_text_field( (string) $rev['published_at'] ) : $raw_date,
					'published_at_iso'   => $published_at_iso,
					'date_iso'           => $parsed_date['iso'],
					'timestamp'          => $parsed_date['timestamp'],
					'reply_text'         => $reply,
					'is_pinned'          => ! empty( $rev['is_pinned'] ),
				);

				if ( count( $sample_reviews ) < 5 ) {
					$node = array(
						'@type'        => 'Review',
						'author'       => array(
							'@type' => 'Person',
							'name'  => $author,
						),
						'reviewRating' => array(
							'@type'       => 'Rating',
							'ratingValue' => (string) $star,
							'bestRating'  => '5',
							'worstRating' => '1',
						),
					);
					if ( ! empty( $body ) ) {
						$node['reviewBody'] = function_exists( 'mb_substr' ) ? mb_substr( $body, 0, 320 ) : substr( $body, 0, 320 );
					}
					if ( '' !== $parsed_date['iso'] ) {
						$node['datePublished'] = $parsed_date['iso'];
					}
					$sample_reviews[] = $node;
				}
			}

			$cached_at = gmdate( 'c' );

			$attribution = array(
				'show'    => $show_watermark,
				'text'    => __( 'Powered by GMBSync', 'gmbsync-reviews-widget-for-google' ),
				'url'     => 'https://gmbsync.com/',
				'is_free' => $is_watermarked,
			);

			$ai_summary = '';
			if ( isset( $data['ai_summary'] ) && is_string( $data['ai_summary'] ) ) {
				$ai_summary = sanitize_textarea_field( $data['ai_summary'] );
			} elseif ( isset( $raw_widget['ai_summary'] ) && is_string( $raw_widget['ai_summary'] ) ) {
				$ai_summary = sanitize_textarea_field( $raw_widget['ai_summary'] );
			}

			$record = array(
				'schema_version'      => 2,
				'widget_id'           => $clean,
				'business_name'       => $biz_name,
				'address'             => $address,
				'average_rating'      => round( $avg, 2 ),
				'total_reviews'       => max( 0, $count ),
				'enable_rich_snippet' => $rich_on,
				'reviews'             => $sample_reviews,
				'cached_at'           => $cached_at,
				'fresh_until'         => time() + ( 6 * HOUR_IN_SECONDS ),
				'fetched_max_reviews' => $req_max,
				'payload'             => array(
					'widget'      => $normalized_widget,
					'location'    => $normalized_location,
					'reviews'     => $normalized_reviews,
					'ai_summary'  => $ai_summary,
					'attribution' => $attribution,
					'cached_at'   => $cached_at,
				),
			);

			$this->runtime_cache[ $cache_key ] = $record;
			set_transient( $cache_key, $record, 7 * DAY_IN_SECONDS );
			delete_transient( $lock_key );
			return $record;
		}

		/**
		 * Returns structured reviews payload (`widget`, `location`, `reviews`, `attribution`)
		 * backed by the shared SWR WordPress transient cache.
		 *
		 * @param string $widget_id Public GMBSync Widget ID.
		 * @param array  $args      Optional args: min_stars, max_reviews, lang, force_refresh, allow_sync, return_wp_error.
		 * @return array|WP_Error
		 */
		public function get_widget_payload( $widget_id, $args = array() ) {
			$defaults = array(
				'min_stars'       => null,
				'max_reviews'     => null,
				'lang'            => '',
				'force_refresh'   => false,
				'allow_sync'      => true,
				'return_wp_error' => false,
			);
			$opts     = wp_parse_args( is_array( $args ) ? $args : array(), $defaults );

			$clean           = GMBSync_Plugin::sanitize_identifier( $widget_id );
			$clean_lang      = self::sanitize_lang( $opts['lang'] );
			$force_refresh   = (bool) $opts['force_refresh'];
			$allow_sync      = (bool) $opts['allow_sync'];
			$return_wp_error = (bool) $opts['return_wp_error'];

			$req_min_stars = null;
			if ( null !== $opts['min_stars'] && '' !== (string) $opts['min_stars'] ) {
				$parsed_min = absint( $opts['min_stars'] );
				if ( $parsed_min >= 1 && $parsed_min <= 5 ) {
					$req_min_stars = $parsed_min;
				}
			}

			$req_max_reviews = null;
			if ( null !== $opts['max_reviews'] && '' !== (string) $opts['max_reviews'] ) {
				$parsed_max = absint( $opts['max_reviews'] );
				if ( $parsed_max >= 1 ) {
					$req_max_reviews = min( 50, $parsed_max );
				}
			}

			$target_min_stars   = ( null !== $req_min_stars ) ? $req_min_stars : 0;
			$target_max_reviews = ( null !== $req_max_reviews && $req_max_reviews <= 12 ) ? 12 : 50;

			$record = $this->fetch_and_cache_record( $clean, $clean_lang, $target_min_stars, $force_refresh, $allow_sync, $target_max_reviews );
			if ( is_wp_error( $record ) ) {
				return $return_wp_error ? $record : array();
			}

			$payload = $record['payload'];
			$reviews = isset( $payload['reviews'] ) && is_array( $payload['reviews'] ) ? $payload['reviews'] : array();

			if ( null !== $req_min_stars ) {
				$reviews = array_values(
					array_filter(
						$reviews,
						function ( $item ) use ( $req_min_stars ) {
							return isset( $item['star_rating'] ) && (int) $item['star_rating'] >= $req_min_stars;
						}
					)
				);
			}

			if ( null !== $req_max_reviews ) {
				$reviews = array_slice( $reviews, 0, $req_max_reviews );
			}

			$payload['reviews'] = $reviews;
			return $payload;
		}

		/**
		 * Fetches (and caches via SWR) the public widget summary payload for JSON-LD and Settings.
		 *
		 * Shares the exact same transient cache with gmbsync_get_reviews().
		 *
		 * @param string $widget_id     Public GMBSync Widget ID.
		 * @param bool   $force_refresh Bypass transient cache when true.
		 * @param bool   $allow_sync    Allow blocking HTTP fetch on cold cache; false schedules WP-Cron.
		 * @return array|null
		 */
		public function get_widget_summary( $widget_id, $force_refresh = false, $allow_sync = true ) {
			$record = $this->fetch_and_cache_record( $widget_id, '', 0, (bool) $force_refresh, (bool) $allow_sync, 12 );
			if ( is_wp_error( $record ) || ! is_array( $record ) ) {
				return null;
			}

			return array(
				'widget_id'           => $record['widget_id'],
				'business_name'       => $record['business_name'],
				'address'             => $record['address'],
				'average_rating'      => $record['average_rating'],
				'total_reviews'       => $record['total_reviews'],
				'enable_rich_snippet' => $record['enable_rich_snippet'],
				'reviews'             => $record['reviews'],
				'cached_at'           => $record['cached_at'],
			);
		}

		/**
		 * Emits Wave-1 LocalBusiness + AggregateRating JSON-LD in wp_head on front/home
		 * or when sitewide badge / WooCommerce product strip is active.
		 */
		public function maybe_output_head_schema() {
			if ( is_admin() || $this->schema_printed ) {
				return;
			}

			$settings = GMBSync_Plugin::get_settings();
			if ( empty( $settings['enable_ssr_schema'] ) ) {
				return;
			}

			$widget_id = GMBSync_Plugin::sanitize_identifier( $settings['default_widget_id'] );
			if ( empty( $widget_id ) ) {
				return;
			}

			$should_emit_in_head = is_front_page() || is_home() || ! empty( $settings['enable_floating_badge'] );
			if ( ! $should_emit_in_head && ! empty( $settings['enable_woo_strip'] ) && function_exists( 'is_product' ) && is_product() ) {
				$should_emit_in_head = true;
			}

			if ( ! $should_emit_in_head ) {
				return;
			}

			$this->print_schema_for_widget( $widget_id );
		}

		/**
		 * Fallback in wp_footer for interior pages that rendered a shortcode/block.
		 */
		public function maybe_output_footer_schema() {
			if ( is_admin() || $this->schema_printed || empty( $this->active_widget_ids ) ) {
				return;
			}

			$settings = GMBSync_Plugin::get_settings();
			if ( empty( $settings['enable_ssr_schema'] ) ) {
				return;
			}

			$this->print_schema_for_widget( $this->active_widget_ids[0] );
		}

		/**
		 * Outputs deduplicated LocalBusiness + AggregateRating JSON-LD.
		 *
		 * @param string $widget_id Public GMBSync Widget ID.
		 */
		private function print_schema_for_widget( $widget_id ) {
			$summary = $this->get_widget_summary( $widget_id, false, false );
			if ( ! is_array( $summary ) || empty( $summary['enable_rich_snippet'] ) ) {
				return;
			}
			if ( (float) $summary['average_rating'] <= 0 || (int) $summary['total_reviews'] <= 0 ) {
				return;
			}

			$schema = array(
				'@context'        => 'https://schema.org',
				'@type'           => 'LocalBusiness',
				'name'            => $summary['business_name'],
				'url'             => home_url( '/' ),
				'aggregateRating' => array(
					'@type'       => 'AggregateRating',
					'ratingValue' => number_format( (float) $summary['average_rating'], 1, '.', '' ),
					'reviewCount' => (string) (int) $summary['total_reviews'],
					'bestRating'  => '5',
					'worstRating' => '1',
				),
			);

			if ( ! empty( $summary['address'] ) ) {
				$schema['address'] = $summary['address'];
			}
			if ( ! empty( $summary['reviews'] ) ) {
				$schema['review'] = $summary['reviews'];
			}

			$json = wp_json_encode( $schema, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP );
			if ( empty( $json ) ) {
				return;
			}

			$this->schema_printed = true;

			if ( function_exists( 'wp_print_inline_script_tag' ) ) {
				wp_print_inline_script_tag(
					$json,
					array(
						'id'    => 'gmbsync-ssr-schema',
						'class' => 'gmbsync-ssr-schema',
						'type'  => 'application/ld+json',
					)
				);
			}
		}
	}
}
