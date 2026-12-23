<?php
/**
 * GMBSync Shortcodes handler.
 *
 * Registers [gmbsync], [gmbsync_reviews], [gmbsync_strip], [gmbsync_badge], and [gmbsync_invite].
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'GMBSync_Shortcodes' ) ) {

	/**
	 * Shortcode rendering controller.
	 */
	class GMBSync_Shortcodes {

		/**
		 * Singleton instance.
		 *
		 * @var GMBSync_Shortcodes|null
		 */
		private static $instance = null;

		/**
		 * Returns singleton instance.
		 *
		 * @return GMBSync_Shortcodes
		 */
		public static function get_instance() {
			if ( null === self::$instance ) {
				self::$instance = new self();
			}
			return self::$instance;
		}

		/**
		 * Registers shortcodes.
		 */
		private function __construct() {
			add_shortcode( 'gmbsync', array( $this, 'render_widget_shortcode' ) );
			add_shortcode( 'gmbsync_reviews', array( $this, 'render_widget_shortcode' ) );
			add_shortcode( 'gmbsync_strip', array( $this, 'render_strip_shortcode' ) );
			add_shortcode( 'gmbsync_badge', array( $this, 'render_badge_shortcode' ) );
			add_shortcode( 'gmbsync_invite', array( $this, 'render_invite_shortcode' ) );
		}

		/**
		 * Renders [gmbsync] and [gmbsync_reviews].
		 *
		 * Supports default client-hydrated widget mode (`render="widget"`) and
		 * Wave-1 server-rendered HTML mode (`render="ssr"`).
		 *
		 * @param array|string $atts Shortcode attributes.
		 * @return string
		 */
		public function render_widget_shortcode( $atts = array() ) {
			$raw_atts = is_array( $atts ) ? $atts : array();
			$settings = GMBSync_Plugin::get_settings();
			$a        = shortcode_atts(
				array(
					'id'                     => $settings['default_widget_id'],
					'widget_id'              => '',
					'render'                 => $settings['default_render'],
					'layout'                 => $settings['default_layout'],
					'theme'                  => $settings['default_theme'],
					'style'                  => '',
					'card_style'             => '',
					'date_format'            => '',
					'show_google_icon'       => '',
					'show_write_review'      => '',
					'min_stars'              => $settings['default_min_stars'],
					'max_reviews'            => '',
					'initial_reviews'        => '',
					'grid_initial_count'     => '',
					'mobile_initial_reviews' => '',
					'accent'                 => $settings['default_accent_color'],
					'autoplay'               => '',
					'controls'               => '',
					'radius'                 => '',
					'header'                 => '',
					'lang'                   => '',
					'language'               => '',
					'show_credit'            => '',
					'hide_textless'          => '',
					'sort'                   => '',
					'sort_by'                => '',
					'include_keywords'       => '',
					'exclude_keywords'       => '',
					'position'               => '',
					'badge_click'            => '',
					'hide_mobile'            => '',
					'font'                   => '',
					'title_size'             => '',
					'body_size'              => '',
					'card_bg'                => '',
					'text_color'             => '',
					'star_color'             => '',
					'class'                  => '',
				),
				$raw_atts,
				'gmbsync'
			);

			if ( ! empty( $a['widget_id'] ) ) {
				$a['id'] = $a['widget_id'];
			}
			if ( empty( $a['lang'] ) && ! empty( $a['language'] ) ) {
				$a['lang'] = $a['language'];
			}
			if ( empty( $a['sort'] ) && ! empty( $a['sort_by'] ) ) {
				$a['sort'] = $a['sort_by'];
			}
			if ( '' === trim( (string) $a['initial_reviews'] ) && '' !== trim( (string) $a['grid_initial_count'] ) ) {
				$a['initial_reviews'] = $a['grid_initial_count'];
			}

			$render_mode = strtolower( sanitize_text_field( (string) $a['render'] ) );
			if ( 'ssr' === $render_mode ) {
				return $this->render_ssr_reviews( $a, $raw_atts );
			}

			return GMBSync_Plugin::render_widget_container( $a );
		}

		/**
		 * Renders Wave-1 server-side semantic HTML reviews for [gmbsync render="ssr"].
		 *
		 * Output is 100% readable and indexable without JavaScript and progressively enhanced
		 * by assets/js/ssr-reviews.js + assets/css/ssr-reviews.css.
		 *
		 * @param array $a        Normalized shortcode_atts array.
		 * @param array $raw_atts Raw user-supplied shortcode attributes.
		 * @return string
		 */
		private function render_ssr_reviews( $a, $raw_atts ) {
			$settings  = GMBSync_Plugin::get_settings();
			$widget_id = GMBSync_Plugin::sanitize_identifier( isset( $a['id'] ) ? $a['id'] : '' );
			if ( empty( $widget_id ) ) {
				if ( current_user_can( 'manage_options' ) ) {
					return '<div class="gmbsync-admin-notice" style="padding:12px 16px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13px;">' .
						'<strong>' . esc_html__( 'GMBSync:', 'gmbsync-reviews-widget-for-google' ) . '</strong> ' .
						esc_html__( 'Enter your Widget ID in Settings -> GMBSync Reviews or pass id="wdg_..." in the shortcode.', 'gmbsync-reviews-widget-for-google' ) .
						'</div>';
				}
				return '';
			}

			if ( class_exists( 'GMBSync_SEO' ) ) {
				GMBSync_SEO::get_instance()->register_active_widget( $widget_id );
			}

			$fetch_args = array();
			if ( isset( $raw_atts['min_stars'] ) && '' !== (string) $raw_atts['min_stars'] ) {
				$fetch_args['min_stars'] = absint( $a['min_stars'] );
			}
			if ( isset( $raw_atts['max_reviews'] ) && '' !== (string) $raw_atts['max_reviews'] ) {
				$fetch_args['max_reviews'] = absint( $a['max_reviews'] );
			}
			$resolved_lang = ! empty( $a['lang'] ) ? (string) $a['lang'] : (string) $settings['default_language'];
			if ( '' !== $resolved_lang && 'auto' !== strtolower( trim( $resolved_lang ) ) ) {
				$fetch_args['lang'] = sanitize_text_field( $resolved_lang );
			}

			$data = function_exists( 'gmbsync_get_reviews' ) ? gmbsync_get_reviews( $widget_id, $fetch_args ) : array();
			if ( is_wp_error( $data ) || ! is_array( $data ) || empty( $data['location'] ) ) {
				if ( current_user_can( 'manage_options' ) ) {
					return '<div class="gmbsync-admin-notice" style="padding:12px 16px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13px;">' .
						'<strong>' . esc_html__( 'GMBSync SSR:', 'gmbsync-reviews-widget-for-google' ) . '</strong> ' .
						esc_html__( 'Could not load reviews for this Widget ID. Verify your Widget ID in Settings -> GMBSync Reviews.', 'gmbsync-reviews-widget-for-google' ) .
						'</div>';
				}
				return '';
			}

			$widget      = isset( $data['widget'] ) && is_array( $data['widget'] ) ? $data['widget'] : array();
			$location    = isset( $data['location'] ) && is_array( $data['location'] ) ? $data['location'] : array();
			$reviews     = isset( $data['reviews'] ) && is_array( $data['reviews'] ) ? $data['reviews'] : array();
			$attribution = isset( $data['attribution'] ) && is_array( $data['attribution'] ) ? $data['attribution'] : array();

			$hide_textless = isset( $widget['hide_textless'] ) ? (bool) $widget['hide_textless'] : false;
			if ( isset( $raw_atts['hide_textless'] ) && '' !== (string) $raw_atts['hide_textless'] ) {
				$hide_textless = filter_var( $a['hide_textless'], FILTER_VALIDATE_BOOLEAN );
			}
			if ( $hide_textless ) {
				$reviews = array_values(
					array_filter(
						$reviews,
						function ( $rev ) {
							return '' !== trim( (string) ( isset( $rev['comment'] ) ? $rev['comment'] : '' ) );
						}
					)
				);
			}

			$inc_kw_raw = isset( $raw_atts['include_keywords'] ) && '' !== trim( (string) $raw_atts['include_keywords'] )
				? (string) $a['include_keywords']
				: ( isset( $widget['include_keywords'] ) ? (string) $widget['include_keywords'] : '' );
			$inc_terms = array_values( array_filter( array_map( 'trim', explode( ',', strtolower( $inc_kw_raw ) ) ) ) );
			if ( ! empty( $inc_terms ) ) {
				$reviews = array_values(
					array_filter(
						$reviews,
						function ( $rev ) use ( $inc_terms ) {
							$hay = strtolower( ( isset( $rev['comment'] ) ? $rev['comment'] : '' ) . ' ' . ( isset( $rev['reviewer_name'] ) ? $rev['reviewer_name'] : '' ) );
							foreach ( $inc_terms as $term ) {
								if ( false !== strpos( $hay, $term ) ) {
									return true;
								}
							}
							return false;
						}
					)
				);
			}

			$exc_kw_raw = isset( $raw_atts['exclude_keywords'] ) && '' !== trim( (string) $raw_atts['exclude_keywords'] )
				? (string) $a['exclude_keywords']
				: ( isset( $widget['exclude_keywords'] ) ? (string) $widget['exclude_keywords'] : '' );
			$exc_terms = array_values( array_filter( array_map( 'trim', explode( ',', strtolower( $exc_kw_raw ) ) ) ) );
			if ( ! empty( $exc_terms ) ) {
				$reviews = array_values(
					array_filter(
						$reviews,
						function ( $rev ) use ( $exc_terms ) {
							$hay = strtolower( isset( $rev['comment'] ) ? $rev['comment'] : '' );
							foreach ( $exc_terms as $term ) {
								if ( false !== strpos( $hay, $term ) ) {
									return false;
								}
							}
							return true;
						}
					)
				);
			}

			$sort_mode = isset( $raw_atts['sort'] ) && '' !== (string) $raw_atts['sort']
				? strtolower( sanitize_text_field( (string) $a['sort'] ) )
				: ( isset( $raw_atts['sort_by'] ) && '' !== (string) $raw_atts['sort_by']
					? strtolower( sanitize_text_field( (string) $a['sort_by'] ) )
					: strtolower( isset( $widget['sort_by'] ) ? (string) $widget['sort_by'] : '' ) );
			if ( in_array( $sort_mode, array( 'newest', 'highest', 'pinned_newest' ), true ) && count( $reviews ) > 1 ) {
				usort(
					$reviews,
					function ( $ra, $rb ) use ( $sort_mode ) {
						if ( 'pinned_newest' === $sort_mode ) {
							$pa = ! empty( $ra['is_pinned'] ) ? 1 : 0;
							$pb = ! empty( $rb['is_pinned'] ) ? 1 : 0;
							if ( $pb !== $pa ) {
								return $pb - $pa;
							}
						}
						if ( 'highest' === $sort_mode ) {
							$sa = isset( $ra['star_rating'] ) ? (int) $ra['star_rating'] : 0;
							$sb = isset( $rb['star_rating'] ) ? (int) $rb['star_rating'] : 0;
							if ( $sb !== $sa ) {
								return $sb - $sa;
							}
						}
						$ta = isset( $ra['review_created_at'] ) ? (int) $ra['review_created_at'] : 0;
						$tb = isset( $rb['review_created_at'] ) ? (int) $rb['review_created_at'] : 0;
						return $tb - $ta;
					}
				);
			}

			// Enqueue lightweight SSR stylesheet and progressive enhancement script ONLY when rendered.
			$suffix = class_exists( 'GMBSync_Plugin' ) ? GMBSync_Plugin::get_asset_suffix() : '.min';
			if ( ! wp_style_is( 'gmbsync-ssr-reviews', 'registered' ) ) {
				wp_register_style(
					'gmbsync-ssr-reviews',
					GMBSYNC_PLUGIN_URL . 'assets/css/ssr-reviews' . $suffix . '.css',
					array(),
					GMBSYNC_VERSION
				);
			}
			wp_enqueue_style( 'gmbsync-ssr-reviews' );

			if ( ! wp_script_is( 'gmbsync-ssr-reviews', 'registered' ) ) {
				wp_register_script(
					'gmbsync-ssr-reviews',
					GMBSYNC_PLUGIN_URL . 'assets/js/ssr-reviews' . $suffix . '.js',
					array(),
					GMBSYNC_VERSION,
					array(
						'in_footer' => true,
						'strategy'  => 'defer',
					)
				);
			}
			wp_enqueue_script( 'gmbsync-ssr-reviews' );

			$allowed_layouts = array( 'carousel', 'grid', 'masonry', 'list', 'ticker', 'strip', 'badge' );
			$layout          = isset( $widget['layout_type'] ) ? strtolower( (string) $widget['layout_type'] ) : 'carousel';
			if ( isset( $raw_atts['layout'] ) && '' !== (string) $raw_atts['layout'] ) {
				$layout = strtolower( sanitize_text_field( (string) $a['layout'] ) );
			}
			if ( ! in_array( $layout, $allowed_layouts, true ) ) {
				$layout = 'carousel';
			}

			$theme = isset( $widget['theme'] ) ? strtolower( (string) $widget['theme'] ) : 'light';
			if ( isset( $raw_atts['theme'] ) && '' !== (string) $raw_atts['theme'] ) {
				$theme = strtolower( sanitize_text_field( (string) $a['theme'] ) );
			}
			if ( ! in_array( $theme, array( 'light', 'dark', 'auto' ), true ) ) {
				$theme = 'light';
			}

			$style = isset( $widget['card_style'] ) ? strtolower( (string) $widget['card_style'] ) : strtolower( (string) $settings['default_card_style'] );
			if ( isset( $raw_atts['card_style'] ) && '' !== (string) $raw_atts['card_style'] ) {
				$style = strtolower( sanitize_text_field( (string) $a['card_style'] ) );
			} elseif ( isset( $raw_atts['style'] ) && '' !== (string) $raw_atts['style'] ) {
				$style = strtolower( sanitize_text_field( (string) $a['style'] ) );
			} elseif ( ! empty( $a['card_style'] ) ) {
				$style = strtolower( sanitize_text_field( (string) $a['card_style'] ) );
			}
			if ( ! in_array( $style, array( 'default', 'editorial' ), true ) ) {
				$style = 'default';
			}

			$date_format = isset( $widget['date_format'] ) ? strtolower( (string) $widget['date_format'] ) : 'relative';
			if ( isset( $raw_atts['date_format'] ) && '' !== (string) $raw_atts['date_format'] ) {
				$date_format = strtolower( sanitize_text_field( (string) $a['date_format'] ) );
			}
			if ( ! in_array( $date_format, array( 'relative', 'exact' ), true ) ) {
				$date_format = 'relative';
			}

			$header_style = isset( $widget['header_style'] ) ? strtolower( (string) $widget['header_style'] ) : 'full';
			if ( isset( $raw_atts['header'] ) && '' !== (string) $raw_atts['header'] ) {
				$header_style = strtolower( sanitize_text_field( (string) $a['header'] ) );
			}
			if ( ! in_array( $header_style, array( 'full', 'compact', 'hidden' ), true ) ) {
				$header_style = 'full';
			}

			$radius = isset( $widget['corner_style'] ) ? strtolower( (string) $widget['corner_style'] ) : 'rounded';
			if ( isset( $raw_atts['radius'] ) && '' !== (string) $raw_atts['radius'] ) {
				$radius = strtolower( sanitize_text_field( (string) $a['radius'] ) );
			}
			if ( ! in_array( $radius, array( 'rounded', 'soft', 'sharp' ), true ) ) {
				$radius = 'rounded';
			}

			$show_controls = isset( $widget['show_controls'] ) ? (bool) $widget['show_controls'] : true;
			if ( isset( $raw_atts['controls'] ) && '' !== (string) $raw_atts['controls'] ) {
				$show_controls = filter_var( $a['controls'], FILTER_VALIDATE_BOOLEAN );
			}

			$show_google_icon = isset( $widget['show_google_icon'] ) ? (bool) $widget['show_google_icon'] : true;
			if ( isset( $raw_atts['show_google_icon'] ) && '' !== (string) $raw_atts['show_google_icon'] ) {
				$show_google_icon = filter_var( $a['show_google_icon'], FILTER_VALIDATE_BOOLEAN );
			}

			$show_date          = isset( $widget['show_date'] ) ? (bool) $widget['show_date'] : true;
			$show_photo         = isset( $widget['show_reviewer_photo'] ) ? (bool) $widget['show_reviewer_photo'] : true;
			$show_owner_replies = isset( $widget['show_owner_replies'] ) ? (bool) $widget['show_owner_replies'] : true;

			$accent = isset( $widget['accent_color'] ) ? GMBSync_Plugin::sanitize_hex( (string) $widget['accent_color'] ) : '';
			if ( isset( $raw_atts['accent'] ) && '' !== (string) $raw_atts['accent'] ) {
				$custom_accent = GMBSync_Plugin::sanitize_hex( (string) $a['accent'] );
				if ( '' !== $custom_accent ) {
					$accent = $custom_accent;
				}
			}

			$show_write_review = ! isset( $widget['show_write_review_cta'] ) || (bool) $widget['show_write_review_cta'];
			$saved_swr         = isset( $settings['default_show_write_review'] ) ? trim( (string) $settings['default_show_write_review'] ) : '';
			if ( '' !== $saved_swr ) {
				$show_write_review = filter_var( $saved_swr, FILTER_VALIDATE_BOOLEAN );
			}
			if ( isset( $raw_atts['show_write_review'] ) && '' !== trim( (string) $raw_atts['show_write_review'] ) ) {
				$show_write_review = filter_var( $a['show_write_review'], FILTER_VALIDATE_BOOLEAN );
			}

			$opt_in_credit = ! empty( $settings['show_credit_link'] );
			if ( isset( $raw_atts['show_credit'] ) && '' !== (string) $raw_atts['show_credit'] ) {
				$opt_in_credit = filter_var( $a['show_credit'], FILTER_VALIDATE_BOOLEAN );
			}
			$show_attribution = $opt_in_credit;

			$biz_name         = isset( $location['business_name'] ) ? (string) $location['business_name'] : get_bloginfo( 'name' );
			$avg_rating       = isset( $location['average_rating'] ) ? (float) $location['average_rating'] : 0.0;
			$total_reviews    = isset( $location['total_reviews'] ) ? (int) $location['total_reviews'] : count( $reviews );
			$write_review_url = isset( $location['write_review_url'] ) ? (string) $location['write_review_url'] : '';
			$google_maps_url  = ! empty( $location['google_maps_url'] ) ? (string) $location['google_maps_url'] : $write_review_url;

			if ( empty( $reviews ) && in_array( $layout, array( 'carousel', 'grid', 'masonry', 'list', 'ticker' ), true ) ) {
				if ( current_user_can( 'manage_options' ) ) {
					return '<div class="gmbsync-admin-notice" style="padding:12px 16px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13px;">' .
						'<strong>' . esc_html__( 'GMBSync SSR:', 'gmbsync-reviews-widget-for-google' ) . '</strong> ' .
						esc_html__( 'No matching Google reviews found for the current filter settings.', 'gmbsync-reviews-widget-for-google' ) .
						'</div>';
				}
				return '';
			}

			$extra_class = isset( $a['class'] ) ? sanitize_html_class( (string) $a['class'] ) : '';
			$font_family = isset( $widget['font_family'] ) ? strtolower( (string) $widget['font_family'] ) : 'inherit';
			if ( isset( $raw_atts['font'] ) && '' !== trim( (string) $raw_atts['font'] ) ) {
				$font_family = strtolower( sanitize_text_field( (string) $a['font'] ) );
			}
			if ( ! in_array( $font_family, array( 'inherit', 'system', 'serif', 'mono' ), true ) ) {
				$font_family = 'inherit';
			}
			$title_size = isset( $widget['title_size'] ) ? strtolower( (string) $widget['title_size'] ) : 'md';
			if ( isset( $raw_atts['title_size'] ) && '' !== trim( (string) $raw_atts['title_size'] ) ) {
				$title_size = strtolower( sanitize_text_field( (string) $a['title_size'] ) );
			}
			if ( ! in_array( $title_size, array( 'sm', 'md', 'lg' ), true ) ) {
				$title_size = 'md';
			}
			$body_size = isset( $widget['body_size'] ) ? strtolower( (string) $widget['body_size'] ) : 'md';
			if ( isset( $raw_atts['body_size'] ) && '' !== trim( (string) $raw_atts['body_size'] ) ) {
				$body_size = strtolower( sanitize_text_field( (string) $a['body_size'] ) );
			}
			if ( ! in_array( $body_size, array( 'sm', 'md', 'lg' ), true ) ) {
				$body_size = 'md';
			}
			$floating_pos = isset( $widget['floating_position'] ) ? strtolower( (string) $widget['floating_position'] ) : 'inline';
			if ( isset( $raw_atts['position'] ) && '' !== trim( (string) $raw_atts['position'] ) ) {
				$floating_pos = strtolower( sanitize_text_field( (string) $a['position'] ) );
			}
			if ( ! in_array( $floating_pos, array( 'inline', 'bottom-left', 'bottom-right' ), true ) ) {
				$floating_pos = 'inline';
			}
			$badge_click = isset( $widget['badge_click'] ) ? strtolower( (string) $widget['badge_click'] ) : 'drawer';
			if ( isset( $raw_atts['badge_click'] ) && '' !== trim( (string) $raw_atts['badge_click'] ) ) {
				$badge_click = strtolower( sanitize_text_field( (string) $a['badge_click'] ) );
			}
			if ( ! in_array( $badge_click, array( 'drawer', 'google' ), true ) ) {
				$badge_click = 'drawer';
			}
			$hide_mobile = ! empty( $widget['hide_mobile'] );
			if ( isset( $raw_atts['hide_mobile'] ) && '' !== trim( (string) $raw_atts['hide_mobile'] ) ) {
				$hide_mobile = filter_var( $a['hide_mobile'], FILTER_VALIDATE_BOOLEAN );
			}

			$classes = array(
				'gmbsync-ssr',
				'gmbsync-ssr--' . $layout,
				'gmbsync-ssr--' . $style,
				'gmbsync-ssr--' . $theme,
				'gmbsync-ssr--radius-' . $radius,
			);
			if ( 'inherit' !== $font_family ) {
				$classes[] = 'gmbsync-ssr--font-' . $font_family;
			}
			if ( 'md' !== $title_size ) {
				$classes[] = 'gmbsync-ssr--title-' . $title_size;
			}
			if ( 'md' !== $body_size ) {
				$classes[] = 'gmbsync-ssr--body-' . $body_size;
			}
			if ( 'badge' === $layout && in_array( $floating_pos, array( 'bottom-left', 'bottom-right' ), true ) ) {
				$classes[] = 'gmbsync-ssr--floating-' . $floating_pos;
			}
			if ( $hide_mobile ) {
				$classes[] = 'gmbsync-ssr--hide-mobile';
			}
			if ( '' !== $extra_class ) {
				$classes[] = $extra_class;
			}
			if ( count( $reviews ) <= 2 ) {
				$classes[] = 'gmbsync-ssr--few';
			}

			$style_vars = array();
			$card_bg    = isset( $widget['card_bg_color'] ) ? GMBSync_Plugin::sanitize_hex( (string) $widget['card_bg_color'] ) : '';
			if ( isset( $raw_atts['card_bg'] ) && '' !== trim( (string) $raw_atts['card_bg'] ) ) {
				$custom_bg = GMBSync_Plugin::sanitize_hex( (string) $a['card_bg'] );
				if ( '' !== $custom_bg ) {
					$card_bg = $custom_bg;
				}
			}
			$text_col = isset( $widget['text_color'] ) ? GMBSync_Plugin::sanitize_hex( (string) $widget['text_color'] ) : '';
			if ( isset( $raw_atts['text_color'] ) && '' !== trim( (string) $raw_atts['text_color'] ) ) {
				$custom_tx = GMBSync_Plugin::sanitize_hex( (string) $a['text_color'] );
				if ( '' !== $custom_tx ) {
					$text_col = $custom_tx;
				}
			}
			$star_col = isset( $widget['star_color'] ) ? GMBSync_Plugin::sanitize_hex( (string) $widget['star_color'] ) : '';
			if ( isset( $raw_atts['star_color'] ) && '' !== trim( (string) $raw_atts['star_color'] ) ) {
				$custom_st = GMBSync_Plugin::sanitize_hex( (string) $a['star_color'] );
				if ( '' !== $custom_st ) {
					$star_col = $custom_st;
				}
			}

			if ( 'auto' === $theme ) {
				$light_surface = '' !== $card_bg ? $card_bg : '#ffffff';
				$dark_surface  = '#0f172a';
				if ( '' !== $card_bg ) {
					$style_vars[] = '--gmbsync-auto-bg:' . $card_bg;
				}
				if ( '' !== $text_col ) {
					if ( self::hex_contrast_ratio( $text_col, $light_surface ) >= 4.5 ) {
						$style_vars[] = '--gmbsync-auto-text:' . $text_col;
					}
					if ( self::hex_contrast_ratio( $text_col, $dark_surface ) >= 4.5 ) {
						$style_vars[] = '--gmbsync-auto-dark-text:' . $text_col;
					}
				}
				if ( '' !== $star_col ) {
					if ( self::hex_contrast_ratio( $star_col, $light_surface ) >= 3.0 ) {
						$style_vars[] = '--gmbsync-auto-star:' . $star_col;
					}
					if ( self::hex_contrast_ratio( $star_col, $dark_surface ) >= 3.0 ) {
						$style_vars[] = '--gmbsync-auto-dark-star:' . $star_col;
					}
				}
				if ( '' !== $accent ) {
					if ( self::hex_contrast_ratio( $accent, $light_surface ) >= 4.5 ) {
						$style_vars[] = '--gmbsync-auto-accent:' . $accent;
					}
					if ( self::hex_contrast_ratio( $accent, $dark_surface ) >= 4.5 ) {
						$style_vars[] = '--gmbsync-auto-dark-accent:' . $accent;
					}
				}
			} else {
				$surface_hex = ( 'dark' === $theme ) ? '#0f172a' : '#ffffff';
				if ( '' !== $card_bg ) {
					$surface_hex  = $card_bg;
					$style_vars[] = '--gmbsync-surface:' . $card_bg;
					$style_vars[] = '--gmbsync-bg:' . $card_bg;
				}
				if ( '' !== $text_col && self::hex_contrast_ratio( $text_col, $surface_hex ) >= 4.5 ) {
					$style_vars[] = '--gmbsync-text:' . $text_col;
				}
				if ( '' !== $star_col && self::hex_contrast_ratio( $star_col, $surface_hex ) >= 3.0 ) {
					$style_vars[] = '--gmbsync-star:' . $star_col;
				}
				if ( '' !== $accent && self::hex_contrast_ratio( $accent, $surface_hex ) >= 4.5 ) {
					$style_vars[] = '--gmbsync-accent:' . $accent;
				}
			}
			$inline_style = ! empty( $style_vars ) ? ' style="' . esc_attr( implode( ';', $style_vars ) . ';' ) . '"' : '';

			$i18n                = isset( $widget['i18n'] ) && is_array( $widget['i18n'] ) ? $widget['i18n'] : array();
			$custom_title        = isset( $widget['custom_title'] ) ? trim( (string) $widget['custom_title'] ) : '';
			$custom_caption      = isset( $widget['custom_caption'] ) ? trim( (string) $widget['custom_caption'] ) : '';
			$display_title       = '' !== $custom_title ? $custom_title : $biz_name;
			$ai_summary_text     = ( ! empty( $widget['show_ai_summary'] ) && isset( $data['ai_summary'] ) ) ? trim( (string) $data['ai_summary'] ) : '';
			$auto_translate      = ! empty( $widget['auto_translate_reviews'] );
			$target_lang         = isset( $widget['language'] ) ? sanitize_text_field( (string) $widget['language'] ) : '';
			$show_original_lbl   = ! empty( $i18n['showOriginal'] ) ? $i18n['showOriginal'] : __( 'Show original', 'gmbsync-reviews-widget-for-google' );
			$show_translate_lbl  = ! empty( $i18n['showTranslation'] ) ? $i18n['showTranslation'] : __( 'Show translation', 'gmbsync-reviews-widget-for-google' );
			$ai_summary_lbl      = ! empty( $i18n['aiSummary'] ) ? $i18n['aiSummary'] : __( 'AI Review Summary', 'gmbsync-reviews-widget-for-google' );
			$read_more_lbl       = ! empty( $i18n['readMore'] ) ? $i18n['readMore'] : __( 'Read more', 'gmbsync-reviews-widget-for-google' );
			$show_less_lbl       = ! empty( $i18n['showLess'] ) ? $i18n['showLess'] : __( 'Show less', 'gmbsync-reviews-widget-for-google' );
			$load_more_lbl       = ! empty( $i18n['loadMoreReviews'] ) ? $i18n['loadMoreReviews'] : __( 'Load more reviews', 'gmbsync-reviews-widget-for-google' );
			if ( isset( $widget['grid_initial_count'] ) && '' !== trim( (string) $widget['grid_initial_count'] ) ) {
				$grid_initial = min( 50, absint( $widget['grid_initial_count'] ) );
			} elseif ( isset( $settings['default_grid_initial'] ) && '' !== trim( (string) $settings['default_grid_initial'] ) ) {
				$grid_initial = min( 50, absint( $settings['default_grid_initial'] ) );
			} else {
				$grid_initial = 6;
			}
			$raw_init_val = '';
			if ( isset( $raw_atts['initial_reviews'] ) && '' !== trim( (string) $raw_atts['initial_reviews'] ) ) {
				$raw_init_val = (string) $a['initial_reviews'];
			} elseif ( isset( $raw_atts['grid_initial_count'] ) && '' !== trim( (string) $raw_atts['grid_initial_count'] ) ) {
				$raw_init_val = (string) $a['grid_initial_count'];
			}
			if ( '' !== trim( $raw_init_val ) ) {
				$raw_init     = strtolower( trim( $raw_init_val ) );
				$grid_initial = ( 'all' === $raw_init ) ? 0 : min( 50, absint( $raw_init ) );
			}
			$mobile_initial = null;
			if ( isset( $raw_atts['mobile_initial_reviews'] ) && '' !== trim( (string) $raw_atts['mobile_initial_reviews'] ) ) {
				$raw_mob        = strtolower( trim( (string) $a['mobile_initial_reviews'] ) );
				$mobile_initial = ( 'all' === $raw_mob ) ? 0 : min( 50, absint( $raw_mob ) );
			}
			$section_label = sprintf(
				/* translators: %s: business name */
				__( 'Google reviews for %s', 'gmbsync-reviews-widget-for-google' ),
				$biz_name
			);

			$html  = '<section class="' . esc_attr( implode( ' ', $classes ) ) . '"' . $inline_style;
			$html .= ' aria-label="' . esc_attr( $section_label ) . '"';
			$html .= ' data-gmbsync-ssr="1"';
			$html .= ' data-layout="' . esc_attr( $layout ) . '"';
			$html .= ' data-style="' . esc_attr( $style ) . '"';
			$html .= ' data-read-more="' . esc_attr( $read_more_lbl ) . '"';
			$html .= ' data-show-less="' . esc_attr( $show_less_lbl ) . '"';
			$html .= ' data-load-more="' . esc_attr( $load_more_lbl ) . '"';
			/* translators: 1: visible review count token, 2: total review count token */
			$html .= ' data-showing-status="' . esc_attr( __( 'Showing {visible} of {total} reviews', 'gmbsync-reviews-widget-for-google' ) ) . '"';
			/* translators: {current} and {total} are replaced dynamically with slide numbers */
			$html .= ' data-slide-status="' . esc_attr( __( 'Slide {current} of {total}', 'gmbsync-reviews-widget-for-google' ) ) . '"';
			$html .= ' data-initial-reviews="' . esc_attr( (string) $grid_initial ) . '"';
			if ( null !== $mobile_initial ) {
				$html .= ' data-mobile-initial-reviews="' . esc_attr( (string) $mobile_initial ) . '"';
			}
			$html .= '>';

			// Compact Strip or Badge layout: semantic rating summary with badge_click parity.
			if ( in_array( $layout, array( 'strip', 'badge' ), true ) ) {
				$summary_inner = '';
				if ( $show_google_icon ) {
					$summary_inner .= $this->get_google_icon_svg();
				} else {
					$summary_inner .= '<span class="gmbsync-ssr-source-text">' . esc_html__( 'Google', 'gmbsync-reviews-widget-for-google' ) . '</span>';
				}
				$summary_inner .= $this->render_ssr_stars( $avg_rating );
				$summary_inner .= '<strong class="gmbsync-ssr-score">' . esc_html( number_format_i18n( $avg_rating, 1 ) ) . '</strong>';
				$summary_inner .= '<span class="gmbsync-ssr-count">';
				$summary_inner .= esc_html(
					sprintf(
						/* translators: %s: total Google review count */
						_n( '%s Google review', '%s Google reviews', $total_reviews, 'gmbsync-reviews-widget-for-google' ),
						number_format_i18n( $total_reviews )
					)
				);
				$summary_inner .= '</span>';

				if ( 'badge' === $layout && 'google' === $badge_click && '' !== $google_maps_url ) {
					$badge_label = sprintf(
						/* translators: %s: business name */
						__( 'View Google reviews for %s (opens in new tab)', 'gmbsync-reviews-widget-for-google' ),
						$biz_name
					);
					$html .= '<a class="gmbsync-ssr-summary gmbsync-ssr-summary--link" href="' . esc_url( $google_maps_url ) . '" target="_blank" rel="noopener noreferrer" aria-label="' . esc_attr( $badge_label ) . '">' . $summary_inner . '</a>';
				} elseif ( 'badge' === $layout && 'drawer' === $badge_click && ! empty( $reviews ) ) {
					$panel_id    = wp_unique_id( 'gmbsync-ssr-panel-' );
					$badge_label = sprintf(
						/* translators: %s: business name */
						__( 'View Google reviews for %s', 'gmbsync-reviews-widget-for-google' ),
						$biz_name
					);
					$html .= '<button type="button" class="gmbsync-ssr-summary gmbsync-ssr-summary--link" data-gmbsync-badge-toggle="1" aria-expanded="false" aria-controls="' . esc_attr( $panel_id ) . '" aria-label="' . esc_attr( $badge_label ) . '">' . $summary_inner . '</button>';
					$html .= '<div id="' . esc_attr( $panel_id ) . '" class="gmbsync-ssr-badge-panel" role="region" aria-label="' . esc_attr( $section_label ) . '" hidden>';
					$html .= '<div class="gmbsync-ssr-badge-panel-head">';
					$html .= '<strong class="gmbsync-ssr-badge-panel-title">' . esc_html( $display_title ) . '</strong>';
					$html .= '<button type="button" class="gmbsync-ssr-badge-close" data-gmbsync-badge-close="1" aria-label="' . esc_attr__( 'Close reviews panel', 'gmbsync-reviews-widget-for-google' ) . '">';
					$html .= '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
					$html .= '</button>';
					$html .= '</div>';
					$html .= '<div class="gmbsync-ssr-badge-panel-list">';
					$panel_reviews = array_slice( $reviews, 0, 5 );
					foreach ( $panel_reviews as $p_rev ) {
						$p_star   = isset( $p_rev['star_rating'] ) ? max( 1, min( 5, (int) $p_rev['star_rating'] ) ) : 5;
						$p_author = ! empty( $p_rev['reviewer_name'] ) ? (string) $p_rev['reviewer_name'] : __( 'Verified Customer', 'gmbsync-reviews-widget-for-google' );
						$p_text   = isset( $p_rev['comment'] ) ? trim( (string) $p_rev['comment'] ) : '';
						$html    .= '<article class="gmbsync-ssr-badge-item">';
						$html    .= '<div class="gmbsync-ssr-card-top">' . $this->render_ssr_stars( $p_star ) . '<span class="gmbsync-ssr-author-name">' . esc_html( $p_author ) . '</span></div>';
						if ( '' !== $p_text ) {
							$html .= '<p class="gmbsync-ssr-badge-item-text">' . esc_html( $p_text ) . '</p>';
						}
						$html .= '</article>';
					}
					$html .= '</div>';
					if ( '' !== $write_review_url ) {
						$write_lbl = ! empty( $i18n['writeReview'] ) ? $i18n['writeReview'] : __( 'Write a review', 'gmbsync-reviews-widget-for-google' );
						$html     .= '<div class="gmbsync-ssr-badge-panel-foot"><a class="gmbsync-ssr-cta" href="' . esc_url( $write_review_url ) . '" target="_blank" rel="noopener noreferrer">' . esc_html( $write_lbl ) . '</a></div>';
					}
					$html .= '</div>';
				} elseif ( 'badge' === $layout && '' !== $google_maps_url ) {
					$badge_label = sprintf(
						/* translators: %s: business name */
						__( 'View Google reviews for %s (opens in new tab)', 'gmbsync-reviews-widget-for-google' ),
						$biz_name
					);
					$html .= '<a class="gmbsync-ssr-summary gmbsync-ssr-summary--link" href="' . esc_url( $google_maps_url ) . '" target="_blank" rel="noopener noreferrer" aria-label="' . esc_attr( $badge_label ) . '">' . $summary_inner . '</a>';
				} else {
					$html .= '<div class="gmbsync-ssr-summary">' . $summary_inner . '</div>';
				}

				if ( $show_attribution ) {
					$html .= $this->render_ssr_attribution( $attribution );
				}
				$html .= '</section>';
				return $html;
			}

			// Optional Summary Header (omitted cleanly when header="hidden").
			if ( 'hidden' !== $header_style ) {
				$html .= '<header class="gmbsync-ssr-header gmbsync-ssr-header--' . esc_attr( $header_style ) . '">';
				$html .= '<div class="gmbsync-ssr-header-main">';
				if ( 'full' === $header_style && '' !== $display_title ) {
					$html .= '<h3 class="gmbsync-ssr-title">' . esc_html( $display_title ) . '</h3>';
				}
				if ( 'full' === $header_style && '' !== $custom_caption ) {
					$html .= '<p class="gmbsync-ssr-caption">' . esc_html( $custom_caption ) . '</p>';
				}
				$html .= '<div class="gmbsync-ssr-rating-row">';
				if ( $show_google_icon ) {
					$html .= $this->get_google_icon_svg();
				} else {
					$html .= '<span class="gmbsync-ssr-source-text">' . esc_html__( 'Google', 'gmbsync-reviews-widget-for-google' ) . '</span>';
				}
				$html .= $this->render_ssr_stars( $avg_rating );
				$html .= '<strong class="gmbsync-ssr-score">' . esc_html( number_format_i18n( $avg_rating, 1 ) ) . '</strong>';
				$html .= '<span class="gmbsync-ssr-count">';
				$html .= esc_html(
					sprintf(
						/* translators: %s: total Google review count */
						_n( 'Based on %s review', 'Based on %s reviews', $total_reviews, 'gmbsync-reviews-widget-for-google' ),
						number_format_i18n( $total_reviews )
					)
				);
				$html .= '</span>';
				$html .= '</div>';
				$html .= '</div>';

				if ( 'full' === $header_style && '' !== $write_review_url && $show_write_review ) {
					$write_lbl = ! empty( $i18n['writeReview'] ) ? $i18n['writeReview'] : __( 'Write a review', 'gmbsync-reviews-widget-for-google' );
					$html     .= '<a class="gmbsync-ssr-cta" href="' . esc_url( $write_review_url ) . '" target="_blank" rel="noopener noreferrer">' . esc_html( $write_lbl ) . '</a>';
				}
				$html .= '</header>';
			}

			if ( '' !== $ai_summary_text ) {
				$html .= '<aside class="gmbsync-ssr-ai-summary" aria-label="' . esc_attr( $ai_summary_lbl ) . '">';
				$html .= '<div class="gmbsync-ssr-ai-title">';
				$html .= '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.8a2 2 0 001.3 1.3L21 12l-5.8 1.9a2 2 0 00-1.3 1.3L12 21l-1.9-5.8a2 2 0 00-1.3-1.3L3 12l5.8-1.9a2 2 0 001.3-1.3L12 3z"/></svg>';
				$html .= '<span>' . esc_html( $ai_summary_lbl ) . '</span>';
				$html .= '</div>';
				$html .= '<p class="gmbsync-ssr-ai-text">' . esc_html( $ai_summary_text ) . '</p>';
				$html .= '</aside>';
			}

			$is_carousel = ( 'carousel' === $layout );
			$is_ticker   = ( 'ticker' === $layout );
			$has_nav     = ( $is_carousel && $show_controls && count( $reviews ) > 1 );
			$track_label = __( 'Customer reviews', 'gmbsync-reviews-widget-for-google' );

			if ( $is_ticker && count( $reviews ) > 1 ) {
				$pause_lbl      = ! empty( $i18n['pause'] ) ? $i18n['pause'] : __( 'Pause scrolling reviews', 'gmbsync-reviews-widget-for-google' );
				$play_lbl       = ! empty( $i18n['play'] ) ? $i18n['play'] : __( 'Play scrolling reviews', 'gmbsync-reviews-widget-for-google' );
				$pause_short    = __( 'Pause', 'gmbsync-reviews-widget-for-google' );
				$play_short     = __( 'Play', 'gmbsync-reviews-widget-for-google' );
				$paused_status  = __( 'Scrolling reviews paused', 'gmbsync-reviews-widget-for-google' );
				$playing_status = __( 'Scrolling reviews playing', 'gmbsync-reviews-widget-for-google' );
				$html          .= '<div class="gmbsync-ssr-ticker-controls">';
				$html          .= '<button type="button" class="gmbsync-ssr-ticker-toggle" aria-pressed="false" aria-label="' . esc_attr( $pause_lbl ) . '" data-lbl-pause="' . esc_attr( $pause_lbl ) . '" data-lbl-play="' . esc_attr( $play_lbl ) . '" data-pause-text="' . esc_attr( $pause_short ) . '" data-play-text="' . esc_attr( $play_short ) . '" data-paused-status="' . esc_attr( $paused_status ) . '" data-playing-status="' . esc_attr( $playing_status ) . '">';
				$html       .= '<svg class="gmbsync-ssr-icon-pause" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>';
				$html       .= '<svg class="gmbsync-ssr-icon-play" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>';
				$html       .= '<span class="gmbsync-ssr-ticker-toggle-text">' . esc_html( $pause_short ) . '</span>';
				$html       .= '</button>';
				$html       .= '</div>';
			}

			$viewport_attrs = $is_ticker
				? ' tabindex="0" role="region" aria-label="' . esc_attr( $track_label ) . '"'
				: '';
			$html .= '<div class="gmbsync-ssr-viewport"' . $viewport_attrs . '>';

			if ( $has_nav ) {
				$html .= '<button type="button" class="gmbsync-ssr-btn gmbsync-ssr-btn--prev" aria-label="' . esc_attr__( 'Previous review', 'gmbsync-reviews-widget-for-google' ) . '" hidden>';
				$html .= '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>';
				$html .= '</button>';
			}

			$track_role = $is_ticker ? '' : ' role="region" aria-label="' . esc_attr( $track_label ) . '"';
			$track_tab  = $is_carousel ? ' tabindex="0"' : '';
			$ticker_sty = $is_ticker ? ' style="--gmbsync-marquee-dur:' . esc_attr( (string) max( 14, count( $reviews ) * 6 ) ) . 's;"' : '';
			$html      .= '<div class="gmbsync-ssr-track"' . $track_role . $track_tab . $ticker_sty . '>';

			$track_cards_html = '';
			foreach ( $reviews as $review ) {
				$star          = isset( $review['star_rating'] ) ? max( 1, min( 5, (int) $review['star_rating'] ) ) : 5;
				$author_name   = isset( $review['reviewer_name'] ) && '' !== $review['reviewer_name']
					? (string) $review['reviewer_name']
					: __( 'Verified Customer', 'gmbsync-reviews-widget-for-google' );
				$orig_comment  = isset( $review['comment'] ) ? trim( (string) $review['comment'] ) : '';
				$tr_comment    = ( $auto_translate && isset( $review['translated_comment'] ) ) ? trim( (string) $review['translated_comment'] ) : '';
				$has_tr_comm   = ( '' !== $tr_comment && $tr_comment !== $orig_comment );
				$comment       = $has_tr_comm ? $tr_comment : $orig_comment;
				$orig_reply    = isset( $review['reply_text'] ) ? trim( (string) $review['reply_text'] ) : '';
				$tr_reply      = ( $auto_translate && isset( $review['translated_reply'] ) ) ? trim( (string) $review['translated_reply'] ) : '';
				$has_tr_reply  = ( '' !== $tr_reply && $tr_reply !== $orig_reply );
				$reply_text    = $has_tr_reply ? $tr_reply : $orig_reply;
				$photo_url     = isset( $review['reviewer_photo_url'] ) ? (string) $review['reviewer_photo_url'] : '';
				$date_iso      = isset( $review['date_iso'] ) ? (string) $review['date_iso'] : '';
				$date_label    = $show_date ? $this->format_ssr_date( $review, $date_format ) : '';
				$valid_tr_lang = ( '' !== $target_lang && preg_match( '/^[a-zA-Z]{2,3}(-[a-zA-Z]{2,4})?$/', $target_lang ) ) ? $target_lang : '';

				$card_html  = '<figure class="gmbsync-ssr-card">';

				$card_html .= '<div class="gmbsync-ssr-card-top">';
				$card_html .= $this->render_ssr_stars( $star );
				if ( $show_google_icon ) {
					$card_html .= $this->get_google_icon_svg();
				} else {
					$card_html .= '<span class="gmbsync-ssr-source-text">' . esc_html__( 'Google', 'gmbsync-reviews-widget-for-google' ) . '</span>';
				}
				$card_html .= '</div>';

				if ( '' !== $comment ) {
					$comm_lang  = ( $has_tr_comm && '' !== $valid_tr_lang ) ? ' lang="' . esc_attr( $valid_tr_lang ) . '"' : '';
					$card_html .= '<blockquote class="gmbsync-ssr-quote">';
					$card_html .= '<p class="gmbsync-ssr-quote-text"' . $comm_lang . ( $has_tr_comm ? ' data-tr="' . esc_attr( $tr_comment ) . '" data-orig="' . esc_attr( $orig_comment ) . '"' : '' ) . '>' . esc_html( $comment ) . '</p>';
					$card_html .= '</blockquote>';
				}

				if ( $show_owner_replies && '' !== $reply_text ) {
					$owner_lbl  = ! empty( $i18n['ownerResponse'] )
						? $i18n['ownerResponse']
						: ( ! empty( $i18n['ownerReply'] ) ? $i18n['ownerReply'] : __( 'Response from the owner', 'gmbsync-reviews-widget-for-google' ) );
					$rep_lang   = ( $has_tr_reply && '' !== $valid_tr_lang ) ? ' lang="' . esc_attr( $valid_tr_lang ) . '"' : '';
					$card_html .= '<div class="gmbsync-ssr-reply">';
					$card_html .= '<span class="gmbsync-ssr-reply-label">' . esc_html( $owner_lbl ) . '</span>';
					$card_html .= '<p class="gmbsync-ssr-reply-text"' . $rep_lang . ( $has_tr_reply ? ' data-tr="' . esc_attr( $tr_reply ) . '" data-orig="' . esc_attr( $orig_reply ) . '"' : '' ) . '>' . esc_html( $reply_text ) . '</p>';
					$card_html .= '</div>';
				}

				if ( $has_tr_comm || ( $show_owner_replies && $has_tr_reply ) ) {
					$card_html .= '<button type="button" class="gmbsync-ssr-tr-btn" aria-pressed="false" data-tr-lang="' . esc_attr( $valid_tr_lang ) . '" data-lbl-orig="' . esc_attr( $show_original_lbl ) . '" data-lbl-tr="' . esc_attr( $show_translate_lbl ) . '">' . esc_html( $show_original_lbl ) . '</button>';
				}

				$card_html .= '<figcaption class="gmbsync-ssr-author">';
				if ( $show_photo ) {
					if ( '' !== $photo_url ) {
						$card_html .= '<img class="gmbsync-ssr-avatar" src="' . esc_url( $photo_url ) . '" alt="" width="36" height="36" loading="lazy" decoding="async" referrerpolicy="no-referrer">';
					} else {
						$initial    = function_exists( 'mb_substr' ) ? mb_strtoupper( mb_substr( $author_name, 0, 1 ) ) : strtoupper( substr( $author_name, 0, 1 ) );
						$card_html .= '<span class="gmbsync-ssr-initial" aria-hidden="true">' . esc_html( $initial ) . '</span>';
					}
				}
				$card_html .= '<div class="gmbsync-ssr-author-meta">';
				$card_html .= '<span class="gmbsync-ssr-author-name">' . esc_html( $author_name ) . '</span>';
				if ( '' !== $date_label ) {
					if ( '' !== $date_iso ) {
						$card_html .= '<time class="gmbsync-ssr-date" datetime="' . esc_attr( $date_iso ) . '">' . esc_html( $date_label ) . '</time>';
					} else {
						$card_html .= '<span class="gmbsync-ssr-date">' . esc_html( $date_label ) . '</span>';
					}
				}
				$card_html .= '</div>';
				$card_html .= '</figcaption>';

				$card_html        .= '</figure>';
				$track_cards_html .= $card_html;
			}

			$html .= $track_cards_html;
			if ( $is_ticker && count( $reviews ) > 1 ) {
				$clone_html = str_replace(
					array( '<figure class="gmbsync-ssr-card">', '<button type="button"', '<a ' ),
					array( '<figure class="gmbsync-ssr-card" aria-hidden="true" data-ticker-clone="1">', '<button type="button" tabindex="-1"', '<a tabindex="-1" ' ),
					$track_cards_html
				);
				$html      .= $clone_html;
			}

			$html .= '</div>'; // .gmbsync-ssr-track

			if ( $has_nav ) {
				$html .= '<button type="button" class="gmbsync-ssr-btn gmbsync-ssr-btn--next" aria-label="' . esc_attr__( 'Next review', 'gmbsync-reviews-widget-for-google' ) . '" hidden>';
				$html .= '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>';
				$html .= '</button>';
			}

			$html .= '</div>'; // .gmbsync-ssr-viewport

			if ( $has_nav ) {
				$html .= '<nav class="gmbsync-ssr-dots" aria-label="' . esc_attr__( 'Review slides', 'gmbsync-reviews-widget-for-google' ) . '" hidden>';
				$total = count( $reviews );
				for ( $i = 0; $i < $total; $i++ ) {
					$is_first  = ( 0 === $i );
					$slide_n   = $i + 1;
					$dot_label = sprintf(
						/* translators: %d: slide number */
						__( 'Go to review %d', 'gmbsync-reviews-widget-for-google' ),
						$slide_n
					);
					$html     .= '<button type="button" class="gmbsync-ssr-dot' . ( $is_first ? ' is-active' : '' ) . '" data-slide="' . esc_attr( (string) $i ) . '" aria-current="' . ( $is_first ? 'true' : 'false' ) . '" aria-label="' . esc_attr( $dot_label ) . '"></button>';
				}
				$html .= '</nav>';
			}

			$html .= '<div class="gmbsync-ssr-status gmbsync-ssr-sr-only" role="status" aria-live="polite" aria-atomic="true"></div>';

			if ( $show_attribution ) {
				$html .= $this->render_ssr_attribution( $attribution );
			}

			$html .= '</section>';
			return $html;
		}

		/**
		 * Formats a review publication date in exact or relative format.
		 *
		 * @param array  $review      Normalized review array.
		 * @param string $date_format 'exact' or 'relative'.
		 * @return string
		 */
		private function format_ssr_date( $review, $date_format ) {
			$ts = isset( $review['timestamp'] ) ? (int) $review['timestamp'] : 0;
			if ( $ts <= 0 ) {
				$raw = '';
				if ( ! empty( $review['published_at'] ) ) {
					$raw = (string) $review['published_at'];
				} elseif ( ! empty( $review['review_created_at'] ) ) {
					$raw = (string) $review['review_created_at'];
				}
				if ( '' !== $raw && class_exists( 'GMBSync_SEO' ) ) {
					$parsed = GMBSync_SEO::parse_review_date( $raw );
					$ts     = $parsed['timestamp'];
				}
			}

			if ( $ts <= 0 ) {
				return '';
			}

			if ( 'exact' === $date_format ) {
				if ( function_exists( 'wp_date' ) ) {
					return wp_date( 'j F Y', $ts );
				}
				return gmdate( 'j F Y', $ts );
			}

			$now = time();
			if ( $ts >= $now - 60 ) {
				return __( 'Just now', 'gmbsync-reviews-widget-for-google' );
			}

			return sprintf(
				/* translators: %s: human-readable time difference (e.g. "2 weeks") */
				__( '%s ago', 'gmbsync-reviews-widget-for-google' ),
				human_time_diff( $ts, $now )
			);
		}

		/**
		 * Renders 5 crisp inline SVG star icons (zero emojis), preserving fractional average ratings in aria-label.
		 *
		 * @param float|int $rating Star rating from 0 to 5.
		 * @return string
		 */
		private function render_ssr_stars( $rating ) {
			$clamped    = max( 0.0, min( 5.0, (float) $rating ) );
			$filled     = (int) round( $clamped );
			$rating_str = ( abs( $clamped - round( $clamped ) ) < 0.05 )
				? (string) $filled
				: number_format_i18n( $clamped, 1 );
			$label      = sprintf(
				/* translators: %s: star rating out of 5 (e.g. "4.6" or "5") */
				__( '%s out of 5 stars', 'gmbsync-reviews-widget-for-google' ),
				$rating_str
			);
			$out = '<span class="gmbsync-ssr-stars" role="img" aria-label="' . esc_attr( $label ) . '">';
			for ( $i = 1; $i <= 5; $i++ ) {
				$cls  = ( $i <= $filled ) ? 'gmbsync-ssr-star gmbsync-ssr-star--filled' : 'gmbsync-ssr-star gmbsync-ssr-star--empty';
				$out .= '<svg class="' . esc_attr( $cls ) . '" width="15" height="15" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.368 2.448a1 1 0 00-.364 1.118l1.287 3.957c.3.921-.755 1.688-1.54 1.118l-3.368-2.448a1 1 0 00-1.176 0l-3.368 2.448c-.784.57-1.838-.197-1.539-1.118l1.287-3.957a1 1 0 00-.364-1.118L2.063 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69l1.286-3.957z"/></svg>';
			}
			$out .= '</span>';
			return $out;
		}

		/**
		 * Returns crisp inline Google "G" SVG icon.
		 *
		 * @return string
		 */
		private function get_google_icon_svg() {
			return '<span class="gmbsync-ssr-google-icon" aria-hidden="true">' .
				'<svg width="16" height="16" viewBox="0 0 24 24" fill="none">' .
				'<path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>' .
				'<path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>' .
				'<path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>' .
				'<path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>' .
				'</svg>' .
				'</span>';
		}

		/**
		 * Computes WCAG 2.2 relative luminance for a 3- or 6-digit hex color.
		 *
		 * @param string $hex Sanitized hex color.
		 * @return float|null Relative luminance in [0, 1], or null if invalid.
		 */
		private static function hex_relative_luminance( $hex ) {
			$h = ltrim( trim( (string) $hex ), '#' );
			if ( 3 === strlen( $h ) ) {
				$h = $h[0] . $h[0] . $h[1] . $h[1] . $h[2] . $h[2];
			}
			if ( 6 !== strlen( $h ) || ! ctype_xdigit( $h ) ) {
				return null;
			}
			$channels = array(
				hexdec( substr( $h, 0, 2 ) ) / 255.0,
				hexdec( substr( $h, 2, 2 ) ) / 255.0,
				hexdec( substr( $h, 4, 2 ) ) / 255.0,
			);
			$lin      = array();
			foreach ( $channels as $s ) {
				$lin[] = ( $s <= 0.04045 ) ? ( $s / 12.92 ) : pow( ( $s + 0.055 ) / 1.055, 2.4 );
			}
			return 0.2126 * $lin[0] + 0.7152 * $lin[1] + 0.0722 * $lin[2];
		}

		/**
		 * Computes WCAG 2.2 contrast ratio between two hex colors.
		 *
		 * @param string $hex_a First hex color.
		 * @param string $hex_b Second hex color.
		 * @return float Contrast ratio >= 1.0.
		 */
		private static function hex_contrast_ratio( $hex_a, $hex_b ) {
			$la = self::hex_relative_luminance( $hex_a );
			$lb = self::hex_relative_luminance( $hex_b );
			if ( null === $la || null === $lb ) {
				return 1.0;
			}
			$lighter = max( $la, $lb );
			$darker  = min( $la, $lb );
			return ( $lighter + 0.05 ) / ( $darker + 0.05 );
		}

		/**
		 * Renders subtle Free-tier / opt-in attribution footer.
		 *
		 * @param array $attribution Attribution metadata array.
		 * @return string
		 */
		private function render_ssr_attribution( $attribution ) {
			$url  = ! empty( $attribution['url'] ) ? (string) $attribution['url'] : 'https://gmbsync.com/';
			$text = ! empty( $attribution['text'] ) ? (string) $attribution['text'] : __( 'Powered by GMBSync', 'gmbsync-reviews-widget-for-google' );

			return '<div class="gmbsync-ssr-attribution">' .
				'<a href="' . esc_url( $url ) . '" target="_blank" rel="noopener noreferrer">' . esc_html( $text ) . '</a>' .
				'</div>';
		}

		/**
		 * Renders [gmbsync_strip] compact product/hero rating strip.
		 *
		 * @param array|string $atts Shortcode attributes.
		 * @return string
		 */
		public function render_strip_shortcode( $atts = array() ) {
			$settings    = GMBSync_Plugin::get_settings();
			$a           = shortcode_atts(
				array(
					'id'        => $settings['default_widget_id'],
					'theme'     => $settings['default_theme'],
					'min_stars' => $settings['default_min_stars'],
					'accent'    => $settings['default_accent_color'],
					'class'     => '',
				),
				(array) $atts,
				'gmbsync_strip'
			);
			$a['layout'] = 'strip';

			return GMBSync_Plugin::render_widget_container( $a );
		}

		/**
		 * Renders [gmbsync_badge] inline or floating trust badge.
		 *
		 * @param array|string $atts Shortcode attributes.
		 * @return string
		 */
		public function render_badge_shortcode( $atts = array() ) {
			$settings    = GMBSync_Plugin::get_settings();
			$a           = shortcode_atts(
				array(
					'id'       => $settings['default_widget_id'],
					'theme'    => $settings['default_theme'],
					'position' => 'inline',
					'accent'   => $settings['default_accent_color'],
					'class'    => '',
				),
				(array) $atts,
				'gmbsync_badge'
			);
			$a['layout'] = 'badge';

			return GMBSync_Plugin::render_widget_container( $a );
		}

		/**
		 * Renders [gmbsync_invite] Review Shield feedback & Google review link card.
		 *
		 * @param array|string $atts Shortcode attributes.
		 * @return string
		 */
		public function render_invite_shortcode( $atts = array() ) {
			$settings = GMBSync_Plugin::get_settings();
			$a        = shortcode_atts(
				array(
					'id'          => $settings['default_location_id'],
					'location_id' => '',
					'height'      => '540',
					'class'       => '',
				),
				(array) $atts,
				'gmbsync_invite'
			);

			$raw_loc     = ! empty( $a['location_id'] ) ? $a['location_id'] : $a['id'];
			$location_id = GMBSync_Plugin::sanitize_identifier( $raw_loc );

			if ( empty( $location_id ) ) {
				if ( current_user_can( 'manage_options' ) ) {
					return '<div class="gmbsync-admin-notice" style="padding:12px 16px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13px;">' .
						'<strong>' . esc_html__( 'GMBSync Review Shield:', 'gmbsync-reviews-widget-for-google' ) . '</strong> ' .
						esc_html__( 'Set a Location ID in Settings -> GMBSync Reviews or pass id="loc_..." in the shortcode.', 'gmbsync-reviews-widget-for-google' ) .
						'</div>';
				}
				return '';
			}

			$height_px = absint( preg_replace( '/[^0-9]/', '', (string) $a['height'] ) );
			if ( $height_px < 360 || $height_px > 900 ) {
				$height_px = 540;
			}

			$embed_url   = add_query_arg( array( 'location_id' => $location_id ), 'https://gmbsync.com/review' );
			$extra_class = sanitize_html_class( (string) $a['class'] );

			return sprintf(
				'<div class="gmbsync-shield-wrap %s" style="width:100%%;max-width:480px;margin:0 auto;overflow:hidden;border-radius:20px;box-shadow:0 10px 25px -5px rgba(15,23,42,0.08);">' .
					'<iframe src="%s" style="width:100%%;height:%dpx;border:none;display:block;" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" title="%s"></iframe>' .
				'</div>',
				esc_attr( $extra_class ),
				esc_url( $embed_url ),
				$height_px,
				esc_attr__( 'Customer Feedback & Google Review Composer - GMBSync', 'gmbsync-reviews-widget-for-google' )
			);
		}
	}
}
