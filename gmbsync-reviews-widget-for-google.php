<?php
/**
 * Plugin Name: GMBSync - Reviews Widget, Rich Snippets & AI Replies for Google
 * Plugin URI: https://gmbsync.com/wordpress-google-reviews
 * Description: Unlimited Google Business Profile reviews (<25KB, no API key) with SSR Rich Snippets, WooCommerce strips, Gutenberg, Elementor & AI replies.
 * Version: 2.10.0
 * Author: CodeWays
 * Author URI: https://gmbsync.com
 * License: GPLv2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: gmbsync-reviews-widget-for-google
 * Requires at least: 6.0
 * Requires PHP: 7.4
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! defined( 'GMBSYNC_VERSION' ) ) {
	define( 'GMBSYNC_VERSION', '2.10.0' );
}
if ( ! defined( 'GMBSYNC_PLUGIN_DIR' ) ) {
	define( 'GMBSYNC_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
}
if ( ! defined( 'GMBSYNC_PLUGIN_URL' ) ) {
	define( 'GMBSYNC_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
}
if ( ! defined( 'GMBSYNC_PLUGIN_BASENAME' ) ) {
	define( 'GMBSYNC_PLUGIN_BASENAME', plugin_basename( __FILE__ ) );
}
if ( ! defined( 'GMBSYNC_API_BASE' ) ) {
	define( 'GMBSYNC_API_BASE', 'https://api.gmbsync.com/api/v1/widget/' );
}

if ( ! class_exists( 'GMBSync_Plugin' ) ) {

	/**
	 * Main GMBSync WordPress Plugin bootstrapper.
	 */
	final class GMBSync_Plugin {

		/**
		 * Singleton instance.
		 *
		 * @var GMBSync_Plugin|null
		 */
		private static $instance = null;

		/**
		 * Returns singleton instance.
		 *
		 * @return GMBSync_Plugin
		 */
		public static function get_instance() {
			if ( null === self::$instance ) {
				self::$instance = new self();
			}
			return self::$instance;
		}

		/**
		 * Returns static default plugin settings without querying wp_options.
		 *
		 * @return array
		 */
		public static function get_default_settings() {
			return array(
				'default_widget_id'         => '',
				'default_location_id'       => '',
				'default_render'            => 'js',
				'default_layout'            => '',
				'default_theme'             => '',
				'default_card_style'        => '',
				'default_language'          => '',
				'default_min_stars'         => '',
				'default_grid_initial'      => '',
				'default_show_write_review' => '',
				'default_accent_color'      => '',
				'default_hide_textless'     => '',
				'default_sort_by'           => '',
				'default_include_keywords'  => '',
				'default_exclude_keywords'  => '',
				'default_badge_click'       => '',
				'default_hide_mobile'       => '',
				'enable_floating_badge'     => 0,
				'floating_position'         => '',
				'enable_ssr_schema'         => 1,
				'show_credit_link'          => 0,
				'enable_woo_strip'          => 0,
				'woo_hook'                  => 'woocommerce_after_add_to_cart_form',
				'woo_layout'                => 'strip',
			);
		}

		/**
		 * Returns supported widget UI locales (auto + 19 translations).
		 *
		 * @return array
		 */
		public static function get_supported_languages() {
			return array(
				'auto' => __( 'Auto-Detect (Browser / Site)', 'gmbsync-reviews-widget-for-google' ),
				'en'   => 'English (en)',
				'de'   => 'Deutsch (de)',
				'fr'   => 'Français (fr)',
				'es'   => 'Español (es)',
				'pt'   => 'Português (pt)',
				'it'   => 'Italiano (it)',
				'nl'   => 'Nederlands (nl)',
				'pl'   => 'Polski (pl)',
				'lt'   => 'Lietuvių (lt)',
				'lv'   => 'Latviešu (lv)',
				'et'   => 'Eesti (et)',
				'sv'   => 'Svenska (sv)',
				'nb'   => 'Norsk Bokmål (nb)',
				'da'   => 'Dansk (da)',
				'fi'   => 'Suomi (fi)',
				'cs'   => 'Čeština (cs)',
				'ro'   => 'Română (ro)',
				'uk'   => 'Українська (uk)',
				'af'   => 'Afrikaans (af)',
			);
		}

		/**
		 * Returns merged default plugin settings.
		 *
		 * @return array
		 */
		public static function get_settings() {
			$defaults = self::get_default_settings();
			$saved    = get_option( 'gmbsync_settings', array() );
			if ( ! is_array( $saved ) ) {
				$saved = array();
			}
			return wp_parse_args( $saved, $defaults );
		}

		/**
		 * Returns allowed HTML tags and attributes for wp_kses() widget container output.
		 *
		 * @return array
		 */
		public static function get_allowed_widget_html() {
			return array(
				'div'    => array(
					'class'            => true,
					'style'            => true,
					'data-widget-id'   => true,
					'data-layout'      => true,
					'data-theme'       => true,
					'data-min-stars'              => true,
					'data-max-reviews'            => true,
					'data-initial-reviews'        => true,
					'data-mobile-initial-reviews' => true,
					'data-accent'                 => true,
					'data-position'    => true,
					'data-autoplay'    => true,
					'data-controls'    => true,
					'data-radius'      => true,
					'data-header'           => true,
					'data-lang'             => true,
					'data-show-credit'      => true,
					'data-card-style'       => true,
					'data-date-format'      => true,
					'data-show-google-icon' => true,
					'data-show-write-review' => true,
					'data-hide-textless'    => true,
					'data-sort'             => true,
					'data-include-keywords' => true,
					'data-exclude-keywords' => true,
					'data-css-src'          => true,
					'data-badge-click'      => true,
					'data-hide-mobile'      => true,
					'data-font'             => true,
					'data-title-size'       => true,
					'data-body-size'        => true,
					'data-card-bg'          => true,
					'data-text-color'       => true,
					'data-star-color'       => true,
				),
				'strong' => array(),
			);
		}

		/**
		 * Validates and sanitizes a GMBSync Widget or Location ID.
		 *
		 * @param string $raw Raw identifier string.
		 * @return string
		 */
		public static function sanitize_identifier( $raw ) {
			$clean = sanitize_text_field( trim( (string) $raw ) );
			return preg_replace( '/[^A-Za-z0-9_\-]/', '', $clean );
		}

		/**
		 * Sanitizes a hex color string.
		 *
		 * @param string $raw Raw hex color.
		 * @return string
		 */
		public static function sanitize_hex( $raw ) {
			$clean = sanitize_hex_color( trim( (string) $raw ) );
			return $clean ? $clean : '';
		}

		/**
		 * Builds a widget container markup block and enqueues the local widget script.
		 *
		 * @param array $args Widget display arguments.
		 * @return string
		 */
		public static function render_widget_container( $args = array() ) {
			$settings  = self::get_settings();
			$widget_id = self::sanitize_identifier( isset( $args['id'] ) && '' !== $args['id'] ? $args['id'] : $settings['default_widget_id'] );

			if ( empty( $widget_id ) ) {
				if ( current_user_can( 'manage_options' ) ) {
					return '<div class="gmbsync-admin-notice" style="padding:12px 16px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13px;">' .
						'<strong>' . esc_html__( 'GMBSync:', 'gmbsync-reviews-widget-for-google' ) . '</strong> ' .
						esc_html__( 'Enter your Widget ID in Settings -> GMBSync Reviews or pass id="wdg_..." in the shortcode.', 'gmbsync-reviews-widget-for-google' ) .
						'</div>';
				}
				return '';
			}

			$allowed_layouts = array( 'carousel', 'grid', 'masonry', 'list', 'ticker', 'strip', 'badge' );
			$raw_layout      = isset( $args['layout'] ) ? strtolower( sanitize_text_field( (string) $args['layout'] ) ) : '';
			$layout          = in_array( $raw_layout, $allowed_layouts, true ) ? $raw_layout : '';

			$allowed_themes = array( 'light', 'dark', 'auto' );
			$raw_theme      = isset( $args['theme'] ) ? strtolower( sanitize_text_field( (string) $args['theme'] ) ) : '';
			$theme          = in_array( $raw_theme, $allowed_themes, true ) ? $raw_theme : '';

			$min_stars = 0;
			if ( isset( $args['min_stars'] ) && '' !== trim( (string) $args['min_stars'] ) ) {
				$parsed_min = absint( $args['min_stars'] );
				if ( $parsed_min >= 1 && $parsed_min <= 5 ) {
					$min_stars = $parsed_min;
				}
			}

			$max_reviews = isset( $args['max_reviews'] ) && '' !== (string) $args['max_reviews'] ? absint( $args['max_reviews'] ) : 0;
			if ( $max_reviews > 50 ) {
				$max_reviews = 50;
			}

			$accent = ( isset( $args['accent'] ) && '' !== trim( (string) $args['accent'] ) )
				? self::sanitize_hex( $args['accent'] )
				: '';

			$position = isset( $args['position'] ) ? strtolower( sanitize_text_field( (string) $args['position'] ) ) : '';
			if ( ! in_array( $position, array( 'bottom-left', 'bottom-right', 'inline' ), true ) ) {
				$position = '';
			}

			$badge_click = isset( $args['badge_click'] ) ? strtolower( sanitize_text_field( (string) $args['badge_click'] ) ) : '';
			if ( ! in_array( $badge_click, array( 'drawer', 'google' ), true ) ) {
				$badge_click = '';
			}

			$show_credit = ! empty( $settings['show_credit_link'] );
			if ( isset( $args['show_credit'] ) && '' !== (string) $args['show_credit'] ) {
				$show_credit = filter_var( $args['show_credit'], FILTER_VALIDATE_BOOLEAN );
			}

			$extra_class = isset( $args['class'] ) ? sanitize_html_class( (string) $args['class'] ) : '';
			$css_url     = GMBSYNC_PLUGIN_URL . 'assets/css/widget' . self::get_asset_suffix() . '.css?ver=' . rawurlencode( GMBSYNC_VERSION );

			wp_enqueue_script( 'gmbsync-widget' );

			if ( class_exists( 'GMBSync_SEO' ) ) {
				GMBSync_SEO::get_instance()->register_active_widget( $widget_id );
			}

			$attrs = array(
				'data-widget-id="' . esc_attr( $widget_id ) . '"',
				'data-css-src="' . esc_url( $css_url ) . '"',
				'data-show-credit="' . ( $show_credit ? '1' : '0' ) . '"',
			);
			if ( '' !== $layout ) {
				$attrs[] = 'data-layout="' . esc_attr( $layout ) . '"';
			}
			if ( '' !== $theme ) {
				$attrs[] = 'data-theme="' . esc_attr( $theme ) . '"';
			}
			if ( $min_stars >= 1 && $min_stars <= 5 ) {
				$attrs[] = 'data-min-stars="' . esc_attr( (string) $min_stars ) . '"';
			}

			if ( $max_reviews > 0 ) {
				$attrs[] = 'data-max-reviews="' . esc_attr( (string) $max_reviews ) . '"';
			}
			$raw_initial = '';
			if ( isset( $args['initial_reviews'] ) && '' !== trim( (string) $args['initial_reviews'] ) ) {
				$raw_initial = (string) $args['initial_reviews'];
			} elseif ( isset( $args['grid_initial_count'] ) && '' !== trim( (string) $args['grid_initial_count'] ) ) {
				$raw_initial = (string) $args['grid_initial_count'];
			}
			if ( '' !== trim( $raw_initial ) ) {
				$raw_init = strtolower( trim( $raw_initial ) );
				$init_val = ( 'all' === $raw_init ) ? 0 : min( 50, absint( $raw_init ) );
				$attrs[]  = 'data-initial-reviews="' . esc_attr( (string) $init_val ) . '"';
			}
			if ( isset( $args['mobile_initial_reviews'] ) && '' !== trim( (string) $args['mobile_initial_reviews'] ) ) {
				$raw_mob = strtolower( trim( (string) $args['mobile_initial_reviews'] ) );
				$mob_val = ( 'all' === $raw_mob ) ? 0 : min( 50, absint( $raw_mob ) );
				$attrs[] = 'data-mobile-initial-reviews="' . esc_attr( (string) $mob_val ) . '"';
			}
			if ( ! empty( $accent ) ) {
				$attrs[] = 'data-accent="' . esc_attr( $accent ) . '"';
			}
			if ( ! empty( $position ) ) {
				$attrs[] = 'data-position="' . esc_attr( $position ) . '"';
			}
			if ( ! empty( $badge_click ) ) {
				$attrs[] = 'data-badge-click="' . esc_attr( $badge_click ) . '"';
			}
			if ( isset( $args['hide_mobile'] ) && '' !== trim( (string) $args['hide_mobile'] ) ) {
				$attrs[] = 'data-hide-mobile="' . ( filter_var( $args['hide_mobile'], FILTER_VALIDATE_BOOLEAN ) ? '1' : '0' ) . '"';
			}
			if ( isset( $args['autoplay'] ) && '' !== (string) $args['autoplay'] ) {
				$attrs[] = 'data-autoplay="' . esc_attr( filter_var( $args['autoplay'], FILTER_VALIDATE_BOOLEAN ) ? 'true' : 'false' ) . '"';
			}
			if ( isset( $args['controls'] ) && '' !== (string) $args['controls'] ) {
				$attrs[] = 'data-controls="' . esc_attr( filter_var( $args['controls'], FILTER_VALIDATE_BOOLEAN ) ? 'true' : 'false' ) . '"';
			}
			if ( isset( $args['radius'] ) && '' !== (string) $args['radius'] ) {
				$radius = strtolower( sanitize_text_field( (string) $args['radius'] ) );
				if ( in_array( $radius, array( 'rounded', 'soft', 'sharp' ), true ) ) {
					$attrs[] = 'data-radius="' . esc_attr( $radius ) . '"';
				}
			}
			if ( isset( $args['header'] ) && '' !== (string) $args['header'] ) {
				$header = strtolower( sanitize_text_field( (string) $args['header'] ) );
				if ( in_array( $header, array( 'full', 'compact', 'hidden' ), true ) ) {
					$attrs[] = 'data-header="' . esc_attr( $header ) . '"';
				}
			}
			$raw_lang = '';
			if ( isset( $args['lang'] ) && '' !== (string) $args['lang'] ) {
				$raw_lang = (string) $args['lang'];
			} elseif ( isset( $args['language'] ) && '' !== (string) $args['language'] ) {
				$raw_lang = (string) $args['language'];
			}
			if ( '' !== $raw_lang && 'auto' !== strtolower( trim( $raw_lang ) ) ) {
				$lang = sanitize_text_field( $raw_lang );
				if ( preg_match( '/^[a-zA-Z]{2,3}(-[a-zA-Z]{2,4})?$/', $lang ) ) {
					$attrs[] = 'data-lang="' . esc_attr( $lang ) . '"';
				}
			}
			$raw_card_style = '';
			if ( isset( $args['card_style'] ) && '' !== (string) $args['card_style'] ) {
				$raw_card_style = (string) $args['card_style'];
			} elseif ( isset( $args['style'] ) && '' !== (string) $args['style'] ) {
				$raw_card_style = (string) $args['style'];
			}
			if ( '' !== $raw_card_style ) {
				$card_style = strtolower( sanitize_text_field( $raw_card_style ) );
				if ( in_array( $card_style, array( 'default', 'editorial' ), true ) ) {
					$attrs[] = 'data-card-style="' . esc_attr( $card_style ) . '"';
				}
			}
			if ( isset( $args['date_format'] ) && '' !== (string) $args['date_format'] ) {
				$date_format = strtolower( sanitize_text_field( (string) $args['date_format'] ) );
				if ( in_array( $date_format, array( 'relative', 'exact' ), true ) ) {
					$attrs[] = 'data-date-format="' . esc_attr( $date_format ) . '"';
				}
			}
			if ( isset( $args['show_google_icon'] ) && '' !== (string) $args['show_google_icon'] ) {
				$attrs[] = 'data-show-google-icon="' . esc_attr( filter_var( $args['show_google_icon'], FILTER_VALIDATE_BOOLEAN ) ? 'true' : 'false' ) . '"';
			}
			if ( isset( $args['show_write_review'] ) && '' !== trim( (string) $args['show_write_review'] ) ) {
				$attrs[] = 'data-show-write-review="' . esc_attr( filter_var( $args['show_write_review'], FILTER_VALIDATE_BOOLEAN ) ? 'true' : 'false' ) . '"';
			}
			if ( isset( $args['hide_textless'] ) && '' !== trim( (string) $args['hide_textless'] ) ) {
				$attrs[] = 'data-hide-textless="' . esc_attr( filter_var( $args['hide_textless'], FILTER_VALIDATE_BOOLEAN ) ? 'true' : 'false' ) . '"';
			}
			$raw_sort = '';
			if ( isset( $args['sort'] ) && '' !== (string) $args['sort'] ) {
				$raw_sort = (string) $args['sort'];
			} elseif ( isset( $args['sort_by'] ) && '' !== (string) $args['sort_by'] ) {
				$raw_sort = (string) $args['sort_by'];
			}
			if ( '' !== $raw_sort ) {
				$sort = strtolower( sanitize_text_field( $raw_sort ) );
				if ( in_array( $sort, array( 'newest', 'highest', 'pinned_newest' ), true ) ) {
					$attrs[] = 'data-sort="' . esc_attr( $sort ) . '"';
				}
			}
			if ( isset( $args['include_keywords'] ) && '' !== trim( (string) $args['include_keywords'] ) ) {
				$attrs[] = 'data-include-keywords="' . esc_attr( sanitize_text_field( (string) $args['include_keywords'] ) ) . '"';
			}
			if ( isset( $args['exclude_keywords'] ) && '' !== trim( (string) $args['exclude_keywords'] ) ) {
				$attrs[] = 'data-exclude-keywords="' . esc_attr( sanitize_text_field( (string) $args['exclude_keywords'] ) ) . '"';
			}
			if ( isset( $args['font'] ) && '' !== trim( (string) $args['font'] ) ) {
				$font = strtolower( sanitize_text_field( (string) $args['font'] ) );
				if ( in_array( $font, array( 'inherit', 'system', 'serif', 'mono' ), true ) ) {
					$attrs[] = 'data-font="' . esc_attr( $font ) . '"';
				}
			}
			if ( isset( $args['title_size'] ) && '' !== trim( (string) $args['title_size'] ) ) {
				$title_size = strtolower( sanitize_text_field( (string) $args['title_size'] ) );
				if ( in_array( $title_size, array( 'sm', 'md', 'lg' ), true ) ) {
					$attrs[] = 'data-title-size="' . esc_attr( $title_size ) . '"';
				}
			}
			if ( isset( $args['body_size'] ) && '' !== trim( (string) $args['body_size'] ) ) {
				$body_size = strtolower( sanitize_text_field( (string) $args['body_size'] ) );
				if ( in_array( $body_size, array( 'sm', 'md', 'lg' ), true ) ) {
					$attrs[] = 'data-body-size="' . esc_attr( $body_size ) . '"';
				}
			}
			if ( isset( $args['card_bg'] ) && '' !== trim( (string) $args['card_bg'] ) ) {
				$card_bg = self::sanitize_hex( $args['card_bg'] );
				if ( '' !== $card_bg ) {
					$attrs[] = 'data-card-bg="' . esc_attr( $card_bg ) . '"';
				}
			}
			if ( isset( $args['text_color'] ) && '' !== trim( (string) $args['text_color'] ) ) {
				$text_color = self::sanitize_hex( $args['text_color'] );
				if ( '' !== $text_color ) {
					$attrs[] = 'data-text-color="' . esc_attr( $text_color ) . '"';
				}
			}
			if ( isset( $args['star_color'] ) && '' !== trim( (string) $args['star_color'] ) ) {
				$star_color = self::sanitize_hex( $args['star_color'] );
				if ( '' !== $star_color ) {
					$attrs[] = 'data-star-color="' . esc_attr( $star_color ) . '"';
				}
			}

			$min_height = ( 'strip' === $layout ) ? '54px' : ( ( 'badge' === $layout ) ? 'auto' : '240px' );
			$classes    = 'gmbsync-widget gmbsync-widget-container' . ( $extra_class ? ' ' . $extra_class : '' );

			return sprintf(
				'<div class="%s" style="min-height:%s;" %s></div>',
				esc_attr( $classes ),
				esc_attr( $min_height ),
				implode( ' ', $attrs )
			);
		}

		/**
		 * Constructor.
		 */
		private function __construct() {
			$this->load_dependencies();
			$this->init_hooks();
		}

		/**
		 * Loads plugin classes.
		 */
		private function load_dependencies() {
			$files = array(
				'includes/class-gmbsync-seo.php',
				'includes/class-gmbsync-shortcodes.php',
				'includes/class-gmbsync-woocommerce.php',
				'includes/class-gmbsync-gutenberg.php',
				'includes/class-gmbsync-elementor.php',
				'includes/class-gmbsync-admin.php',
			);
			foreach ( $files as $file ) {
				$path = GMBSYNC_PLUGIN_DIR . $file;
				if ( file_exists( $path ) ) {
					require_once $path;
				}
			}
		}

		/**
		 * Registers core WordPress hooks.
		 */
		private function init_hooks() {
			add_action( 'wp_enqueue_scripts', array( $this, 'register_frontend_assets' ) );
			add_action( 'wp_head', array( $this, 'preload_widget_css' ), 5 );
			add_filter( 'script_loader_tag', array( $this, 'add_defer_attribute' ), 10, 3 );
			add_action( 'wp_footer', array( $this, 'render_sitewide_floating_badge' ) );
			add_filter( 'plugin_action_links_' . GMBSYNC_PLUGIN_BASENAME, array( $this, 'add_plugin_action_links' ) );

			if ( class_exists( 'GMBSync_SEO' ) ) {
				GMBSync_SEO::get_instance();
			}
			if ( class_exists( 'GMBSync_Shortcodes' ) ) {
				GMBSync_Shortcodes::get_instance();
			}
			if ( class_exists( 'GMBSync_WooCommerce' ) ) {
				GMBSync_WooCommerce::get_instance();
			}
			if ( class_exists( 'GMBSync_Gutenberg' ) ) {
				GMBSync_Gutenberg::get_instance();
			}
			if ( class_exists( 'GMBSync_Elementor' ) ) {
				GMBSync_Elementor::get_instance();
			}
			if ( is_admin() && class_exists( 'GMBSync_Admin' ) ) {
				GMBSync_Admin::get_instance();
			}
		}

		/**
		 * Returns '.min' in production and '' when SCRIPT_DEBUG is enabled.
		 *
		 * @return string
		 */
		public static function get_asset_suffix() {
			return ( defined( 'SCRIPT_DEBUG' ) && SCRIPT_DEBUG ) ? '' : '.min';
		}

		/**
		 * Registers the locally bundled zero-dependency widget script and stylesheet URL.
		 */
		public function register_frontend_assets() {
			$suffix = self::get_asset_suffix();
			$args   = array(
				'in_footer' => true,
				'strategy'  => 'defer',
			);

			wp_register_script(
				'gmbsync-widget',
				GMBSYNC_PLUGIN_URL . 'assets/js/widget' . $suffix . '.js',
				array(),
				GMBSYNC_VERSION,
				$args
			);
			wp_add_inline_script(
				'gmbsync-widget',
				'window.GMBSyncWidgetCss=' . wp_json_encode( GMBSYNC_PLUGIN_URL . 'assets/css/widget' . $suffix . '.css?ver=' . rawurlencode( GMBSYNC_VERSION ) ) . ';',
				'before'
			);

			wp_register_style(
				'gmbsync-ssr-reviews',
				GMBSYNC_PLUGIN_URL . 'assets/css/ssr-reviews' . $suffix . '.css',
				array(),
				GMBSYNC_VERSION
			);

			wp_register_script(
				'gmbsync-ssr-reviews',
				GMBSYNC_PLUGIN_URL . 'assets/js/ssr-reviews' . $suffix . '.js',
				array(),
				GMBSYNC_VERSION,
				$args
			);

			$settings = self::get_settings();
			if ( ! empty( $settings['enable_floating_badge'] ) && ! empty( $settings['default_widget_id'] ) ) {
				wp_enqueue_script( 'gmbsync-widget' );
			}
		}

		/**
		 * Emits <link rel="preload" as="style"> for widget CSS when the widget script
		 * is enqueued or expected on the current request (Perf 9fbe4de1).
		 */
		public function preload_widget_css() {
			if ( is_admin() ) {
				return;
			}
			$should_preload = wp_script_is( 'gmbsync-widget', 'enqueued' ) || wp_script_is( 'gmbsync-widget', 'to_do' );
			if ( ! $should_preload ) {
				$settings = self::get_settings();
				if ( ! empty( $settings['enable_floating_badge'] ) && ! empty( $settings['default_widget_id'] ) ) {
					$should_preload = true;
				} elseif ( ! empty( $settings['enable_woo_strip'] ) && ! empty( $settings['default_widget_id'] ) && function_exists( 'is_product' ) && is_product() ) {
					$should_preload = true;
				} else {
					$post = get_post();
					if ( $post instanceof WP_Post && ( false !== strpos( $post->post_content, '[gmbsync' ) || ( function_exists( 'has_block' ) && has_block( 'gmbsync/reviews-widget', $post ) ) ) ) {
						$should_preload = true;
					}
				}
			}
			if ( ! $should_preload ) {
				return;
			}
			$css_url = GMBSYNC_PLUGIN_URL . 'assets/css/widget' . self::get_asset_suffix() . '.css?ver=' . rawurlencode( GMBSYNC_VERSION );
			echo '<link rel="preload" as="style" href="' . esc_url( $css_url ) . '">' . "\n";
		}

		/**
		 * Ensures defer attribute on WordPress 6.0-6.2 before script strategies.
		 *
		 * @param string $tag    Script HTML tag.
		 * @param string $handle Registered script handle.
		 * @param string $src    Script URL.
		 * @return string
		 */
		public function add_defer_attribute( $tag, $handle, $src ) {
			if ( ! in_array( $handle, array( 'gmbsync-widget', 'gmbsync-ssr-reviews' ), true ) ) {
				return $tag;
			}
			if ( false === strpos( $tag, 'defer' ) ) {
				$tag = str_replace( ' src=', ' defer src=', $tag );
			}
			return $tag;
		}

		/**
		 * Outputs the optional sitewide floating corner trust badge in wp_footer.
		 */
		public function render_sitewide_floating_badge() {
			if ( is_admin() ) {
				return;
			}
			$settings  = self::get_settings();
			$widget_id = self::sanitize_identifier( $settings['default_widget_id'] );
			if ( empty( $settings['enable_floating_badge'] ) || empty( $widget_id ) ) {
				return;
			}

			$position = ( 'bottom-right' === $settings['floating_position'] ) ? 'bottom-right' : 'bottom-left';
			echo wp_kses(
				self::render_widget_container(
					array(
						'id'       => $widget_id,
						'layout'   => 'badge',
						'theme'    => $settings['default_theme'],
						'position' => $position,
						'class'    => 'gmbsync-sitewide-floating',
					)
				),
				self::get_allowed_widget_html()
			);
		}

		/**
		 * Adds Settings shortcut on the Plugins screen.
		 *
		 * @param array $links Existing action links.
		 * @return array
		 */
		public function add_plugin_action_links( $links ) {
			$settings_url  = admin_url( 'options-general.php?page=gmbsync-reviews-widget-for-google' );
			$settings_link = '<a href="' . esc_url( $settings_url ) . '">' . esc_html__( 'Settings', 'gmbsync-reviews-widget-for-google' ) . '</a>';
			array_unshift( $links, $settings_link );
			return $links;
		}
	}

	add_action(
		'plugins_loaded',
		function () {
			GMBSync_Plugin::get_instance();
		}
	);
}

