<?php
/**
 * Server-Rendered (Wave-1) Schema.org LocalBusiness & AggregateRating JSON-LD.
 *
 * Fetches the public GMBSync widget summary via wp_remote_get() and caches it in a
 * WordPress transient for 6 hours so search engines and AI crawlers see verified
 * star ratings directly in initial HTML without executing client JavaScript.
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
		 * Returns the transient cache key for a widget ID.
		 *
		 * @param string $widget_id Public GMBSync Widget ID.
		 * @return string
		 */
		public static function get_transient_key( $widget_id ) {
			return 'gmbsync_seo_' . md5( GMBSync_Plugin::sanitize_identifier( $widget_id ) );
		}

		/**
		 * Clears cached SEO summary for a specific widget ID.
		 *
		 * @param string $widget_id Public GMBSync Widget ID.
		 */
		public static function clear_cache( $widget_id ) {
			$clean = GMBSync_Plugin::sanitize_identifier( $widget_id );
			if ( ! empty( $clean ) ) {
				delete_transient( self::get_transient_key( $clean ) );
			}
		}

		/**
		 * Fetches (and caches for 6 hours) the public widget summary payload.
		 *
		 * @param string $widget_id     Public GMBSync Widget ID.
		 * @param bool   $force_refresh Bypass transient cache when true.
		 * @return array|null
		 */
		public function get_widget_summary( $widget_id, $force_refresh = false ) {
			$clean = GMBSync_Plugin::sanitize_identifier( $widget_id );
			if ( empty( $clean ) ) {
				return null;
			}

			$cache_key = self::get_transient_key( $clean );
			if ( ! $force_refresh ) {
				$cached = get_transient( $cache_key );
				if ( is_array( $cached ) ) {
					return isset( $cached['empty'] ) ? null : $cached;
				}
			}

			$url      = GMBSYNC_API_BASE . rawurlencode( $clean ) . '?max_reviews=5';
			$response = wp_remote_get(
				$url,
				array(
					'timeout' => 5,
					'headers' => array(
						'Accept' => 'application/json',
					),
				)
			);

			if ( is_wp_error( $response ) || 200 !== (int) wp_remote_retrieve_response_code( $response ) ) {
				set_transient( $cache_key, array( 'empty' => true ), 15 * MINUTE_IN_SECONDS );
				return null;
			}

			$data = json_decode( wp_remote_retrieve_body( $response ), true );
			if ( ! is_array( $data ) || empty( $data['location'] ) ) {
				set_transient( $cache_key, array( 'empty' => true ), 15 * MINUTE_IN_SECONDS );
				return null;
			}

			$loc      = $data['location'];
			$widget   = isset( $data['widget'] ) && is_array( $data['widget'] ) ? $data['widget'] : array();
			$reviews  = isset( $data['reviews'] ) && is_array( $data['reviews'] ) ? $data['reviews'] : array();
			$avg      = isset( $loc['average_rating'] ) ? (float) $loc['average_rating'] : ( isset( $loc['rating'] ) ? (float) $loc['rating'] : 0.0 );
			$count    = isset( $loc['total_reviews'] ) ? (int) $loc['total_reviews'] : ( isset( $loc['review_count'] ) ? (int) $loc['review_count'] : count( $reviews ) );
			$biz_name = isset( $loc['business_name'] ) ? sanitize_text_field( (string) $loc['business_name'] ) : ( isset( $loc['name'] ) ? sanitize_text_field( (string) $loc['name'] ) : get_bloginfo( 'name' ) );
			$address  = isset( $loc['address'] ) ? sanitize_text_field( (string) $loc['address'] ) : '';
			$rich_on  = ! isset( $widget['enable_rich_snippet'] ) || false !== $widget['enable_rich_snippet'];

			$sample_reviews = array();
			foreach ( array_slice( $reviews, 0, 5 ) as $rev ) {
				if ( ! is_array( $rev ) ) {
					continue;
				}
				$star = isset( $rev['star_rating'] ) ? (int) $rev['star_rating'] : ( isset( $rev['rating'] ) ? (int) $rev['rating'] : 0 );
				if ( $star < 1 || $star > 5 ) {
					continue;
				}
				$author   = isset( $rev['reviewer_name'] ) ? sanitize_text_field( (string) $rev['reviewer_name'] ) : __( 'Verified Customer', 'gmbsync-reviews-widget-for-google' );
				$body     = isset( $rev['comment'] ) ? sanitize_textarea_field( (string) $rev['comment'] ) : '';
				$raw_date = '';
				if ( isset( $rev['published_at'] ) && '' !== (string) $rev['published_at'] ) {
					$raw_date = sanitize_text_field( (string) $rev['published_at'] );
				} elseif ( isset( $rev['review_created_at'] ) && '' !== (string) $rev['review_created_at'] ) {
					$raw_date = sanitize_text_field( (string) $rev['review_created_at'] );
				}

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
				if ( '' !== $raw_date ) {
					if ( preg_match( '/^\d{4}-\d{2}-\d{2}/', $raw_date ) ) {
						$node['datePublished'] = substr( $raw_date, 0, 10 );
					} elseif ( preg_match( '/^\d{9,13}(?:\.\d+)?$/', $raw_date ) ) {
						$ts = (float) $raw_date;
						if ( $ts > 9999999999 ) {
							$ts = floor( $ts / 1000 );
						}
						$ts_int = (int) $ts;
						if ( $ts_int > 0 ) {
							$node['datePublished'] = gmdate( 'Y-m-d', $ts_int );
						}
					}
				}
				$sample_reviews[] = $node;
			}

			$summary = array(
				'widget_id'           => $clean,
				'business_name'       => $biz_name,
				'address'             => $address,
				'average_rating'      => round( $avg, 2 ),
				'total_reviews'       => max( 0, $count ),
				'enable_rich_snippet' => $rich_on,
				'reviews'             => $sample_reviews,
				'cached_at'           => gmdate( 'c' ),
			);

			set_transient( $cache_key, $summary, 6 * HOUR_IN_SECONDS );
			return $summary;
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
			$summary = $this->get_widget_summary( $widget_id );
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
