<?php
/**
 * Elementor integration loader for GMBSync - Reviews Widget for Google.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'GMBSync_Elementor' ) ) {

	/**
	 * Loads the Elementor widget only when Elementor is active.
	 */
	class GMBSync_Elementor {

		/**
		 * Singleton instance.
		 *
		 * @var GMBSync_Elementor|null
		 */
		private static $instance = null;

		/**
		 * Returns singleton instance.
		 *
		 * @return GMBSync_Elementor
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
			add_action( 'elementor/widgets/register', array( $this, 'register_widgets' ) );
		}

		/**
		 * Registers GMBSync widget with Elementor.
		 *
		 * @param \Elementor\Widgets_Manager $widgets_manager Elementor widgets manager.
		 */
		public function register_widgets( $widgets_manager ) {
			if ( ! class_exists( '\Elementor\Widget_Base' ) ) {
				return;
			}
			$widget_file = GMBSYNC_PLUGIN_DIR . 'includes/class-gmbsync-elementor-widget.php';
			if ( file_exists( $widget_file ) ) {
				require_once $widget_file;
				if ( class_exists( 'GMBSync_Elementor_Widget' ) ) {
					$widgets_manager->register( new GMBSync_Elementor_Widget() );
				}
			}
		}
	}
}
