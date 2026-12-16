<?php
/**
 * Strumenti per passare dalla home unica alle pagine dedicate:
 * - «Crea le pagine»: Chi sono, Servizi (con una pagina per servizio) e Contatti, già composte con gli elementi MoveOn,
 *   più il menu con i servizi a tendina;
 * - «Alleggerisci la home»: «Chi siamo» lungo → «Chi sono» breve, e la sezione «Non sai da dove partire?» dopo i Servizi.
 * Niente viene cancellato: le pagine esistenti non si toccano e la home precedente resta nelle Revisioni di WordPress.
 */

defined( 'ABSPATH' ) || exit;

/** Shortcode di un elemento con i suoi testi (i gruppi come li salva WPBakery). */
function mo_shortcode( string $key, array $atts ): string {
	$out = '[mo_' . $key;
	foreach ( $atts as $k => $v ) {
		$v    = is_array( $v ) ? rawurlencode( wp_json_encode( $v ) ) : str_replace( array( '"', '[', ']' ), array( '``', '`{`', '`}`' ), (string) $v );
		$out .= ' ' . $k . '="' . $v . '"';
	}
	return $out . ']';
}

/** Una riga a tutta larghezza di WPBakery con un elemento (senza «a capo»: WPBakery li trasformerebbe in Testo vuoti). */
function mo_riga( string $shortcode ): string {
	return '[vc_row full_width="stretch_row_content_no_spaces" el_class="mo-riga"][vc_column]' . $shortcode . '[/vc_column][/vc_row]';
}

/** Pagina creata dallo strumento (riconosciuta dalla chiave, anche se ne cambi titolo o indirizzo). */
function mo_pagina_pronta( string $chiave ): ?WP_Post {
	$trovate = get_posts(
		array(
			'post_type'   => 'page',
			'post_status' => array( 'publish', 'draft', 'private', 'pending' ),
			'numberposts' => 1,
			'meta_key'    => '_moveon_pagina', // phpcs:ignore WordPress.DB.SlowDBQuery
			'meta_value'  => $chiave, // phpcs:ignore WordPress.DB.SlowDBQuery
		)
	);
	return $trovate[0] ?? null;
}

/** Crea le pagine che mancano. Restituisce [ chiave => id ] delle pagine create. */
function mo_crea_pagine(): array {
	$create = array();
	$ids    = array();
	foreach ( mo_pagine_pronte() as $chiave => $p ) {
		$esiste = mo_pagina_pronta( $chiave );
		if ( $esiste ) {
			$ids[ $chiave ] = $esiste->ID;
			continue;
		}
		$contenuto = '';
		foreach ( $p['sezioni'] as $sez ) {
			$contenuto .= mo_riga( mo_shortcode( $sez[0], $sez[1] ) );
		}
		$id = wp_insert_post(
			array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_title'   => $p['titolo'],
				'post_name'    => $chiave,
				'post_parent'  => $p['madre'] && isset( $ids[ $p['madre'] ] ) ? $ids[ $p['madre'] ] : 0,
				'post_content' => $contenuto,
				'menu_order'   => count( $ids ),
			)
		);
		if ( ! $id || is_wp_error( $id ) ) {
			continue;
		}
		update_post_meta( $id, '_wp_page_template', MO_TEMPLATE );
		update_post_meta( $id, '_wpb_vc_js_status', 'true' ); // WPBakery apre la pagina nel suo editor
		update_post_meta( $id, '_moveon_pagina', $chiave );
		$ids[ $chiave ]    = $id;
		$create[ $chiave ] = $id;
	}
	return $create;
}

/**
 * Strumento «Aggiungi i Gestionali» (1.15.0), per i siti già fatti: crea la pagina Gestionali (sotto Servizi),
 * aggiunge la voce nel menu a tendina, la scheda nei Servizi della home e della pagina Servizi, e il riquadro
 * «Prova il pannello» nella pagina Siti web (prima delle domande frequenti). Le pagine toccate restano nelle Revisioni.
 */
