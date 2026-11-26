<?php
/**
 * Native WooCommerce Product Page integration for GMBSync - Reviews Widget for Google.
 *
 * Automatically attaches a compact verified Google Rating Strip (or Carousel) to
 * WooCommerce Single Product pages with zero theme file edits.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'GMBSync_WooCommerce' ) ) {

	/**
	 * WooCommerce hook controller.
	 */
	class GMBSync_WooCommerce {

		/**
		 * Singleton instance.
		 *
		 * @var GMBSync_WooCommerce|null
		 */
		private static $instance = null;

		/**
		 * Allowed WooCommerce single-product hook names.
		 *
		 * @var array
		 */
		public static $allowed_hooks = array(
			'woocommerce_after_add_to_cart_form',
			'woocommerce_single_product_summary',
			'woocommerce_after_single_product_summary',
		);

		/**
		 * Returns singleton instance.
		 *
		 * @return GMBSync_WooCommerce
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
			add_action( 'wp', array( $this, 'attach_product_hook' ) );
		}

		/**
		 * Attaches the configured WooCommerce single-product hook when active.
		 */
		public function attach_product_hook() {
			if ( is_admin() || ! class_exists( 'WooCommerce' ) ) {
				return;
			}

			$settings  = GMBSync_Plugin::get_settings();
			$widget_id = GMBSync_Plugin::sanitize_identifier( $settings['default_widget_id'] );
			if ( empty( $settings['enable_woo_strip'] ) || empty( $widget_id ) ) {
				return;
			}

			$hook = in_array( $settings['woo_hook'], self::$allowed_hooks, true )
				? $settings['woo_hook']
				: 'woocommerce_after_add_to_cart_form';

			$priority = ( 'woocommerce_single_product_summary' === $hook ) ? 25 : 15;
			add_action( $hook, array( $this, 'render_product_widget' ), $priority );
		}

		/**
		 * Outputs the WooCommerce product page review strip/carousel.
		 */
		public function render_product_widget() {
			$settings = GMBSync_Plugin::get_settings();
			$layout   = in_array( $settings['woo_layout'], array( 'strip', 'carousel', 'badge' ), true )
				? $settings['woo_layout']
				: 'strip';

			echo '<div class="gmbsync-woo-wrap" style="margin:16px 0;">';
			echo wp_kses(
				GMBSync_Plugin::render_widget_container(
					array(
						'id'        => $settings['default_widget_id'],
						'layout'    => $layout,
						'theme'     => $settings['default_theme'],
						'min_stars' => $settings['default_min_stars'],
						'accent'    => $settings['default_accent_color'],
						'class'     => 'gmbsync-woo-widget',
					)
				),
				GMBSync_Plugin::get_allowed_widget_html()
			);
			echo '</div>';
		}
	}
}
