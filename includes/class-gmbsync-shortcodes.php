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
		 * @param array|string $atts Shortcode attributes.
		 * @return string
		 */
		public function render_widget_shortcode( $atts = array() ) {
			$settings = GMBSync_Plugin::get_settings();
			$a        = shortcode_atts(
				array(
					'id'          => $settings['default_widget_id'],
					'widget_id'   => '',
					'layout'      => $settings['default_layout'],
					'theme'       => $settings['default_theme'],
					'min_stars'   => $settings['default_min_stars'],
					'max_reviews' => '',
					'accent'      => $settings['default_accent_color'],
					'autoplay'    => '',
					'controls'    => '',
					'radius'      => '',
					'header'      => '',
					'lang'        => '',
					'show_credit' => '',
					'class'       => '',
				),
				(array) $atts,
				'gmbsync'
			);

			if ( ! empty( $a['widget_id'] ) ) {
				$a['id'] = $a['widget_id'];
			}

			return GMBSync_Plugin::render_widget_container( $a );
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
