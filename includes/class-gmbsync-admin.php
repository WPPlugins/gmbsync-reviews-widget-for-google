<?php
/**
 * WordPress Admin Settings & Live Connection Verifier for GMBSync - Reviews Widget for Google.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'GMBSync_Admin' ) ) {

	/**
	 * Admin page and AJAX controller.
	 */
	class GMBSync_Admin {

		/**
		 * Singleton instance.
		 *
		 * @var GMBSync_Admin|null
		 */
		private static $instance = null;

		/**
		 * Returns singleton instance.
		 *
		 * @return GMBSync_Admin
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
			add_action( 'admin_menu', array( $this, 'register_menu' ) );
			add_action( 'admin_init', array( $this, 'register_settings' ) );
			add_action( 'admin_init', array( $this, 'handle_return_connect' ) );
			add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin_assets' ) );
			add_action( 'wp_ajax_gmbsync_verify_widget', array( $this, 'ajax_verify_widget' ) );
			add_action( 'wp_ajax_gmbsync_refresh_seo_cache', array( $this, 'ajax_refresh_seo_cache' ) );
		}

		/**
		 * Builds the 1-click GMBSync Dashboard connect URL with a cryptographic return nonce.
		 *
		 * @return string
		 */
		public function get_dashboard_connect_url() {
			return add_query_arg(
				array(
					'source'     => 'wp_plugin',
					'site_url'   => home_url( '/' ),
					'return_url' => admin_url( 'options-general.php?page=gmbsync-reviews-widget-for-google' ),
					'wp_nonce'   => wp_create_nonce( 'gmbsync_return_connect' ),
				),
				'https://gmbsync.com/dashboard/widgets'
			);
		}

		/**
		 * Handles 1-click return-trip widget connection from GMBSync Dashboard.
		 */
		public function handle_return_connect() {
			if ( ! is_admin() || ! current_user_can( 'manage_options' ) ) {
				return;
			}

			// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Nonce is verified immediately below before saving settings.
			$page = isset( $_GET['page'] ) ? sanitize_key( wp_unslash( $_GET['page'] ) ) : '';
			if ( 'gmbsync-reviews-widget-for-google' !== $page ) {
				return;
			}

			// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Nonce presence is checked here and verified below.
			if ( ! isset( $_GET['gmbsync_connect_widget'], $_GET['gmbsync_nonce'] ) ) {
				return;
			}

			$nonce = sanitize_text_field( wp_unslash( $_GET['gmbsync_nonce'] ) );
			if ( ! wp_verify_nonce( $nonce, 'gmbsync_return_connect' ) ) {
				wp_safe_redirect(
					add_query_arg(
						array(
							'page'                  => 'gmbsync-reviews-widget-for-google',
							'gmbsync_connect_error' => 'nonce',
						),
						admin_url( 'options-general.php' )
					)
				);
				exit;
			}

			$widget_id = GMBSync_Plugin::sanitize_identifier( sanitize_text_field( wp_unslash( $_GET['gmbsync_connect_widget'] ) ) );
			if ( empty( $widget_id ) ) {
				return;
			}

			$location_id = isset( $_GET['gmbsync_connect_location'] )
				? GMBSync_Plugin::sanitize_identifier( sanitize_text_field( wp_unslash( $_GET['gmbsync_connect_location'] ) ) )
				: '';

			$settings                      = GMBSync_Plugin::get_settings();
			$old_widget_id                 = isset( $settings['default_widget_id'] ) ? GMBSync_Plugin::sanitize_identifier( $settings['default_widget_id'] ) : '';
			$settings['default_widget_id'] = $widget_id;
			if ( ! empty( $location_id ) ) {
				$settings['default_location_id'] = $location_id;
			}

			update_option( 'gmbsync_settings', $settings );

			if ( class_exists( 'GMBSync_SEO' ) ) {
				if ( ! empty( $old_widget_id ) && $old_widget_id !== $widget_id ) {
					GMBSync_SEO::clear_cache( $old_widget_id );
				}
				GMBSync_SEO::clear_cache( $widget_id );
				GMBSync_SEO::get_instance()->get_widget_summary( $widget_id, true );
			}

			wp_safe_redirect(
				add_query_arg(
					array(
						'page'              => 'gmbsync-reviews-widget-for-google',
						'gmbsync_connected' => '1',
					),
					admin_url( 'options-general.php' )
				)
			);
			exit;
		}

		/**
		 * Registers Settings -> GMBSync Reviews submenu.
		 */
		public function register_menu() {
			add_options_page(
				esc_html__( 'GMBSync - Reviews Widget for Google', 'gmbsync-reviews-widget-for-google' ),
				esc_html__( 'GMBSync Reviews', 'gmbsync-reviews-widget-for-google' ),
				'manage_options',
				'gmbsync-reviews-widget-for-google',
				array( $this, 'render_settings_page' )
			);
		}

		/**
		 * Registers settings with strict sanitization callback.
		 */
		public function register_settings() {
			register_setting(
				'gmbsync_settings_group',
				'gmbsync_settings',
				array(
					'type'              => 'array',
					'sanitize_callback' => array( $this, 'sanitize_settings' ),
					'default'           => GMBSync_Plugin::get_default_settings(),
				)
			);
		}

		/**
		 * Sanitizes all settings prior to saving in wp_options.
		 *
		 * @param array $input Raw form input.
		 * @return array
		 */
		public function sanitize_settings( $input ) {
			if ( ! is_array( $input ) ) {
				return GMBSync_Plugin::get_settings();
			}

			$allowed_renders     = array( 'js', 'ssr' );
			$allowed_layouts     = array( '', 'carousel', 'grid', 'masonry', 'list', 'ticker', 'strip', 'badge' );
			$allowed_themes      = array( '', 'light', 'dark', 'auto' );
			$allowed_card_styles = array( '', 'default', 'editorial' );
			$allowed_langs       = array_merge( array( '' ), array_keys( GMBSync_Plugin::get_supported_languages() ) );
			$allowed_stars       = array( '', '1', '2', '3', '4', '5' );
			$allowed_grid_init   = array( '', '0', '3', '6', '9' );
			$allowed_pos         = array( '', 'bottom-left', 'bottom-right', 'inline' );
			$allowed_woo_lay     = array( 'strip', 'carousel', 'badge' );
			$allowed_woo_hook    = class_exists( 'GMBSync_WooCommerce' ) ? GMBSync_WooCommerce::$allowed_hooks : array( 'woocommerce_after_add_to_cart_form' );

			$widget_id    = isset( $input['default_widget_id'] ) ? GMBSync_Plugin::sanitize_identifier( $input['default_widget_id'] ) : '';
			$loc_id       = isset( $input['default_location_id'] ) ? GMBSync_Plugin::sanitize_identifier( $input['default_location_id'] ) : '';
			$render_mode  = isset( $input['default_render'] ) && in_array( $input['default_render'], $allowed_renders, true ) ? $input['default_render'] : 'js';
			$layout_raw   = isset( $input['default_layout'] ) ? strtolower( trim( (string) $input['default_layout'] ) ) : '';
			$layout       = in_array( $layout_raw, $allowed_layouts, true ) ? $layout_raw : '';
			$theme_raw    = isset( $input['default_theme'] ) ? strtolower( trim( (string) $input['default_theme'] ) ) : '';
			$theme        = in_array( $theme_raw, $allowed_themes, true ) ? $theme_raw : '';
			$card_raw     = isset( $input['default_card_style'] ) ? strtolower( trim( (string) $input['default_card_style'] ) ) : '';
			$card_style   = in_array( $card_raw, $allowed_card_styles, true ) ? $card_raw : '';
			$lang_raw     = isset( $input['default_language'] ) ? trim( (string) $input['default_language'] ) : '';
			$language     = in_array( $lang_raw, $allowed_langs, true ) ? $lang_raw : '';
			$stars_raw    = isset( $input['default_min_stars'] ) ? trim( (string) $input['default_min_stars'] ) : '';
			$min_stars    = in_array( $stars_raw, $allowed_stars, true ) ? $stars_raw : '';
			$grid_raw     = isset( $input['default_grid_initial'] ) ? trim( (string) $input['default_grid_initial'] ) : '';
			$grid_initial = in_array( $grid_raw, $allowed_grid_init, true ) ? $grid_raw : '';
			$accent       = isset( $input['default_accent_color'] ) ? GMBSync_Plugin::sanitize_hex( $input['default_accent_color'] ) : '';
			$pos_raw      = isset( $input['floating_position'] ) ? strtolower( trim( (string) $input['floating_position'] ) ) : '';
			$pos          = in_array( $pos_raw, $allowed_pos, true ) ? $pos_raw : '';
			$woo_hook     = isset( $input['woo_hook'] ) && in_array( $input['woo_hook'], $allowed_woo_hook, true ) ? $input['woo_hook'] : 'woocommerce_after_add_to_cart_form';
			$woo_lay      = isset( $input['woo_layout'] ) && in_array( $input['woo_layout'], $allowed_woo_lay, true ) ? $input['woo_layout'] : 'strip';

			$raw_swr = isset( $input['default_show_write_review'] ) ? strtolower( trim( (string) $input['default_show_write_review'] ) ) : '';
			if ( in_array( $raw_swr, array( '1', 'true', 'yes' ), true ) ) {
				$show_write_review = '1';
			} elseif ( in_array( $raw_swr, array( '0', 'false', 'no' ), true ) ) {
				$show_write_review = '0';
			} else {
				$show_write_review = '';
			}

			$old = GMBSync_Plugin::get_settings();
			if ( ! empty( $old['default_widget_id'] ) && $old['default_widget_id'] !== $widget_id && class_exists( 'GMBSync_SEO' ) ) {
				GMBSync_SEO::clear_cache( $old['default_widget_id'] );
			}
			if ( ! empty( $widget_id ) && class_exists( 'GMBSync_SEO' ) ) {
				GMBSync_SEO::clear_cache( $widget_id );
			}

			return array(
				'default_widget_id'         => $widget_id,
				'default_location_id'       => $loc_id,
				'default_render'            => $render_mode,
				'default_layout'            => $layout,
				'default_theme'             => $theme,
				'default_card_style'        => $card_style,
				'default_language'          => $language,
				'default_min_stars'         => $min_stars,
				'default_grid_initial'      => $grid_initial,
				'default_show_write_review' => $show_write_review,
				'default_accent_color'      => $accent,
				'default_hide_textless'     => isset( $old['default_hide_textless'] ) ? (string) $old['default_hide_textless'] : '',
				'default_sort_by'           => isset( $old['default_sort_by'] ) ? (string) $old['default_sort_by'] : '',
				'default_include_keywords'  => isset( $old['default_include_keywords'] ) ? (string) $old['default_include_keywords'] : '',
				'default_exclude_keywords'  => isset( $old['default_exclude_keywords'] ) ? (string) $old['default_exclude_keywords'] : '',
				'default_badge_click'       => isset( $old['default_badge_click'] ) ? (string) $old['default_badge_click'] : '',
				'default_hide_mobile'       => isset( $old['default_hide_mobile'] ) ? (string) $old['default_hide_mobile'] : '',
				'enable_floating_badge'     => ! empty( $input['enable_floating_badge'] ) ? 1 : 0,
				'floating_position'         => $pos,
				'enable_ssr_schema'         => ! empty( $input['enable_ssr_schema'] ) ? 1 : 0,
				'show_credit_link'          => ! empty( $input['show_credit_link'] ) ? 1 : 0,
				'enable_woo_strip'          => ! empty( $input['enable_woo_strip'] ) ? 1 : 0,
				'woo_hook'                  => $woo_hook,
				'woo_layout'                => $woo_lay,
			);
		}

		/**
		 * Enqueues admin CSS and JS strictly on the GMBSync settings screen.
		 *
		 * @param string $hook_suffix Current admin page hook.
		 */
		public function enqueue_admin_assets( $hook_suffix ) {
			if ( 'settings_page_gmbsync-reviews-widget-for-google' !== $hook_suffix ) {
				return;
			}

			wp_enqueue_style(
				'gmbsync-admin-css',
				GMBSYNC_PLUGIN_URL . 'assets/css/admin.css',
				array(),
				GMBSYNC_VERSION
			);

			$suffix = class_exists( 'GMBSync_Plugin' ) ? GMBSync_Plugin::get_asset_suffix() : '.min';
			wp_enqueue_script(
				'gmbsync-admin-widget',
				GMBSYNC_PLUGIN_URL . 'assets/js/widget' . $suffix . '.js',
				array(),
				GMBSYNC_VERSION,
				true
			);
			wp_add_inline_script(
				'gmbsync-admin-widget',
				'window.GMBSyncWidgetCss=' . wp_json_encode( GMBSYNC_PLUGIN_URL . 'assets/css/widget' . $suffix . '.css?ver=' . rawurlencode( GMBSYNC_VERSION ) ) . ';',
				'before'
			);

			wp_enqueue_script(
				'gmbsync-admin-js',
				GMBSYNC_PLUGIN_URL . 'assets/js/admin.js',
				array( 'gmbsync-admin-widget' ),
				GMBSYNC_VERSION,
				true
			);

			wp_localize_script(
				'gmbsync-admin-js',
				'gmbsyncAdminData',
				array(
					'ajaxUrl' => admin_url( 'admin-ajax.php' ),
					'nonce'   => wp_create_nonce( 'gmbsync_admin_nonce' ),
					'i18n'    => array(
						'copied'          => __( 'Copied', 'gmbsync-reviews-widget-for-google' ),
						'enterWidgetId'   => __( 'Enter a Widget ID (wdg_...) first.', 'gmbsync-reviews-widget-for-google' ),
						'verifying'       => __( 'Verifying...', 'gmbsync-reviews-widget-for-google' ),
						'verifyFailed'    => __( 'Verification failed.', 'gmbsync-reviews-widget-for-google' ),
						'networkError'    => __( 'Network error while verifying widget ID.', 'gmbsync-reviews-widget-for-google' ),
						'refreshing'      => __( 'Refreshing...', 'gmbsync-reviews-widget-for-google' ),
						'seoUpdated'      => __( 'SEO Cache Updated', 'gmbsync-reviews-widget-for-google' ),
						'refreshFailed'   => __( 'Refresh Failed', 'gmbsync-reviews-widget-for-google' ),
						'livePreview'     => __( 'Live preview for your Widget ID', 'gmbsync-reviews-widget-for-google' ),
						'samplePreview'   => __( 'Sample preview (enter your Widget ID to preview live reviews)', 'gmbsync-reviews-widget-for-google' ),
						'invitePreview'   => __( 'Review Shield invites embed https://gmbsync.com/review on the frontend.', 'gmbsync-reviews-widget-for-google' ),
						/* translators: 1: business name, 2: average rating, 3: review count */
						'verifiedSummary' => __( 'Verified: %1$s (%2$s/5 across %3$s Google reviews). Save Settings to activate.', 'gmbsync-reviews-widget-for-google' ),
					),
				)
			);
		}

		/**
		 * Server-side AJAX handler to verify a Widget ID via wp_remote_get().
		 */
		public function ajax_verify_widget() {
			check_ajax_referer( 'gmbsync_admin_nonce', 'nonce' );
			if ( ! current_user_can( 'manage_options' ) ) {
				wp_send_json_error( array( 'message' => __( 'Insufficient permissions.', 'gmbsync-reviews-widget-for-google' ) ), 403 );
			}

			$raw_id    = isset( $_POST['widget_id'] ) ? sanitize_text_field( wp_unslash( $_POST['widget_id'] ) ) : '';
			$widget_id = GMBSync_Plugin::sanitize_identifier( $raw_id );
			if ( empty( $widget_id ) ) {
				wp_send_json_error( array( 'message' => __( 'Please enter a valid GMBSync Widget ID.', 'gmbsync-reviews-widget-for-google' ) ), 400 );
			}

			$summary = GMBSync_SEO::get_instance()->get_widget_summary( $widget_id, true );
			if ( ! is_array( $summary ) ) {
				wp_send_json_error( array( 'message' => __( 'Widget ID not found or API temporarily unreachable. Confirm your ID in GMBSync Dashboard -> Widgets.', 'gmbsync-reviews-widget-for-google' ) ), 404 );
			}

			wp_send_json_success(
				array(
					'business_name'  => $summary['business_name'],
					'average_rating' => $summary['average_rating'],
					'total_reviews'  => $summary['total_reviews'],
					'cached_at'      => $summary['cached_at'],
				)
			);
		}

		/**
		 * Server-side AJAX handler to refresh the cached Wave-1 SEO JSON-LD transient.
		 */
		public function ajax_refresh_seo_cache() {
			check_ajax_referer( 'gmbsync_admin_nonce', 'nonce' );
			if ( ! current_user_can( 'manage_options' ) ) {
				wp_send_json_error( array( 'message' => __( 'Insufficient permissions.', 'gmbsync-reviews-widget-for-google' ) ), 403 );
			}

			$settings  = GMBSync_Plugin::get_settings();
			$widget_id = GMBSync_Plugin::sanitize_identifier( $settings['default_widget_id'] );
			if ( empty( $widget_id ) ) {
				wp_send_json_error( array( 'message' => __( 'Save a Widget ID first before refreshing SEO cache.', 'gmbsync-reviews-widget-for-google' ) ), 400 );
			}

			$summary = GMBSync_SEO::get_instance()->get_widget_summary( $widget_id, true );
			if ( ! is_array( $summary ) ) {
				wp_send_json_error( array( 'message' => __( 'Could not refresh SEO summary from api.gmbsync.com.', 'gmbsync-reviews-widget-for-google' ) ), 502 );
			}

			wp_send_json_success(
				array(
					'business_name'  => $summary['business_name'],
					'average_rating' => $summary['average_rating'],
					'total_reviews'  => $summary['total_reviews'],
					'cached_at'      => $summary['cached_at'],
				)
			);
		}

		/**
		 * Renders Settings -> GMBSync Reviews admin screen.
		 */
		public function render_settings_page() {
			if ( ! current_user_can( 'manage_options' ) ) {
				return;
			}

			$s                = GMBSync_Plugin::get_settings();
			$is_connected     = ! empty( $s['default_widget_id'] );
			$woo_active       = class_exists( 'WooCommerce' );
			$cached_seo       = $is_connected ? get_transient( GMBSync_SEO::get_transient_key( $s['default_widget_id'] ) ) : false;
			$status_class     = $is_connected ? 'gmbsync-status-connected' : 'gmbsync-status-pending';
			$dot_class        = $is_connected ? 'gmbsync-pulse-green' : 'gmbsync-pulse-amber';
			$connect_url      = $this->get_dashboard_connect_url();
			// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only display flags set after nonce-verified wp_safe_redirect.
			$connected_notice = isset( $_GET['gmbsync_connected'] ) ? sanitize_key( wp_unslash( $_GET['gmbsync_connected'] ) ) : '';
			// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only display flags set after nonce-verified wp_safe_redirect.
			$connect_error    = isset( $_GET['gmbsync_connect_error'] ) ? sanitize_key( wp_unslash( $_GET['gmbsync_connect_error'] ) ) : '';
			?>
			<div class="wrap gmbsync-admin-wrap">
				<?php if ( '1' === $connected_notice ) : ?>
					<div class="notice notice-success is-dismissible">
						<p>
							<strong><?php esc_html_e( 'GMBSync connected!', 'gmbsync-reviews-widget-for-google' ); ?></strong>
							<?php esc_html_e( 'Your Widget ID has been saved and Wave-1 SSR Rich Snippet schema is active.', 'gmbsync-reviews-widget-for-google' ); ?>
						</p>
					</div>
				<?php elseif ( 'nonce' === $connect_error ) : ?>
					<div class="notice notice-warning is-dismissible">
						<p>
							<strong><?php esc_html_e( 'Connection security token expired.', 'gmbsync-reviews-widget-for-google' ); ?></strong>
							<?php esc_html_e( 'Please click "Connect Google Reviews Free" again to start a fresh connection session.', 'gmbsync-reviews-widget-for-google' ); ?>
						</p>
					</div>
				<?php endif; ?>
				<div class="gmbsync-header">
					<div class="gmbsync-header-left">
						<div class="gmbsync-logo-mark" aria-hidden="true">
							<svg width="36" height="36" viewBox="0 0 64 64" fill="none">
								<path d="M5.22 25.32 A27.6 27.6 0 0 1 51.85 12.83 L54.03 9.61 L54.42 23.25 L43.1 20.17 L46.39 18.11 A20 20 0 0 0 12.59 27.16 A3.8 3.8 0 1 1 5.22 25.32Z" fill="#3B82F6"/>
								<path d="M58.78 38.68 A27.6 27.6 0 0 1 12.15 51.17 L9.97 54.39 L9.58 40.75 L20.9 43.83 L17.61 45.89 A20 20 0 0 0 51.41 36.84 A3.8 3.8 0 1 1 58.78 38.68Z" fill="#10B981"/>
								<path d="M31.45 19.34Q32 18 32.55 19.34L35.29 25.92Q35.7 26.9 36.76 26.98L43.87 27.55Q45.31 27.67 44.21 28.61L38.8 33.26Q37.99 33.95 38.24 34.98L39.89 41.92Q40.23 43.33 39 42.58L32.91 38.85Q32 38.3 31.09 38.85L25 42.58Q23.77 43.33 24.11 41.92L25.76 34.98Q26.01 33.95 25.2 33.26L19.79 28.61Q18.69 27.67 20.13 27.55L27.24 26.98Q28.3 26.9 28.71 25.92Z" fill="#F59E0B"/>
							</svg>
						</div>
						<div>
							<h1>
								<?php esc_html_e( 'GMBSync - Reviews Widget for Google', 'gmbsync-reviews-widget-for-google' ); ?>
								<span class="gmbsync-badge-ver"><?php echo esc_html( 'v' . GMBSYNC_VERSION ); ?></span>
							</h1>
							<p class="gmbsync-subtitle"><?php esc_html_e( 'Sub-25KB local zero-CLS widgets, Wave-1 SSR AggregateRating JSON-LD, Gutenberg, Elementor & WooCommerce.', 'gmbsync-reviews-widget-for-google' ); ?></p>
						</div>
					</div>
					<div>
						<a href="<?php echo esc_url( $connect_url ); ?>" target="_blank" rel="noopener noreferrer" class="gmbsync-btn gmbsync-btn-primary">
							<?php esc_html_e( 'Open GMBSync Dashboard', 'gmbsync-reviews-widget-for-google' ); ?>
						</a>
					</div>
				</div>

				<div id="gmbsync-status-live" class="screen-reader-text" role="status" aria-live="polite" aria-atomic="true"></div>
				<div class="gmbsync-status-card <?php echo esc_attr( $status_class ); ?>">
					<span class="gmbsync-pulse-dot <?php echo esc_attr( $dot_class ); ?>" aria-hidden="true"></span>
					<div class="gmbsync-status-text">
						<?php if ( $is_connected ) : ?>
							<strong><?php esc_html_e( 'Connected to GMBSync API', 'gmbsync-reviews-widget-for-google' ); ?></strong>
							<span>
								<?php esc_html_e( 'Active Widget ID:', 'gmbsync-reviews-widget-for-google' ); ?>
								<code><?php echo esc_html( $s['default_widget_id'] ); ?></code>
								<?php if ( is_array( $cached_seo ) && ! empty( $cached_seo['business_name'] ) ) : ?>
									&mdash;
									<?php
									echo esc_html(
										sprintf(
											/* translators: 1: business name, 2: rating, 3: review count */
											__( '%1$s (%2$s/5 from %3$d Google reviews cached for Wave-1 SEO)', 'gmbsync-reviews-widget-for-google' ),
											$cached_seo['business_name'],
											number_format( (float) $cached_seo['average_rating'], 1 ),
											(int) $cached_seo['total_reviews']
										)
									);
									?>
								<?php endif; ?>
							</span>
						<?php else : ?>
							<strong><?php esc_html_e( 'Finish 30-Second Setup', 'gmbsync-reviews-widget-for-google' ); ?></strong>
							<span><?php esc_html_e( 'Connect your Google Business Profile at gmbsync.com in 1 click or paste your Widget ID below.', 'gmbsync-reviews-widget-for-google' ); ?></span>
						<?php endif; ?>
					</div>
					<?php if ( $is_connected ) : ?>
						<button type="button" id="gmbsync-refresh-seo-btn" class="gmbsync-btn gmbsync-btn-secondary">
							<?php esc_html_e( 'Refresh SEO Cache', 'gmbsync-reviews-widget-for-google' ); ?>
						</button>
					<?php else : ?>
						<a href="<?php echo esc_url( $connect_url ); ?>" target="_blank" rel="noopener noreferrer" class="gmbsync-btn gmbsync-btn-primary">
							<?php esc_html_e( 'Connect Google Reviews Free', 'gmbsync-reviews-widget-for-google' ); ?>
						</a>
					<?php endif; ?>
				</div>

				<div class="gmbsync-grid">
					<div>
						<form method="post" action="options.php" class="gmbsync-card">
							<?php settings_fields( 'gmbsync_settings_group' ); ?>

							<div class="gmbsync-card-section">
								<div class="gmbsync-section-title">
									<span class="gmbsync-step-badge" aria-hidden="true">1</span>
									<div>
										<h2><?php esc_html_e( 'Connect Your GMBSync Widget', 'gmbsync-reviews-widget-for-google' ); ?></h2>
										<p class="description"><?php esc_html_e( 'Copy your Widget ID (wdg_...) from GMBSync Dashboard -> Widgets. No Google Maps API key or billing card is needed.', 'gmbsync-reviews-widget-for-google' ); ?></p>
									</div>
								</div>

								<div class="gmbsync-field-group">
									<label for="gmbsync_default_widget_id">
										<?php esc_html_e( 'Default Widget ID', 'gmbsync-reviews-widget-for-google' ); ?> <span class="gmbsync-required" aria-hidden="true">*</span>
									</label>
									<div class="gmbsync-input-wrap">
										<input type="text" id="gmbsync_default_widget_id" name="gmbsync_settings[default_widget_id]" value="<?php echo esc_attr( $s['default_widget_id'] ); ?>" placeholder="wdg_..." autocomplete="off" aria-required="true" aria-describedby="gmbsync-verify-result">
										<button type="button" id="gmbsync-verify-btn" class="gmbsync-btn gmbsync-btn-secondary">
											<?php esc_html_e( 'Verify Connection', 'gmbsync-reviews-widget-for-google' ); ?>
										</button>
									</div>
									<div id="gmbsync-verify-result" class="gmbsync-verify-result" role="status" aria-live="polite" aria-atomic="true"></div>
								</div>

								<div class="gmbsync-field-group">
									<label for="gmbsync_default_location_id">
										<?php esc_html_e( 'Default Location ID (Optional - for Review Shield QR / [gmbsync_invite])', 'gmbsync-reviews-widget-for-google' ); ?>
									</label>
									<input type="text" id="gmbsync_default_location_id" name="gmbsync_settings[default_location_id]" value="<?php echo esc_attr( $s['default_location_id'] ); ?>" placeholder="loc_..." autocomplete="off">
								</div>
							</div>

							<div class="gmbsync-card-section">
								<div class="gmbsync-section-title">
									<span class="gmbsync-step-badge" aria-hidden="true">2</span>
									<div>
										<h2><?php esc_html_e( 'Default Appearance & Rich Snippet SEO', 'gmbsync-reviews-widget-for-google' ); ?></h2>
										<p class="description"><?php esc_html_e( 'Leave any option set to "Use Studio Default" to inherit your live Widget Studio settings automatically.', 'gmbsync-reviews-widget-for-google' ); ?></p>
									</div>
								</div>

								<div class="gmbsync-two-col">
									<div class="gmbsync-field-group">
										<label id="gmbsync_default_layout_label" for="gmbsync_default_layout_trigger"><?php esc_html_e( 'Default Layout', 'gmbsync-reviews-widget-for-google' ); ?></label>
										<?php
										$this->render_custom_listbox(
											'gmbsync_default_layout',
											'gmbsync_settings[default_layout]',
											$s['default_layout'],
											array(
												''         => __( 'Use Studio Default', 'gmbsync-reviews-widget-for-google' ),
												'carousel' => __( 'Carousel Slider', 'gmbsync-reviews-widget-for-google' ),
												'grid'     => __( 'Responsive Review Grid', 'gmbsync-reviews-widget-for-google' ),
												'masonry'  => __( 'Masonry Wall', 'gmbsync-reviews-widget-for-google' ),
												'list'     => __( 'Vertical List', 'gmbsync-reviews-widget-for-google' ),
												'ticker'   => __( 'Scrolling Ticker', 'gmbsync-reviews-widget-for-google' ),
												'strip'    => __( 'Compact Rating Strip', 'gmbsync-reviews-widget-for-google' ),
												'badge'    => __( 'Inline Trust Badge', 'gmbsync-reviews-widget-for-google' ),
											)
										);
										?>
									</div>

									<div class="gmbsync-field-group">
										<label id="gmbsync_default_theme_label" for="gmbsync_default_theme_trigger"><?php esc_html_e( 'Surface Theme', 'gmbsync-reviews-widget-for-google' ); ?></label>
										<?php
										$this->render_custom_listbox(
											'gmbsync_default_theme',
											'gmbsync_settings[default_theme]',
											$s['default_theme'],
											array(
												''      => __( 'Use Studio Default', 'gmbsync-reviews-widget-for-google' ),
												'light' => __( 'Light Mode', 'gmbsync-reviews-widget-for-google' ),
												'dark'  => __( 'Dark Mode', 'gmbsync-reviews-widget-for-google' ),
												'auto'  => __( 'Auto (System Preference)', 'gmbsync-reviews-widget-for-google' ),
											)
										);
										?>
									</div>

									<div class="gmbsync-field-group">
										<label id="gmbsync_default_min_stars_label" for="gmbsync_default_min_stars_trigger"><?php esc_html_e( 'Minimum Star Rating', 'gmbsync-reviews-widget-for-google' ); ?></label>
										<?php
										$this->render_custom_listbox(
											'gmbsync_default_min_stars',
											'gmbsync_settings[default_min_stars]',
											$s['default_min_stars'],
											array(
												''  => __( 'Use Studio Default', 'gmbsync-reviews-widget-for-google' ),
												'5' => __( '5 Stars Only', 'gmbsync-reviews-widget-for-google' ),
												'4' => __( '4+ Stars (Recommended)', 'gmbsync-reviews-widget-for-google' ),
												'3' => __( '3+ Stars', 'gmbsync-reviews-widget-for-google' ),
												'1' => __( 'All Reviews (1-5)', 'gmbsync-reviews-widget-for-google' ),
											)
										);
										?>
									</div>

									<div class="gmbsync-field-group">
										<label for="gmbsync_default_accent_color"><?php esc_html_e( 'Brand Accent Hex', 'gmbsync-reviews-widget-for-google' ); ?></label>
										<input type="text" id="gmbsync_default_accent_color" name="gmbsync_settings[default_accent_color]" value="<?php echo esc_attr( $s['default_accent_color'] ); ?>" placeholder="#2563eb" aria-describedby="gmbsync_default_accent_help">
										<small id="gmbsync_default_accent_help" class="description"><?php esc_html_e( 'Leave blank to inherit your Widget Studio accent color.', 'gmbsync-reviews-widget-for-google' ); ?></small>
									</div>

									<div class="gmbsync-field-group">
										<label id="gmbsync_default_render_label" for="gmbsync_default_render_trigger"><?php esc_html_e( 'Render Mode', 'gmbsync-reviews-widget-for-google' ); ?></label>
										<?php
										$this->render_custom_listbox(
											'gmbsync_default_render',
											'gmbsync_settings[default_render]',
											$s['default_render'],
											array(
												'js'  => __( 'Client JS (<25KB, Live Interactive)', 'gmbsync-reviews-widget-for-google' ),
												'ssr' => __( 'Wave-1 SSR HTML (Zero-JS SEO)', 'gmbsync-reviews-widget-for-google' ),
											)
										);
										?>
									</div>

									<div class="gmbsync-field-group">
										<label id="gmbsync_default_card_style_label" for="gmbsync_default_card_style_trigger"><?php esc_html_e( 'Card Style', 'gmbsync-reviews-widget-for-google' ); ?></label>
										<?php
										$this->render_custom_listbox(
											'gmbsync_default_card_style',
											'gmbsync_settings[default_card_style]',
											$s['default_card_style'],
											array(
												''          => __( 'Use Studio Default', 'gmbsync-reviews-widget-for-google' ),
												'default'   => __( 'Standard Card', 'gmbsync-reviews-widget-for-google' ),
												'editorial' => __( 'Editorial / Minimal', 'gmbsync-reviews-widget-for-google' ),
											)
										);
										?>
									</div>

									<div class="gmbsync-field-group">
										<label id="gmbsync_default_language_label" for="gmbsync_default_language_trigger"><?php esc_html_e( 'Widget Language', 'gmbsync-reviews-widget-for-google' ); ?></label>
										<?php
										$this->render_custom_listbox(
											'gmbsync_default_language',
											'gmbsync_settings[default_language]',
											$s['default_language'],
											array_merge(
												array( '' => __( 'Use Studio Default', 'gmbsync-reviews-widget-for-google' ) ),
												GMBSync_Plugin::get_supported_languages()
											)
										);
										?>
									</div>

									<div class="gmbsync-field-group">
										<label id="gmbsync_default_grid_initial_label" for="gmbsync_default_grid_initial_trigger"><?php esc_html_e( 'Initial Grid Reviews (Load More)', 'gmbsync-reviews-widget-for-google' ); ?></label>
										<?php
										$this->render_custom_listbox(
											'gmbsync_default_grid_initial',
											'gmbsync_settings[default_grid_initial]',
											$s['default_grid_initial'],
											array(
												''  => __( 'Use Studio Default', 'gmbsync-reviews-widget-for-google' ),
												'6' => __( '6 Reviews (3 on mobile)', 'gmbsync-reviews-widget-for-google' ),
												'3' => __( '3 Reviews', 'gmbsync-reviews-widget-for-google' ),
												'9' => __( '9 Reviews (3 on mobile)', 'gmbsync-reviews-widget-for-google' ),
												'0' => __( 'Show All (No Load More)', 'gmbsync-reviews-widget-for-google' ),
											)
										);
										?>
									</div>
								</div>

								<div class="gmbsync-field-group" style="margin-top:4px;">
									<label id="gmbsync_default_show_write_review_label" for="gmbsync_default_show_write_review_trigger"><?php esc_html_e( '"Write a Review" Button in Widget Header', 'gmbsync-reviews-widget-for-google' ); ?></label>
									<?php
									$this->render_custom_listbox(
										'gmbsync_default_show_write_review',
										'gmbsync_settings[default_show_write_review]',
										isset( $s['default_show_write_review'] ) ? (string) $s['default_show_write_review'] : '',
										array(
											''  => __( 'Use Studio Default', 'gmbsync-reviews-widget-for-google' ),
											'1' => __( 'Always Show', 'gmbsync-reviews-widget-for-google' ),
											'0' => __( 'Hide', 'gmbsync-reviews-widget-for-google' ),
										)
									);
									?>
									<small class="description"><?php esc_html_e( 'Displays a direct outbound link to your Google review composer when using Full or Minimal summary headers.', 'gmbsync-reviews-widget-for-google' ); ?></small>
								</div>

								<label class="gmbsync-checkbox-row">
									<input type="checkbox" name="gmbsync_settings[enable_ssr_schema]" value="1" <?php checked( $s['enable_ssr_schema'], 1 ); ?>>
									<span>
										<strong><?php esc_html_e( 'Server-Rendered AggregateRating JSON-LD (Wave-1 SEO & AI Search)', 'gmbsync-reviews-widget-for-google' ); ?></strong><br>
										<small><?php esc_html_e( 'Outputs deduplicated LocalBusiness + AggregateRating schema directly in initial HTML using a 6-hour transient cache so search engines index your star score without JavaScript.', 'gmbsync-reviews-widget-for-google' ); ?></small>
									</span>
								</label>

								<label class="gmbsync-checkbox-row">
									<input type="checkbox" name="gmbsync_settings[enable_floating_badge]" value="1" <?php checked( $s['enable_floating_badge'], 1 ); ?>>
									<span>
										<strong><?php esc_html_e( 'Enable Sitewide Floating Corner Trust Badge', 'gmbsync-reviews-widget-for-google' ); ?></strong><br>
										<small><?php esc_html_e( 'Displays a non-intrusive floating star badge that opens your verified review drawer on click.', 'gmbsync-reviews-widget-for-google' ); ?></small>
									</span>
								</label>

								<div class="gmbsync-field-group" style="margin-top:12px;">
									<label id="gmbsync_floating_position_label" for="gmbsync_floating_position_trigger"><?php esc_html_e( 'Floating Badge Corner', 'gmbsync-reviews-widget-for-google' ); ?></label>
									<?php
									$this->render_custom_listbox(
										'gmbsync_floating_position',
										'gmbsync_settings[floating_position]',
										$s['floating_position'],
										array(
											''             => __( 'Use Studio Default (Bottom Left)', 'gmbsync-reviews-widget-for-google' ),
											'bottom-left'  => __( 'Bottom Left', 'gmbsync-reviews-widget-for-google' ),
											'bottom-right' => __( 'Bottom Right', 'gmbsync-reviews-widget-for-google' ),
										)
									);
									?>
								</div>

								<label class="gmbsync-checkbox-row">
									<input type="checkbox" name="gmbsync_settings[show_credit_link]" value="1" <?php checked( $s['show_credit_link'], 1 ); ?>>
									<span>
										<strong><?php esc_html_e( 'Show optional "Verified by GMBSync" attribution link', 'gmbsync-reviews-widget-for-google' ); ?></strong><br>
										<small><?php esc_html_e( 'Disabled by default. Enable only if you would like to display a small attribution link below Carousel and Grid widgets.', 'gmbsync-reviews-widget-for-google' ); ?></small>
									</span>
								</label>
							</div>

							<div class="gmbsync-card-section">
								<div class="gmbsync-section-title">
									<span class="gmbsync-step-badge" aria-hidden="true">3</span>
									<div>
										<h2><?php esc_html_e( 'WooCommerce Product Page Auto-Embed', 'gmbsync-reviews-widget-for-google' ); ?></h2>
										<p class="description">
											<?php
											echo $woo_active
												? esc_html__( 'WooCommerce detected. Automatically show your verified rating strip on every product page with zero theme file edits.', 'gmbsync-reviews-widget-for-google' )
												: esc_html__( 'Install and activate WooCommerce to automatically attach verified rating strips to single product pages.', 'gmbsync-reviews-widget-for-google' );
											?>
										</p>
									</div>
								</div>

								<label class="gmbsync-checkbox-row">
									<input type="checkbox" name="gmbsync_settings[enable_woo_strip]" value="1" <?php checked( $s['enable_woo_strip'], 1 ); ?>>
									<span>
										<strong><?php esc_html_e( 'Automatically display reviews on WooCommerce product pages', 'gmbsync-reviews-widget-for-google' ); ?></strong>
									</span>
								</label>

								<div class="gmbsync-two-col" style="margin-top:14px;">
									<div class="gmbsync-field-group">
										<label id="gmbsync_woo_hook_label" for="gmbsync_woo_hook_trigger"><?php esc_html_e( 'Product Page Placement', 'gmbsync-reviews-widget-for-google' ); ?></label>
										<?php
										$this->render_custom_listbox(
											'gmbsync_woo_hook',
											'gmbsync_settings[woo_hook]',
											$s['woo_hook'],
											array(
												'woocommerce_after_add_to_cart_form'    => __( 'Below Add to Cart Button (Recommended)', 'gmbsync-reviews-widget-for-google' ),
												'woocommerce_single_product_summary'    => __( 'Inside Product Summary (Below Price)', 'gmbsync-reviews-widget-for-google' ),
												'woocommerce_after_single_product_summary' => __( 'Below Product Tabs (Full Width)', 'gmbsync-reviews-widget-for-google' ),
											)
										);
										?>
									</div>

									<div class="gmbsync-field-group">
										<label id="gmbsync_woo_layout_label" for="gmbsync_woo_layout_trigger"><?php esc_html_e( 'Product Page Layout', 'gmbsync-reviews-widget-for-google' ); ?></label>
										<?php
										$this->render_custom_listbox(
											'gmbsync_woo_layout',
											'gmbsync_settings[woo_layout]',
											$s['woo_layout'],
											array(
												'strip'    => __( 'Compact Rating Strip', 'gmbsync-reviews-widget-for-google' ),
												'carousel' => __( 'Full Carousel Slider', 'gmbsync-reviews-widget-for-google' ),
												'badge'    => __( 'Inline Trust Badge', 'gmbsync-reviews-widget-for-google' ),
											)
										);
										?>
									</div>
								</div>
							</div>

							<div class="gmbsync-submit-row">
								<?php submit_button( esc_html__( 'Save GMBSync Settings', 'gmbsync-reviews-widget-for-google' ), 'primary', 'submit', false ); ?>
							</div>
						</form>
					</div>

					<aside>
						<div class="gmbsync-card">
							<h3><?php esc_html_e( 'Interactive Shortcode Builder', 'gmbsync-reviews-widget-for-google' ); ?></h3>
							<p class="description"><?php esc_html_e( 'Generate a clean shortcode for Gutenberg, Elementor, Bricks, Divi, or classic pages.', 'gmbsync-reviews-widget-for-google' ); ?></p>

							<div class="gmbsync-field-group">
								<label id="gmbsyncBuilderLayout_label" for="gmbsyncBuilderLayout_trigger"><?php esc_html_e( 'Layout', 'gmbsync-reviews-widget-for-google' ); ?></label>
								<?php
								$this->render_custom_listbox(
									'gmbsyncBuilderLayout',
									'',
									'carousel',
									array(
										'carousel' => __( 'Carousel Slider', 'gmbsync-reviews-widget-for-google' ),
										'grid'     => __( 'Responsive Review Grid', 'gmbsync-reviews-widget-for-google' ),
										'masonry'  => __( 'Masonry Wall', 'gmbsync-reviews-widget-for-google' ),
										'list'     => __( 'Vertical List', 'gmbsync-reviews-widget-for-google' ),
										'ticker'   => __( 'Scrolling Ticker', 'gmbsync-reviews-widget-for-google' ),
										'strip'    => __( 'Compact Rating Strip', 'gmbsync-reviews-widget-for-google' ),
										'badge'    => __( 'Inline Trust Badge', 'gmbsync-reviews-widget-for-google' ),
										'invite'   => __( 'Review Shield Embed', 'gmbsync-reviews-widget-for-google' ),
									)
								);
								?>
							</div>

							<div class="gmbsync-field-group" id="gmbsyncBuilderRenderRow">
								<label id="gmbsyncBuilderRender_label" for="gmbsyncBuilderRender_trigger"><?php esc_html_e( 'Render Mode', 'gmbsync-reviews-widget-for-google' ); ?></label>
								<?php
								$this->render_custom_listbox(
									'gmbsyncBuilderRender',
									'',
									'js',
									array(
										'js'  => __( 'Client JS (<25KB, Live Interactive)', 'gmbsync-reviews-widget-for-google' ),
										'ssr' => __( 'Wave-1 SSR HTML (Zero-JS SEO)', 'gmbsync-reviews-widget-for-google' ),
									)
								);
								?>
							</div>

							<div class="gmbsync-field-group" id="gmbsyncBuilderThemeRow">
								<label id="gmbsyncBuilderTheme_label" for="gmbsyncBuilderTheme_trigger"><?php esc_html_e( 'Theme', 'gmbsync-reviews-widget-for-google' ); ?></label>
								<?php
								$this->render_custom_listbox(
									'gmbsyncBuilderTheme',
									'',
									'light',
									array(
										'light' => __( 'Light', 'gmbsync-reviews-widget-for-google' ),
										'dark'  => __( 'Dark', 'gmbsync-reviews-widget-for-google' ),
										'auto'  => __( 'Auto (System)', 'gmbsync-reviews-widget-for-google' ),
									)
								);
								?>
							</div>

							<div class="gmbsync-field-group" id="gmbsyncBuilderCardStyleRow">
								<label id="gmbsyncBuilderCardStyle_label" for="gmbsyncBuilderCardStyle_trigger"><?php esc_html_e( 'Card Style', 'gmbsync-reviews-widget-for-google' ); ?></label>
								<?php
								$this->render_custom_listbox(
									'gmbsyncBuilderCardStyle',
									'',
									'default',
									array(
										'default'   => __( 'Standard Card', 'gmbsync-reviews-widget-for-google' ),
										'editorial' => __( 'Editorial / Minimal', 'gmbsync-reviews-widget-for-google' ),
									)
								);
								?>
							</div>

							<div class="gmbsync-field-group" id="gmbsyncBuilderLanguageRow">
								<label id="gmbsyncBuilderLanguage_label" for="gmbsyncBuilderLanguage_trigger"><?php esc_html_e( 'Language', 'gmbsync-reviews-widget-for-google' ); ?></label>
								<?php
								$this->render_custom_listbox(
									'gmbsyncBuilderLanguage',
									'',
									'auto',
									GMBSync_Plugin::get_supported_languages()
								);
								?>
							</div>

							<div class="gmbsync-field-group" id="gmbsyncBuilderStarsRow">
								<label id="gmbsyncBuilderStars_label" for="gmbsyncBuilderStars_trigger"><?php esc_html_e( 'Minimum Stars', 'gmbsync-reviews-widget-for-google' ); ?></label>
								<?php
								$this->render_custom_listbox(
									'gmbsyncBuilderStars',
									'',
									'4',
									array(
										'4' => __( '4+ Stars', 'gmbsync-reviews-widget-for-google' ),
										'5' => __( '5 Stars Only', 'gmbsync-reviews-widget-for-google' ),
										'3' => __( '3+ Stars', 'gmbsync-reviews-widget-for-google' ),
										'1' => __( 'All Reviews', 'gmbsync-reviews-widget-for-google' ),
									)
								);
								?>
							</div>

							<div class="gmbsync-field-group" id="gmbsyncBuilderGridRow" style="display:none;">
								<label id="gmbsyncBuilderGridInitial_label" for="gmbsyncBuilderGridInitial_trigger"><?php esc_html_e( 'Initial Grid Reviews', 'gmbsync-reviews-widget-for-google' ); ?></label>
								<?php
								$this->render_custom_listbox(
									'gmbsyncBuilderGridInitial',
									'',
									'6',
									array(
										'6' => __( '6 Reviews (3 on mobile)', 'gmbsync-reviews-widget-for-google' ),
										'3' => __( '3 Reviews', 'gmbsync-reviews-widget-for-google' ),
										'9' => __( '9 Reviews (3 on mobile)', 'gmbsync-reviews-widget-for-google' ),
										'0' => __( 'Show All', 'gmbsync-reviews-widget-for-google' ),
									)
								);
								?>
							</div>

							<label class="gmbsync-checkbox-row" id="gmbsyncBuilderWriteReviewRow" style="margin-bottom:14px;">
								<input type="checkbox" id="gmbsyncBuilderShowWriteReview" checked>
								<span>
									<strong><?php esc_html_e( 'Show "Write a Review" button', 'gmbsync-reviews-widget-for-google' ); ?></strong>
								</span>
							</label>

							<div class="gmbsync-code-box">
								<code id="gmbsyncBuilderOutput" aria-label="<?php esc_attr_e( 'Generated shortcode', 'gmbsync-reviews-widget-for-google' ); ?>">[gmbsync]</code>
								<button type="button" id="gmbsyncBuilderCopy" class="gmbsync-btn gmbsync-btn-secondary" aria-label="<?php esc_attr_e( 'Copy generated shortcode', 'gmbsync-reviews-widget-for-google' ); ?>">
									<?php esc_html_e( 'Copy', 'gmbsync-reviews-widget-for-google' ); ?>
								</button>
							</div>

							<div class="gmbsync-preview-section">
								<div class="gmbsync-preview-header">
									<span><?php esc_html_e( 'Live Widget Preview', 'gmbsync-reviews-widget-for-google' ); ?></span>
									<small id="gmbsyncBuilderPreviewNote" role="status" aria-live="polite"></small>
								</div>
								<div id="gmbsyncBuilderPreviewWrap" class="gmbsync-preview-box">
									<div id="gmbsyncBuilderPreviewTarget"></div>
								</div>
							</div>
						</div>

						<div class="gmbsync-card">
							<h3><?php esc_html_e( 'Quick Links', 'gmbsync-reviews-widget-for-google' ); ?></h3>
							<ul class="gmbsync-links-list">
								<li><a href="<?php echo esc_url( 'https://gmbsync.com/wordpress-google-reviews' ); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'WordPress & WP Rocket Setup Guide', 'gmbsync-reviews-widget-for-google' ); ?></a></li>
								<li><a href="<?php echo esc_url( 'https://gmbsync.com/google-review-qr-generator' ); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Free Counter QR Standee Generator', 'gmbsync-reviews-widget-for-google' ); ?></a></li>
								<li><a href="<?php echo esc_url( 'https://gmbsync.com/privacy' ); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Privacy Policy', 'gmbsync-reviews-widget-for-google' ); ?></a></li>
								<li><a href="<?php echo esc_url( 'https://gmbsync.com/terms' ); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Terms of Service', 'gmbsync-reviews-widget-for-google' ); ?></a></li>
							</ul>
						</div>
					</aside>
				</div>
			</div>
			<?php
		}

		/**
		 * Renders an accessible WAI-ARIA custom listbox control (zero native select elements).
		 *
		 * @param string $input_id Hidden input ID.
		 * @param string $name     Form input name (empty for client-only controls).
		 * @param string $selected Current selected option value.
		 * @param array  $options  Associative array of value => label.
		 * @return void
		 */
		private function render_custom_listbox( $input_id, $name, $selected, $options ) {
			$selected_str  = (string) $selected;
			$label_id      = $input_id . '_label';
			$trigger_id    = $input_id . '_trigger';
			$menu_id       = $input_id . '_menu';
			$active_label  = isset( $options[ $selected_str ] ) ? $options[ $selected_str ] : reset( $options );
			?>
			<div class="gmbsync-listbox" data-gmbsync-listbox>
				<input type="hidden" id="<?php echo esc_attr( $input_id ); ?>"<?php if ( '' !== $name ) : ?> name="<?php echo esc_attr( $name ); ?>"<?php endif; ?> value="<?php echo esc_attr( $selected_str ); ?>">
				<button type="button" id="<?php echo esc_attr( $trigger_id ); ?>" class="gmbsync-listbox-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="<?php echo esc_attr( $menu_id ); ?>" aria-labelledby="<?php echo esc_attr( $label_id . ' ' . $trigger_id ); ?>">
					<span class="gmbsync-listbox-label"><?php echo esc_html( (string) $active_label ); ?></span>
					<svg class="gmbsync-listbox-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
				</button>
				<div id="<?php echo esc_attr( $menu_id ); ?>" class="gmbsync-listbox-menu" role="listbox" tabindex="-1" aria-labelledby="<?php echo esc_attr( $label_id ); ?>" hidden>
					<?php foreach ( $options as $opt_val => $opt_label ) :
						$is_sel = ( (string) $opt_val === $selected_str );
						?>
						<button type="button" role="option" class="gmbsync-listbox-option<?php echo $is_sel ? ' is-selected' : ''; ?>" data-value="<?php echo esc_attr( (string) $opt_val ); ?>" aria-selected="<?php echo $is_sel ? 'true' : 'false'; ?>">
							<span><?php echo esc_html( (string) $opt_label ); ?></span>
							<svg class="gmbsync-listbox-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>
						</button>
					<?php endforeach; ?>
				</div>
			</div>
			<?php
		}
	}
}