function mo_aggiungi_gestionali(): array {
	$fatto  = array();
	$create = mo_crea_pagine();
	if ( isset( $create['gestionali'] ) ) {
		$fatto[] = 'pagina Gestionali creata, sotto Servizi';
	}
	$g = mo_pagina_pronta( 'gestionali' );
	// Voce nel menu dell'header, sotto «Servizi»
	$loc  = get_theme_mod( 'nav_menu_locations', array() );
	$menu = (int) ( $loc['moveon-principale'] ?? 0 );
	if ( $g && $menu ) {
		$items  = (array) wp_get_nav_menu_items( $menu, array( 'post_status' => 'any' ) );
		$c_e    = false;
		$madre  = 0;
		$hub    = mo_pagina_pronta( 'servizi' );
		foreach ( $items as $it ) {
			if ( 'post_type' === $it->type && (int) $it->object_id === $g->ID ) {
				$c_e = true;
			}
			if ( $hub && 'post_type' === $it->type && (int) $it->object_id === $hub->ID ) {
				$madre = (int) $it->ID;
			}
		}
		if ( ! $c_e ) {
			wp_update_nav_menu_item( $menu, 0, array( 'menu-item-title' => 'Gestionali', 'menu-item-object' => 'page', 'menu-item-object-id' => $g->ID, 'menu-item-type' => 'post_type', 'menu-item-status' => 'publish', 'menu-item-parent-id' => $madre ) );
			$fatto[] = 'voce «Gestionali» nel menu' . ( $madre ? ', sotto Servizi' : '' );
		}
	}
	// Riquadro del pannello nella pagina Siti web
	$siti = mo_pagina_pronta( 'siti-web' );
	if ( $siti && ! str_contains( (string) $siti->post_content, 'dentista-demo' ) ) {
		$c    = (string) $siti->post_content;
		$riga = mo_riga( mo_shortcode( 'punti', mo_sezione_pannello_demo() ) );
		$pos  = strpos( $c, '[mo_faq' );
		$pos  = false !== $pos ? strrpos( substr( $c, 0, $pos ), '[vc_row' ) : false;
		$c    = false !== $pos ? substr( $c, 0, $pos ) . $riga . substr( $c, $pos ) : $c . $riga;
		wp_update_post( array( 'ID' => $siti->ID, 'post_content' => wp_slash( $c ) ) );
		$fatto[] = 'riquadro «Prova il pannello» nella pagina Siti web';
	}
	// Scheda nei Servizi (home e pagina Servizi) e ordine di menu e pagine
	$ord   = mo_ordina_servizi();
	$fatto = array_merge( $fatto, $ord['fatto'] );
	return array( 'fatto' => $fatto, 'pagina' => $g ? $g->ID : 0 );
}

/**
 * Menu con le pagine: Chi sono · Servizi (a tendina: i singoli servizi) · Portfolio · Contatti.
 * È un menu nuovo («MoveOn · menu con le pagine»): quello di prima resta in Aspetto → Menu.
 */
function mo_crea_menu_pagine(): bool {
	$nome = 'MoveOn · menu con le pagine';
	$menu = wp_get_nav_menu_object( $nome );
	$id   = $menu ? (int) $menu->term_id : (int) wp_create_nav_menu( $nome );
	if ( ! $id || is_wp_error( $id ) ) {
		return false;
	}
	if ( ! $menu ) {
		$pagina = function ( $chiave, $titolo, $madre = 0 ) use ( $id ) {
			$p = mo_pagina_pronta( $chiave );
			if ( ! $p ) {
				return 0;
			}
			return (int) wp_update_nav_menu_item(
				$id,
				0,
				array(
					'menu-item-title'     => $titolo,
					'menu-item-object'    => 'page',
					'menu-item-object-id' => $p->ID,
					'menu-item-type'      => 'post_type',
					'menu-item-status'    => 'publish',
					'menu-item-parent-id' => $madre,
				)
			);
		};
		$pagina( 'chi-sono', 'Chi sono' );
		$servizi = $pagina( 'servizi', 'Servizi' );
		foreach ( mo_servizi_pagine() as $chiave => $s ) {
			$pagina( $chiave, $s['nome'], $servizi );
		}
		wp_update_nav_menu_item(
			$id,
			0,
			array(
				'menu-item-title'  => 'Portfolio',
				'menu-item-url'    => mo_progetti_url(),
				'menu-item-status' => 'publish',
				'menu-item-type'   => 'custom',
			)
		);
		$pagina( 'contatti', 'Contatti' );
	}
	$loc                      = get_theme_mod( 'nav_menu_locations', array() );
	$loc['moveon-principale'] = $id;
	set_theme_mod( 'nav_menu_locations', $loc );
	return true;
}

