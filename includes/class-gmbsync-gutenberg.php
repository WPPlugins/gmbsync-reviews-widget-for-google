<?php
/**
 * Native Gutenberg Block registration for GMBSync - Reviews Widget for Google.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'GMBSync_Gutenberg' ) ) {

	/**
	 * Registers the gmbsync/reviews-widget dynamic block.
	 */
	class GMBSync_Gutenberg {

		/**
		 * Singleton instance.
		 *
		 * @var GMBSync_Gutenberg|null
		 */
		private static $instance = null;

		/**
		 * Returns singleton instance.
		 *
		 * @return GMBSync_Gutenberg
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
			add_action( 'init', array( $this, 'register_block' ) );
		}

		/**
		 * Registers block editor script and dynamic block type.
		 */
		public function register_block() {
			if ( ! function_exists( 'register_block_type' ) ) {
				return;
			}

			wp_register_script(
				'gmbsync-gutenberg-block',
				GMBSYNC_PLUGIN_URL . 'assets/js/block.js',
				array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-i18n' ),
				GMBSYNC_VERSION,
				true
			);

			if ( function_exists( 'wp_set_script_translations' ) ) {
				wp_set_script_translations( 'gmbsync-gutenberg-block', 'gmbsync-reviews-widget-for-google' );
			}

			$settings = GMBSync_Plugin::get_settings();
			wp_localize_script(
				'gmbsync-gutenberg-block',
				'gmbsyncBlockConfig',
				array(
					'defaultWidgetId' => $settings['default_widget_id'],
					'defaultLayout'   => $settings['default_layout'],
					'defaultTheme'    => $settings['default_theme'],
					'defaultMinStars' => $settings['default_min_stars'],
					'defaultAccent'   => $settings['default_accent_color'],
					'settingsUrl'     => admin_url( 'options-general.php?page=gmbsync-reviews-widget-for-google' ),
				)
			);

			register_block_type(
				'gmbsync/reviews-widget',
				array(
					'api_version'     => 3,
					'editor_script'   => 'gmbsync-gutenberg-block',
					'render_callback' => array( $this, 'render_block' ),
					'attributes'      => array(
						'widgetId' => array(
							'type'    => 'string',
							'default' => '',
						),
						'layout'   => array(
							'type'    => 'string',
							'default' => '',
						),
						'theme'    => array(
							'type'    => 'string',
							'default' => '',
						),
						'minStars'       => array(
							'type'    => 'string',
							'default' => '',
						),
						'initialReviews' => array(
							'type'    => 'string',
							'default' => '',
						),
						'accent'         => array(
							'type'    => 'string',
							'default' => '',
						),
					),
				)
			);
		}

		/**
		 * Server-side render callback for the Gutenberg block.
		 *
		 * @param array $attributes Block attributes.
		 * @return string
		 */
		public function render_block( $attributes ) {
			$settings = GMBSync_Plugin::get_settings();
			$args     = array(
				'id'              => ! empty( $attributes['widgetId'] ) ? $attributes['widgetId'] : $settings['default_widget_id'],
				'layout'          => ! empty( $attributes['layout'] ) ? $attributes['layout'] : $settings['default_layout'],
				'theme'           => ! empty( $attributes['theme'] ) ? $attributes['theme'] : $settings['default_theme'],
				'min_stars'       => ! empty( $attributes['minStars'] ) ? $attributes['minStars'] : $settings['default_min_stars'],
				'initial_reviews' => isset( $attributes['initialReviews'] ) ? $attributes['initialReviews'] : '',
				'accent'          => ! empty( $attributes['accent'] ) ? $attributes['accent'] : $settings['default_accent_color'],
			);

			return GMBSync_Plugin::render_widget_container( $args );
		}
	}
}
