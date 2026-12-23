<?php
/**
 * Native Elementor Widget for GMBSync - Reviews Widget for Google.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( class_exists( '\Elementor\Widget_Base' ) && ! class_exists( 'GMBSync_Elementor_Widget' ) ) {

	/**
	 * GMBSync Elementor widget class.
	 */
	class GMBSync_Elementor_Widget extends \Elementor\Widget_Base {

		/**
		 * Widget slug.
		 *
		 * @return string
		 */
		public function get_name() {
			return 'gmbsync_reviews_widget';
		}

		/**
		 * Widget title.
		 *
		 * @return string
		 */
		public function get_title() {
			return esc_html__( 'GMBSync Reviews for Google', 'gmbsync-reviews-widget-for-google' );
		}

		/**
		 * Widget icon.
		 *
		 * @return string
		 */
		public function get_icon() {
			return 'eicon-star';
		}

		/**
		 * Widget categories.
		 *
		 * @return array
		 */
		public function get_categories() {
			return array( 'general' );
		}

		/**
		 * Widget keywords.
		 *
		 * @return array
		 */
		public function get_keywords() {
			return array( 'reviews', 'gmbsync', 'testimonials', 'rating', 'schema', 'google' );
		}

		/**
		 * Registers Elementor inspector controls.
		 */
		protected function register_controls() {
			$this->start_controls_section(
				'gmbsync_content_section',
				array(
					'label' => esc_html__( 'Reviews Widget Settings', 'gmbsync-reviews-widget-for-google' ),
					'tab'   => \Elementor\Controls_Manager::TAB_CONTENT,
				)
			);

			$this->add_control(
				'widget_id',
				array(
					'label'       => esc_html__( 'Widget ID Override', 'gmbsync-reviews-widget-for-google' ),
					'type'        => \Elementor\Controls_Manager::TEXT,
					'placeholder' => 'wdg_...',
					'description' => esc_html__( 'Leave blank to use your default Widget ID from Settings -> GMBSync Reviews.', 'gmbsync-reviews-widget-for-google' ),
				)
			);

			$this->add_control(
				'render',
				array(
					'label'   => esc_html__( 'Render Mode', 'gmbsync-reviews-widget-for-google' ),
					'type'    => \Elementor\Controls_Manager::SELECT,
					'default' => '',
					'options' => array(
						''    => esc_html__( 'Use Default', 'gmbsync-reviews-widget-for-google' ),
						'js'  => esc_html__( 'Client JS (<25KB, Live Interactive)', 'gmbsync-reviews-widget-for-google' ),
						'ssr' => esc_html__( 'Wave-1 SSR HTML (Zero-JS SEO)', 'gmbsync-reviews-widget-for-google' ),
					),
				)
			);

			$this->add_control(
				'layout',
				array(
					'label'   => esc_html__( 'Layout', 'gmbsync-reviews-widget-for-google' ),
					'type'    => \Elementor\Controls_Manager::SELECT,
					'default' => '',
					'options' => array(
						''         => esc_html__( 'Use Default', 'gmbsync-reviews-widget-for-google' ),
						'carousel' => esc_html__( 'Carousel Slider', 'gmbsync-reviews-widget-for-google' ),
						'grid'     => esc_html__( 'Responsive Grid', 'gmbsync-reviews-widget-for-google' ),
						'masonry'  => esc_html__( 'Masonry Wall', 'gmbsync-reviews-widget-for-google' ),
						'list'     => esc_html__( 'Vertical List', 'gmbsync-reviews-widget-for-google' ),
						'strip'    => esc_html__( 'Product Rating Strip', 'gmbsync-reviews-widget-for-google' ),
						'badge'    => esc_html__( 'Inline Trust Badge', 'gmbsync-reviews-widget-for-google' ),
					),
				)
			);

			$this->add_control(
				'theme',
				array(
					'label'   => esc_html__( 'Surface Theme', 'gmbsync-reviews-widget-for-google' ),
					'type'    => \Elementor\Controls_Manager::SELECT,
					'default' => '',
					'options' => array(
						''      => esc_html__( 'Use Default', 'gmbsync-reviews-widget-for-google' ),
						'light' => esc_html__( 'Light Mode', 'gmbsync-reviews-widget-for-google' ),
						'dark'  => esc_html__( 'Dark Mode', 'gmbsync-reviews-widget-for-google' ),
						'auto'  => esc_html__( 'Auto (System)', 'gmbsync-reviews-widget-for-google' ),
					),
				)
			);

			$this->add_control(
				'card_style',
				array(
					'label'   => esc_html__( 'Card Style', 'gmbsync-reviews-widget-for-google' ),
					'type'    => \Elementor\Controls_Manager::SELECT,
					'default' => '',
					'options' => array(
						''          => esc_html__( 'Use Default', 'gmbsync-reviews-widget-for-google' ),
						'default'   => esc_html__( 'Standard Card', 'gmbsync-reviews-widget-for-google' ),
						'editorial' => esc_html__( 'Editorial / Minimal', 'gmbsync-reviews-widget-for-google' ),
					),
				)
			);

			$this->add_control(
				'radius',
				array(
					'label'   => esc_html__( 'Corner Style', 'gmbsync-reviews-widget-for-google' ),
					'type'    => \Elementor\Controls_Manager::SELECT,
					'default' => '',
					'options' => array(
						''        => esc_html__( 'Use Default', 'gmbsync-reviews-widget-for-google' ),
						'rounded' => esc_html__( 'Rounded', 'gmbsync-reviews-widget-for-google' ),
						'soft'    => esc_html__( 'Soft', 'gmbsync-reviews-widget-for-google' ),
						'sharp'   => esc_html__( 'Sharp', 'gmbsync-reviews-widget-for-google' ),
					),
				)
			);

			$this->add_control(
				'header',
				array(
					'label'   => esc_html__( 'Summary Header', 'gmbsync-reviews-widget-for-google' ),
					'type'    => \Elementor\Controls_Manager::SELECT,
					'default' => '',
					'options' => array(
						''        => esc_html__( 'Use Default', 'gmbsync-reviews-widget-for-google' ),
						'full'    => esc_html__( 'Full Card', 'gmbsync-reviews-widget-for-google' ),
						'compact' => esc_html__( 'Minimal', 'gmbsync-reviews-widget-for-google' ),
						'hidden'  => esc_html__( 'Hidden', 'gmbsync-reviews-widget-for-google' ),
					),
				)
			);

			$this->add_control(
				'date_format',
				array(
					'label'   => esc_html__( 'Review Date Format', 'gmbsync-reviews-widget-for-google' ),
					'type'    => \Elementor\Controls_Manager::SELECT,
					'default' => '',
					'options' => array(
						''         => esc_html__( 'Use Default', 'gmbsync-reviews-widget-for-google' ),
						'relative' => esc_html__( 'Relative (e.g. 2 weeks ago)', 'gmbsync-reviews-widget-for-google' ),
						'exact'    => esc_html__( 'Exact Date', 'gmbsync-reviews-widget-for-google' ),
					),
				)
			);

			$lang_options = array_merge(
				array( '' => esc_html__( 'Use Default', 'gmbsync-reviews-widget-for-google' ) ),
				GMBSync_Plugin::get_supported_languages()
			);
			$this->add_control(
				'language',
				array(
					'label'   => esc_html__( 'Widget Language', 'gmbsync-reviews-widget-for-google' ),
					'type'    => \Elementor\Controls_Manager::SELECT,
					'default' => '',
					'options' => $lang_options,
				)
			);

			$this->add_control(
				'min_stars',
				array(
					'label'   => esc_html__( 'Minimum Star Rating', 'gmbsync-reviews-widget-for-google' ),
					'type'    => \Elementor\Controls_Manager::SELECT,
					'default' => '',
					'options' => array(
						''  => esc_html__( 'Use Default', 'gmbsync-reviews-widget-for-google' ),
						'5' => esc_html__( '5 Stars Only', 'gmbsync-reviews-widget-for-google' ),
						'4' => esc_html__( '4+ Stars', 'gmbsync-reviews-widget-for-google' ),
						'3' => esc_html__( '3+ Stars', 'gmbsync-reviews-widget-for-google' ),
						'1' => esc_html__( 'All Reviews', 'gmbsync-reviews-widget-for-google' ),
					),
				)
			);

			$this->add_control(
				'grid_initial_count',
				array(
					'label'   => esc_html__( 'Initial Grid Reviews (Load More)', 'gmbsync-reviews-widget-for-google' ),
					'type'    => \Elementor\Controls_Manager::SELECT,
					'default' => '',
					'options' => array(
						''  => esc_html__( 'Use Studio Default (6 desktop / 3 mobile)', 'gmbsync-reviews-widget-for-google' ),
						'3' => esc_html__( '3 Reviews', 'gmbsync-reviews-widget-for-google' ),
						'6' => esc_html__( '6 Reviews (3 on mobile)', 'gmbsync-reviews-widget-for-google' ),
						'9' => esc_html__( '9 Reviews (3 on mobile)', 'gmbsync-reviews-widget-for-google' ),
						'0' => esc_html__( 'Show All (No Load More)', 'gmbsync-reviews-widget-for-google' ),
					),
				)
			);

			$this->add_control(
				'show_write_review',
				array(
					'label'        => esc_html__( 'Show "Write a Review" Button', 'gmbsync-reviews-widget-for-google' ),
					'type'         => \Elementor\Controls_Manager::SWITCHER,
					'label_on'     => esc_html__( 'Show', 'gmbsync-reviews-widget-for-google' ),
					'label_off'    => esc_html__( 'Hide', 'gmbsync-reviews-widget-for-google' ),
					'return_value' => 'yes',
					'default'      => 'yes',
				)
			);

			$this->add_control(
				'accent',
				array(
					'label'       => esc_html__( 'Brand Accent Color', 'gmbsync-reviews-widget-for-google' ),
					'type'        => \Elementor\Controls_Manager::COLOR,
					'default'     => '',
					'description' => esc_html__( 'Optional hex override for CTA buttons and highlights.', 'gmbsync-reviews-widget-for-google' ),
				)
			);

			$this->end_controls_section();
		}

		/**
		 * Renders widget output on frontend & Elementor editor.
		 */
		protected function render() {
			$vals     = $this->get_settings_for_display();
			$settings = GMBSync_Plugin::get_settings();
			$initial  = '';
			if ( isset( $vals['grid_initial_count'] ) && '' !== (string) $vals['grid_initial_count'] ) {
				$initial = (string) $vals['grid_initial_count'];
			} elseif ( isset( $vals['initial_reviews'] ) && '' !== (string) $vals['initial_reviews'] ) {
				$initial = (string) $vals['initial_reviews'];
			}

			$render_mode = ! empty( $vals['render'] ) ? strtolower( (string) $vals['render'] ) : strtolower( (string) $settings['default_render'] );
			$args        = array(
				'id'                => ! empty( $vals['widget_id'] ) ? $vals['widget_id'] : $settings['default_widget_id'],
				'render'            => $render_mode,
				'layout'            => ! empty( $vals['layout'] ) ? $vals['layout'] : $settings['default_layout'],
				'theme'             => ! empty( $vals['theme'] ) ? $vals['theme'] : $settings['default_theme'],
				'card_style'        => ! empty( $vals['card_style'] ) ? $vals['card_style'] : $settings['default_card_style'],
				'radius'            => ! empty( $vals['radius'] ) ? $vals['radius'] : '',
				'header'            => ! empty( $vals['header'] ) ? $vals['header'] : '',
				'date_format'       => ! empty( $vals['date_format'] ) ? $vals['date_format'] : '',
				'lang'              => ! empty( $vals['language'] ) ? $vals['language'] : $settings['default_language'],
				'min_stars'         => ! empty( $vals['min_stars'] ) ? $vals['min_stars'] : $settings['default_min_stars'],
				'initial_reviews'   => $initial,
				'show_write_review' => ( isset( $vals['show_write_review'] ) && '' === (string) $vals['show_write_review'] ) ? 'false' : 'true',
				'accent'            => ! empty( $vals['accent'] ) ? $vals['accent'] : $settings['default_accent_color'],
			);

			if ( 'ssr' === $render_mode && class_exists( 'GMBSync_Shortcodes' ) ) {
				// Output from render_widget_shortcode('render' => 'ssr') is strictly escaped at every node/attribute.
				// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
				echo GMBSync_Shortcodes::get_instance()->render_widget_shortcode( $args );
				return;
			}

			echo wp_kses(
				GMBSync_Plugin::render_widget_container( $args ),
				GMBSync_Plugin::get_allowed_widget_html()
			);
		}
	}
}