/**
 * Alleggerisce la home (la pagina impostata come home in Impostazioni → Lettura):
 * «Chi siamo» lungo → «Chi sono» breve, e «Non sai da dove partire?» subito dopo i Servizi.
 * WordPress salva la versione precedente nelle Revisioni. Restituisce cosa è cambiato.
 */
function mo_alleggerisci_home(): array {
	$id   = (int) get_option( 'page_on_front' );
	$post = $id ? get_post( $id ) : null;
	if ( ! $post ) {
		return array( 'errore' => 'Non c’è una pagina impostata come home (Impostazioni → Lettura).' );
	}
	$c     = (string) $post->post_content;
	$fatto = array();
	if ( false !== strpos( $c, '[mo_chi_siamo' ) ) {
		$c       = (string) preg_replace( '/\[mo_chi_siamo\b[^\]]*\]/', '[mo_chi_breve]', $c, 1 );
		$fatto[] = '«Chi siamo» sostituito dalla versione breve «Chi sono»';
	}
	if ( false === strpos( $c, '[mo_situazioni' ) && preg_match( '/\[mo_servizi\b[^\]]*\].*?\[\/vc_row\]/s', $c, $m, PREG_OFFSET_CAPTURE ) ) {
		$fine    = $m[0][1] + strlen( $m[0][0] );
		$c       = substr( $c, 0, $fine ) . mo_riga( '[mo_situazioni]' ) . substr( $c, $fine );
		$fatto[] = 'aggiunta la sezione «Non sai da dove partire?» dopo i Servizi';
	}
	$unita = mo_unisci_pausa( $c );
	if ( $unita !== $c ) {
		$c       = $unita;
		$fatto[] = 'la «Pausa emozionale» è entrata nel «Chi sono» (foto, punto focale e frase), con lo sfondo animato';
	}
	if ( $fatto ) {
		wp_update_post( array( 'ID' => $id, 'post_content' => $c ) );
	}
	return array( 'home' => $id, 'fatto' => $fatto );
}

/**
 * La «Pausa emozionale» diventa la foto che si apre del «Chi sono»: foto, punto focale e frase passano nel Chi sono
 * e l'elemento Pausa (con la sua riga, se è da solo) sparisce. Senza Chi sono o senza Pausa il contenuto resta com'è.
 */
function mo_unisci_pausa( string $c ): string {
	if ( ! preg_match( '/\[mo_pausa\b([^\]]*)\]/', $c, $p ) || ! preg_match( '/\[mo_chi_breve\b([^\]]*)\]/', $c, $cb ) ) {
		return $c;
	}
	$pa     = shortcode_parse_atts( trim( $p[1] ) );
	$pa     = is_array( $pa ) ? $pa : array();
	$cbatts = shortcode_parse_atts( trim( $cb[1] ) );
	$cbatts = is_array( $cbatts ) ? $cbatts : array();
	$nuovi  = '';
	foreach ( array( 'foto' => 'apertura_img', 'punto_focale' => 'apertura_pos', 'frase' => 'apertura_frase' ) as $da => $a ) {
		if ( isset( $pa[ $da ] ) && '' !== $pa[ $da ] && ! isset( $cbatts[ $a ] ) ) {
			$nuovi .= ' ' . $a . '="' . str_replace( '"', '``', (string) $pa[ $da ] ) . '"';
		}
	}
	$c = str_replace( $cb[0], rtrim( substr( $cb[0], 0, -1 ) ) . $nuovi . ']', $c );
	// Via la riga della Pausa se contiene solo lei, altrimenti solo l'elemento
	$senza = preg_replace( '/\[vc_row\b[^\]]*\]\s*\[vc_column\b[^\]]*\]\s*\[mo_pausa\b[^\]]*\]\s*\[\/vc_column\]\s*\[\/vc_row\]/', '', $c, 1, $n );
	return $n ? (string) $senza : (string) preg_replace( '/\[mo_pausa\b[^\]]*\]/', '', $c, 1 );
}
