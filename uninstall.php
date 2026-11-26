<?php
/**
 * Uninstall routine for GMBSync - Reviews Widget for Google.
 *
 * Removes plugin options and cached SEO summary transients cleanly when deleted.
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

delete_option( 'gmbsync_settings' );

global $wpdb;
// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
$wpdb->query(
	$wpdb->prepare(
		"DELETE FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s",
		$wpdb->esc_like( '_transient_gmbsync_seo_' ) . '%',
		$wpdb->esc_like( '_transient_timeout_gmbsync_seo_' ) . '%'
	)
);
