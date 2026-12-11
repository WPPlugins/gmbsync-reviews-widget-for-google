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
				'layout',
				array(
					'label'   => esc_html__( 'Layout', 'gmbsync-reviews-widget-for-google' ),
					'type'    => \Elementor\Controls_Manager::SELECT,
					'default' => '',
					'options' => array(
						''         => esc_html__( 'Use Default', 'gmbsync-reviews-widget-for-google' ),
						'carousel' => esc_html__( 'Carousel Slider', 'gmbsync-reviews-widget-for-google' ),
						'grid'     => esc_html__( 'Masonry Grid', 'gmbsync-reviews-widget-for-google' ),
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
					),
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
				'initial_reviews',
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

			echo wp_kses(
				GMBSync_Plugin::render_widget_container(
					array(
						'id'              => ! empty( $vals['widget_id'] ) ? $vals['widget_id'] : $settings['default_widget_id'],
						'layout'          => ! empty( $vals['layout'] ) ? $vals['layout'] : $settings['default_layout'],
						'theme'           => ! empty( $vals['theme'] ) ? $vals['theme'] : $settings['default_theme'],
						'min_stars'       => ! empty( $vals['min_stars'] ) ? $vals['min_stars'] : $settings['default_min_stars'],
						'initial_reviews' => isset( $vals['initial_reviews'] ) ? $vals['initial_reviews'] : '',
						'accent'          => ! empty( $vals['accent'] ) ? $vals['accent'] : $settings['default_accent_color'],
					)
				),
				GMBSync_Plugin::get_allowed_widget_html()
			);
		}
	}
}