if ( ! function_exists( 'gmbsync_get_reviews' ) ) {
	/**
	 * Public headless PHP helper to retrieve cached Google Business Profile reviews
	 * for custom WordPress themes, templates, and server-side rendering.
	 *
	 * Shares the exact same 6-hour WordPress transient cache (`gmbsync_seo_*`) used by
	 * Wave-1 JSON-LD rich snippets (`GMBSync_SEO`), guaranteeing zero duplicate HTTP calls
	 * to `api.gmbsync.com`.
	 *
	 * @param string $widget_id Optional GMBSync Widget ID (`wdg_...`). Defaults to the plugin's saved default Widget ID.
	 * @param array  $args      {
	 *     Optional filter and cache arguments.
	 *
	 *     @type int    $min_stars       Minimum star rating filter (1-5). Defaults to the widget's configured threshold.
	 *     @type int    $max_reviews     Maximum number of reviews to return (1-50).
	 *     @type string $lang            BCP-47 language code (e.g. 'en', 'fr', 'de'). Passes `?lang=` and keys cache per widget + language.
	 *     @type bool   $force_refresh   Bypass and refresh the 6-hour transient cache. Default false.
	 *     @type bool   $return_wp_error Return a `WP_Error` instance instead of an empty array on failure. Default false.
	 * }
	 * @return array|WP_Error Structured array with `widget`, `location`, `reviews`, and `attribution` keys,
	 *                        or an empty array (or `WP_Error` when `$args['return_wp_error']` is true) on failure.
	 */
	function gmbsync_get_reviews( $widget_id = '', $args = array() ) {
		$args            = is_array( $args ) ? $args : array();
		$return_wp_error = ! empty( $args['return_wp_error'] );

		if ( ! class_exists( 'GMBSync_SEO' ) ) {
			GMBSync_Plugin::get_instance();
		}

		$settings    = GMBSync_Plugin::get_settings();
		$raw_id      = '' !== trim( (string) $widget_id ) ? (string) $widget_id : (string) $settings['default_widget_id'];
		$resolved_id = GMBSync_Plugin::sanitize_identifier( $raw_id );

		if ( empty( $resolved_id ) ) {
			if ( $return_wp_error ) {
				return new WP_Error(
					'gmbsync_missing_widget_id',
					__( 'No GMBSync Widget ID provided or configured in Settings -> GMBSync Reviews.', 'gmbsync-reviews-widget-for-google' )
				);
			}
			return array();
		}

		if ( ! class_exists( 'GMBSync_SEO' ) ) {
			if ( $return_wp_error ) {
				return new WP_Error(
					'gmbsync_seo_unavailable',
					__( 'GMBSync review loader is unavailable.', 'gmbsync-reviews-widget-for-google' )
				);
			}
			return array();
		}

		return GMBSync_SEO::get_instance()->get_widget_payload( $resolved_id, $args );
	}
}
