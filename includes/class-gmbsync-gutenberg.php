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
			add_action( 'enqueue_block_editor_assets', array( $this, 'enqueue_editor_preview_assets' ) );
		}

		/**
		 * Enqueues local widget and SSR preview assets inside the Gutenberg editor
		 * so ServerSideRender displays live reviews for both JS and SSR modes.
		 */
		public function enqueue_editor_preview_assets() {
			$suffix = class_exists( 'GMBSync_Plugin' ) ? GMBSync_Plugin::get_asset_suffix() : '.min';
			if ( ! wp_script_is( 'gmbsync-widget', 'registered' ) ) {
				wp_register_script(
					'gmbsync-widget',
					GMBSYNC_PLUGIN_URL . 'assets/js/widget' . $suffix . '.js',
					array(),
					GMBSYNC_VERSION,
					true
				);
				wp_add_inline_script(
					'gmbsync-widget',
					'window.GMBSyncWidgetCss=' . wp_json_encode( GMBSYNC_PLUGIN_URL . 'assets/css/widget' . $suffix . '.css?ver=' . rawurlencode( GMBSYNC_VERSION ) ) . ';',
					'before'
				);
			}
			wp_enqueue_script( 'gmbsync-widget' );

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
					true
				);
			}
			wp_enqueue_script( 'gmbsync-ssr-reviews' );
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
				array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-i18n', 'wp-server-side-render' ),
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
					'defaultWidgetId'        => $settings['default_widget_id'],
					'defaultRender'          => $settings['default_render'],
					'defaultLayout'          => $settings['default_layout'],
					'defaultTheme'           => $settings['default_theme'],
					'defaultCardStyle'       => $settings['default_card_style'],
					'defaultLanguage'        => $settings['default_language'],
					'defaultMinStars'        => $settings['default_min_stars'],
					'defaultGridInitial'     => $settings['default_grid_initial'],
					'defaultShowWriteReview'  => isset( $settings['default_show_write_review'] ) ? (string) $settings['default_show_write_review'] : '',
					'defaultAccent'           => $settings['default_accent_color'],
					'defaultHideTextless'     => isset( $settings['default_hide_textless'] ) ? (string) $settings['default_hide_textless'] : '',
					'defaultSortBy'           => isset( $settings['default_sort_by'] ) ? (string) $settings['default_sort_by'] : '',
					'defaultIncludeKeywords'  => isset( $settings['default_include_keywords'] ) ? (string) $settings['default_include_keywords'] : '',
					'defaultExcludeKeywords'  => isset( $settings['default_exclude_keywords'] ) ? (string) $settings['default_exclude_keywords'] : '',
					'defaultFloatingPosition' => isset( $settings['floating_position'] ) ? (string) $settings['floating_position'] : '',
					'defaultBadgeClick'       => isset( $settings['default_badge_click'] ) ? (string) $settings['default_badge_click'] : '',
					'defaultHideMobile'       => isset( $settings['default_hide_mobile'] ) ? (string) $settings['default_hide_mobile'] : '',
					'languages'               => GMBSync_Plugin::get_supported_languages(),
					'settingsUrl'            => admin_url( 'options-general.php?page=gmbsync-reviews-widget-for-google' ),
				)
			);

			register_block_type(
				'gmbsync/reviews-widget',
				array(
					'api_version'     => 3,
					'editor_script'   => 'gmbsync-gutenberg-block',
					'render_callback' => array( $this, 'render_block' ),
					'attributes'      => array(
						'widgetId'         => array(
							'type'    => 'string',
							'default' => '',
						),
						'render'           => array(
							'type'    => 'string',
							'default' => '',
						),
						'layout'           => array(
							'type'    => 'string',
							'default' => '',
						),
						'theme'            => array(
							'type'    => 'string',
							'default' => '',
						),
						'cardStyle'        => array(
							'type'    => 'string',
							'default' => '',
						),
						'radius'           => array(
							'type'    => 'string',
							'default' => '',
						),
						'header'           => array(
							'type'    => 'string',
							'default' => '',
						),
						'dateFormat'       => array(
							'type'    => 'string',
							'default' => '',
						),
						'language'         => array(
							'type'    => 'string',
							'default' => '',
						),
						'minStars'         => array(
							'type'    => 'string',
							'default' => '',
						),
						'gridInitialCount' => array(
							'type'    => 'string',
							'default' => '',
						),
						'initialReviews'   => array(
							'type'    => 'string',
							'default' => '',
						),
						'showWriteReview'     => array(
							'type'    => 'boolean',
							'default' => true,
						),
						'showWriteReviewMode' => array(
							'type'    => 'string',
							'default' => '',
						),
						'hideTextless'        => array(
							'type'    => 'string',
							'default' => '',
						),
						'sortBy'              => array(
							'type'    => 'string',
							'default' => '',
						),
						'includeKeywords'     => array(
							'type'    => 'string',
							'default' => '',
						),
						'excludeKeywords'     => array(
							'type'    => 'string',
							'default' => '',
						),
						'floatingPosition'    => array(
							'type'    => 'string',
							'default' => '',
						),
						'badgeClick'          => array(
							'type'    => 'string',
							'default' => '',
						),
						'hideMobile'          => array(
							'type'    => 'string',
							'default' => '',
						),
						'font'                => array(
							'type'    => 'string',
							'default' => '',
						),
						'titleSize'           => array(
							'type'    => 'string',
							'default' => '',
						),
						'bodySize'            => array(
							'type'    => 'string',
							'default' => '',
						),
						'cardBg'              => array(
							'type'    => 'string',
							'default' => '',
						),
						'textColor'           => array(
							'type'    => 'string',
							'default' => '',
						),
						'starColor'           => array(
							'type'    => 'string',
							'default' => '',
						),
						'accent'              => array(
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
			$initial  = '';
			if ( isset( $attributes['gridInitialCount'] ) && '' !== (string) $attributes['gridInitialCount'] ) {
				$initial = (string) $attributes['gridInitialCount'];
			} elseif ( isset( $attributes['initialReviews'] ) && '' !== (string) $attributes['initialReviews'] ) {
				$initial = (string) $attributes['initialReviews'];
			}

			$show_write_mode = '';
			if ( isset( $attributes['showWriteReviewMode'] ) && '' !== trim( (string) $attributes['showWriteReviewMode'] ) ) {
				$show_write_mode = (string) $attributes['showWriteReviewMode'];
			} elseif ( isset( $attributes['showWriteReview'] ) && false === $attributes['showWriteReview'] ) {
				$show_write_mode = 'false';
			} elseif ( isset( $settings['default_show_write_review'] ) && '' !== trim( (string) $settings['default_show_write_review'] ) ) {
				$show_write_mode = (string) $settings['default_show_write_review'];
			}

			$args = array(
				'id'                => ! empty( $attributes['widgetId'] ) ? $attributes['widgetId'] : $settings['default_widget_id'],
				'render'            => ! empty( $attributes['render'] ) ? $attributes['render'] : $settings['default_render'],
				'layout'            => ! empty( $attributes['layout'] ) ? $attributes['layout'] : '',
				'theme'             => ! empty( $attributes['theme'] ) ? $attributes['theme'] : '',
				'card_style'        => ! empty( $attributes['cardStyle'] ) ? $attributes['cardStyle'] : '',
				'radius'            => ! empty( $attributes['radius'] ) ? $attributes['radius'] : '',
				'header'            => ! empty( $attributes['header'] ) ? $attributes['header'] : '',
				'date_format'       => ! empty( $attributes['dateFormat'] ) ? $attributes['dateFormat'] : '',
				'lang'              => ! empty( $attributes['language'] ) ? $attributes['language'] : '',
				'min_stars'         => ! empty( $attributes['minStars'] ) ? $attributes['minStars'] : '',
				'initial_reviews'   => $initial,
				'show_write_review' => $show_write_mode,
				'hide_textless'     => isset( $attributes['hideTextless'] ) ? (string) $attributes['hideTextless'] : '',
				'sort_by'           => ! empty( $attributes['sortBy'] ) ? (string) $attributes['sortBy'] : '',
				'include_keywords'  => ! empty( $attributes['includeKeywords'] ) ? (string) $attributes['includeKeywords'] : '',
				'exclude_keywords'  => ! empty( $attributes['excludeKeywords'] ) ? (string) $attributes['excludeKeywords'] : '',
				'position'          => ! empty( $attributes['floatingPosition'] ) ? (string) $attributes['floatingPosition'] : '',
				'badge_click'       => ! empty( $attributes['badgeClick'] ) ? (string) $attributes['badgeClick'] : '',
				'hide_mobile'       => isset( $attributes['hideMobile'] ) ? (string) $attributes['hideMobile'] : '',
				'font'              => ! empty( $attributes['font'] ) ? (string) $attributes['font'] : '',
				'title_size'        => ! empty( $attributes['titleSize'] ) ? (string) $attributes['titleSize'] : '',
				'body_size'         => ! empty( $attributes['bodySize'] ) ? (string) $attributes['bodySize'] : '',
				'card_bg'           => ! empty( $attributes['cardBg'] ) ? (string) $attributes['cardBg'] : '',
				'text_color'        => ! empty( $attributes['textColor'] ) ? (string) $attributes['textColor'] : '',
				'star_color'        => ! empty( $attributes['starColor'] ) ? (string) $attributes['starColor'] : '',
				'accent'            => ! empty( $attributes['accent'] ) ? $attributes['accent'] : '',
			);

			if ( class_exists( 'GMBSync_Shortcodes' ) ) {
				return GMBSync_Shortcodes::get_instance()->render_widget_shortcode( $args );
			}

			return GMBSync_Plugin::render_widget_container( $args );
		}
	}
}
