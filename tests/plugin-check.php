<?php
/**
 * Controlli sul motore PHP del plugin MoveOn Blocks, eseguiti dentro un WordPress (senza browser).
 * Uso: php tests/plugin-check.php /percorso/di/wordpress
 *
 * Verifica: definizione dei campi per WPBakery, lettura dei valori nel formato salvato da WPBakery,
 * resa degli elementi con contenuti personalizzati, motore dei modelli, sicurezza dei testi.
 */

$mo_wp_dir = rtrim( $argv[1] ?? '', '/' );
if ( ! $mo_wp_dir || ! is_file( $mo_wp_dir . '/wp-load.php' ) ) {
	fwrite( STDERR, "Indica la cartella di WordPress.\n" );
	exit( 2 );
}
$_SERVER['HTTP_HOST']   = '127.0.0.1:8080';
$_SERVER['REQUEST_URI'] = '/';
define( 'WP_USE_THEMES', false );

// Finto WPBakery: raccoglie le chiamate a vc_map per controllarle
$GLOBALS['mo_vc'] = array();
function vc_map( $def ) {
	$GLOBALS['mo_vc'][] = $def;
}
require $mo_wp_dir . '/wp-load.php';

$ok   = 0;
$fail = 0;
function check( $name, $cond, $info = '' ) {
	global $ok, $fail;
	if ( $cond ) {
		++$ok;
		echo "✔ {$name}\n";
	} else {
		++$fail;
		echo "✘ {$name}" . ( $info ? " — {$info}" : '' ) . "\n";
	}
}

if ( ! function_exists( 'mo_blocks' ) ) {
	echo "✘ Il plugin MoveOn Blocks non è attivo in questo WordPress\n";
	exit( 1 );
}

/* 1) Campi per WPBakery */
do_action( 'vc_before_init' );
check( 'WPBakery: registrati 19 elementi (8 della home + 11 per le pagine)', 19 === count( $GLOBALS['mo_vc'] ), (string) count( $GLOBALS['mo_vc'] ) );
$tipi = array( 'textfield', 'textarea', 'attach_image', 'dropdown', 'param_group', 'colorpicker' );
$err  = array();
foreach ( $GLOBALS['mo_vc'] as $el ) {
	if ( empty( $el['base'] ) || empty( $el['name'] ) || 'MoveOn' !== ( $el['category'] ?? '' ) ) {
		$err[] = 'elemento senza base/nome/categoria';
	}
	$nomi = array();
	foreach ( $el['params'] as $p ) {
		if ( ! in_array( $p['type'], $tipi, true ) ) {
			$err[] = "{$el['base']}.{$p['param_name']}: tipo {$p['type']}";
		}
		if ( in_array( $p['param_name'], $nomi, true ) ) {
			$err[] = "{$el['base']}.{$p['param_name']}: nome ripetuto";
		}
		$nomi[] = $p['param_name'];
		if ( ! preg_match( '/^[a-z0-9_]+$/', $p['param_name'] ) ) {
			$err[] = "{$el['base']}.{$p['param_name']}: nome non valido";
		}
		if ( 'dropdown' === $p['type'] && ! in_array( $p['std'], array_values( $p['value'] ), true ) ) {
			$err[] = "{$el['base']}.{$p['param_name']}: valore iniziale non tra le scelte";
		}
		if ( 'param_group' === $p['type'] ) {
			$dec = json_decode( urldecode( $p['value'] ), true );
			if ( ! is_array( $dec ) || ! $dec ) {
				$err[] = "{$el['base']}.{$p['param_name']}: valore iniziale dell'elenco non leggibile";
			}
			foreach ( $p['params'] as $sp ) {
				if ( ! in_array( $sp['type'], $tipi, true ) || 'param_group' === $sp['type'] ) {
					$err[] = "{$el['base']}.{$p['param_name']}.{$sp['param_name']}: tipo {$sp['type']}";
				}
			}
		}
	}
}
check( 'WPBakery: campi definiti correttamente', ! $err, implode( '; ', $err ) );

/* 2) Ogni elemento, senza attributi, mostra il contenuto del prototipo senza segnaposto rimasti */
foreach ( array_keys( mo_blocks() ) as $k ) {
	$html = do_shortcode( '[mo_' . $k . ']' );
	check( "Elemento mo_{$k}: si genera", strlen( $html ) > 200 && false === strpos( $html, '{{' ) && false !== strpos( $html, 'data-mo-block=' ), strlen( $html ) . ' caratteri' );
}

/* 3) Valori nel formato salvato da WPBakery */
check( 'Virgolette e parentesi salvate da WPBakery', 'Il "nostro" [studio]' === mo_text( 'Il ``nostro`` `{`studio`}`' ) );
check( 'A capo salvati come <br />', array( 'Riga uno', 'riga due' ) === mo_lines( 'Riga uno<br />riga due' ) );
check( 'A capo con il simbolo |', array( 'Parliamo del', 'tuo progetto.' ) === mo_lines( 'Parliamo del | tuo progetto.' ) );
$servizi = rawurlencode( wp_json_encode( array(
	array( 'nome' => 'Video', 'beneficio' => 'Storie che si ricordano.', 'voci' => "Spot\nReel", 'colore' => 'navy', 'illustrazione' => 'social', 'parola_sfondo' => 'Video' ),
	array( 'nome' => 'Foto', 'beneficio' => 'Immagini nitide.', 'voci' => 'Prodotto', 'colore' => 'blu', 'illustrazione' => 'inesistente' ),
) ) );
$html = do_shortcode( '[mo_servizi servizi="' . $servizi . '" pulsante_testo="-"]' );
check( 'Servizi personalizzati: 2 schede', 2 === substr_count( $html, 'data-name=' ), (string) substr_count( $html, 'data-name=' ) );
check( 'Servizi: colore della scheda e voci', false !== strpos( $html, 'mo-svc-panel mo-t-navy' ) && false !== strpos( $html, '<li>Reel</li>' ) );
check( 'Servizi: illustrazione sconosciuta → illustrazione di riserva', false !== strpos( $html, 'data-art="identita"' ) );
check( 'Il trattino nasconde il pulsante', false === strpos( $html, 'mo-btn-accent' ) );
check( 'Contatore dei servizi aggiornato', false !== strpos( $html, '1 / 2' ) );

/* 4) Sicurezza: i testi dei campi non possono inserire codice */
$html = do_shortcode( '[mo_hero testo="<script>alert(1)</script>Ciao"]' );
check( 'I testi vengono resi sicuri (niente <script>)', false === strpos( $html, '<script>alert' ) && false !== strpos( $html, '&lt;script&gt;' ) );

/* 5) Hero: parola sottolineata e righe */
$html = do_shortcode( '[mo_hero titolo="Idee | che restano." parola="restano."]' );
check( 'Hero: due righe e parola sottolineata', 2 === substr_count( $html, 'mo-hl-line' ) && 1 === substr_count( $html, 'mo-hw-mark' ) );

/* 6) Pulizia dei paragrafi vuoti tra le righe: via quelli vuoti, restano quelli con una classe (es. messaggio del modulo) */
$pul = mo_pulisci_contenuto( '<div class="vc_row">A</div><p></p><p>&nbsp;</p><p> <br /> </p><p class="mo-form-msg"></p><p>testo</p>' );
check( 'Paragrafi vuoti tolti, messaggio del modulo e testi conservati', '<div class="vc_row">A</div><p class="mo-form-msg"></p><p>testo</p>' === $pul, $pul );

/* 7) Immagini scelte dalla Libreria media */
check( 'Progetti: riquadro della copertina (immagine in evidenza) attivo', current_theme_supports( 'post-thumbnails', MO_CPT ) && post_type_supports( MO_CPT, 'thumbnail' ) );
$jpg = mo_importa_immagine( 'contatti-lettore.jpg', 'Foto di prova' );
$html = do_shortcode( '[mo_servizi servizi="' . rawurlencode( wp_json_encode( array( array( 'nome' => 'Con foto', 'voci' => 'A', 'immagine' => (string) $jpg, 'illustrazione' => 'web' ) ) ) ) . '"]' );
check( 'Servizio con foto: la foto prende il posto dell’illustrazione', $jpg && false !== strpos( $html, 'mo-svc-img' ) && false === strpos( $html, 'data-art="web"' ) && false !== strpos( $html, wp_basename( (string) wp_get_attachment_url( $jpg ) ) ) );
$up  = wp_upload_dir();
$svg = $up['path'] . '/mo-prova-icona.svg';
file_put_contents( $svg, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 32"><rect width="48" height="32" fill="#2563eb"/></svg>' );
$sid = wp_insert_attachment( array( 'post_mime_type' => 'image/svg+xml', 'post_title' => 'Icona SVG di prova', 'post_status' => 'inherit' ), $svg );
$si  = mo_image( $sid );
check( 'Immagine SVG: indirizzo e misure lette dal file', $si && str_ends_with( $si['url'], '.svg' ) && 48 === $si['w'] && 32 === $si['h'], wp_json_encode( $si ) );
$html = do_shortcode( '[mo_chi_siamo motivi="' . rawurlencode( wp_json_encode( array( array( 'titolo' => 'Uno', 'testo' => 'x', 'icona' => 'stella', 'icona_img' => (string) $sid ) ) ) ) . '"]' );
check( 'Motivo con icona personalizzata', false !== strpos( $html, 'mo-reason-img' ) && false !== strpos( $html, 'mo-prova-icona.svg' ) );
$html = do_shortcode( '[mo_chi_siamo idea_immagine="' . $sid . '"]' );
check( 'Immagine dell’idea al posto del cubo (anche SVG)', false !== strpos( $html, 'mo-idea-img' ) && false === strpos( $html, 'mo-box-svg' ) );

/* 8) Immagine di sfondo delle sezioni */
$html = do_shortcode( '[mo_hero sfondo_img="' . $jpg . '" sfondo_opacita="15" sfondo_dimensione="auto" sfondo_posizione="100% 50%"]' );
check( 'Sfondo: livello con opacità, dimensione e posizione', false !== strpos( $html, 'class="mo-bg mo-bg--foto"' ) && false !== strpos( $html, 'opacity:0.15' ) && false !== strpos( $html, 'background-size:auto' ) && false !== strpos( $html, 'background-position:100% 50%' ) );
check( 'Sfondo: niente livello se non c’è l’immagine', false === strpos( do_shortcode( '[mo_hero]' ), 'mo-bg' ) );
check( 'WPBakery: scheda Sfondo in tutti i 19 elementi', 19 === count( array_filter( $GLOBALS['mo_vc'], function ( $el ) { return in_array( 'sfondo_img', array_column( $el['params'], 'param_name' ), true ); } ) ) );

/* 9) Telefono e WhatsApp */
check( 'Telefono senza prefisso → +39', 'tel:+393331234567' === mo_tel_href( '333 123 4567' ) );
check( 'WhatsApp da 0039', 'https://wa.me/393331234567' === mo_wa_href( '0039 333 1234567' ) );

/* 10) Progetti: pagine, carosello, immagini nel pannello */
check( 'Progetti: pagine pubbliche in /progetti/', is_post_type_viewable( MO_CPT ) && str_ends_with( mo_progetti_url(), '/progetti/' ), mo_progetti_url() );
$forno = get_posts( array( 'post_type' => MO_CPT, 'name' => 'forno-aurora', 'numberposts' => 1 ) )[0] ?? null;
check( 'Progetto di prova presente (Forno Aurora)', (bool) $forno );
if ( $forno ) {
	$dati = mo_progetto_dati( $forno );
	check( 'Progetto: indirizzo della sua pagina e 3 immagini', str_contains( $dati['url'], '/progetti/forno-aurora/' ) && 3 === count( $dati['galleria'] ), $dati['url'] . ' · ' . count( $dati['galleria'] ) );
	$html = do_shortcode( '[mo_carosello]' );
	$n    = count( mo_progetti_in_evidenza() );
	check( 'Carosello: una card per progetto, ognuna porta alla sua pagina', $n === substr_count( $html, 'class="mo-car-card"' ) && $n === substr_count( $html, '<a class="mo-car-card" href="' . home_url( '/progetti/' ) ), $n . ' / ' . substr_count( $html, 'class="mo-car-card"' ) );
	check( 'Carosello: filtri e pulsante verso la pagina Progetti', str_contains( $html, 'mo-car-filter' ) && str_contains( $html, 'href="' . mo_progetti_url() . '"' ) );
	$html = do_shortcode( '[mo_carosello filtri="no" pulsante="-" titolo="-"]' );
	check( 'Carosello: filtri, pulsante e titolo si possono nascondere', ! str_contains( $html, 'mo-car-filter' ) && ! str_contains( $html, 'mo-car-allbtn' ) && ! str_contains( $html, 'mo-statement' ) );
	// Immagine verticale del carosello al posto della copertina
	update_post_meta( $forno->ID, '_mo_carosello_img', $jpg );
	$html = do_shortcode( '[mo_carosello]' );
	check( 'Carosello: usa l’immagine del carosello se c’è', str_contains( $html, wp_basename( (string) wp_get_attachment_image_url( $jpg, 'large' ) ) ) );
	delete_post_meta( $forno->ID, '_mo_carosello_img' );
	// Pagina del progetto
	$html = mo_progetto_pagina_html( $forno );
	check( 'Pagina progetto: titolo, testi, racconto, 3 immagini, precedente e successivo', str_contains( $html, '<h1 class="mo-prj-title">Forno Aurora</h1>' ) && 3 === substr_count( $html, 'class="mo-prj-block"' ) && strpos( $html, 'mo-prj-blocks' ) < strpos( $html, 'mo-prj-body' ) && ! str_contains( $html, 'mo-prj-badge' ) && ! str_contains( $html, 'mo-prj-tipo' ) && str_contains( $html, 'come è nato' ) && 3 === substr_count( $html, 'class="mo-prj-img' ) && str_contains( $html, 'mo-prj-near--prec' ) && str_contains( $html, 'mo-prj-near--succ' ) );
	$html = mo_progetti_archivio_html();
	$senza = ! str_contains( $html, 'mo-prjs-filter' );
	update_option( 'moveon_settings', array_merge( (array) get_option( 'moveon_settings', array() ), array( 'filtri_progetti' => 1 ) ) );
	$html = mo_progetti_archivio_html();
	check( 'Pagina Progetti: tutte le card; filtri spenti di serie, accesi con l impostazione (1.16.11)', $senza && $n === substr_count( $html, 'class="mo-prjs-card"' ) && str_contains( $html, 'mo-prjs-filter' ) );
	// Riquadro nel pannello: immagine del carosello e immagini del progetto con Sostituisci e ×
	ob_start();
	mo_progetto_metabox( $forno );
	$box = (string) ob_get_clean();
	check( 'Pannello: immagine del carosello e immagini con Sostituisci e ×', str_contains( $box, 'name="mo_carosello_img"' ) && 3 === substr_count( $box, 'mo-galleria-voce' ) && 3 === substr_count( $box, 'mo-galleria-sostituisci' ) && 3 === substr_count( $box, 'mo-galleria-togli' ) && str_contains( $box, 'mo-aggiungi-galleria' ) );
	// Salvataggio: nuovo ordine, un'immagine tolta, immagine del carosello scelta
	$prima = get_post_meta( $forno->ID, '_mo_galleria', true );
	$ids   = array_map( 'intval', explode( ',', $prima ) );
	wp_set_current_user( 1 );
	$_POST = array(
		'mo_progetto_nonce' => wp_create_nonce( 'mo_progetto_salva' ),
		'mo_area'           => 'branding',
		'mo_tipo'           => get_post_meta( $forno->ID, '_mo_tipo', true ),
		'mo_richiesta'      => get_post_meta( $forno->ID, '_mo_richiesta', true ),
		'mo_lavoro'         => get_post_meta( $forno->ID, '_mo_lavoro', true ),
		'mo_risultato'      => get_post_meta( $forno->ID, '_mo_risultato', true ),
		'mo_galleria'       => $ids[2] . ',' . $ids[0],
		'mo_carosello_img'  => (string) $jpg,
		'mo_evidenza'       => '1',
	);
	do_action( 'save_post_' . MO_CPT, $forno->ID );
	check( 'Pannello: salva ordine e immagini tolte, e l’immagine del carosello', $ids[2] . ',' . $ids[0] === get_post_meta( $forno->ID, '_mo_galleria', true ) && (int) $jpg === (int) get_post_meta( $forno->ID, '_mo_carosello_img', true ) );
	$_POST['mo_galleria'] = $prima;
	$_POST['mo_carosello_img'] = '';
	do_action( 'save_post_' . MO_CPT, $forno->ID );
	check( 'Pannello: immagine del carosello rimossa', '' === get_post_meta( $forno->ID, '_mo_carosello_img', true ) && $prima === get_post_meta( $forno->ID, '_mo_galleria', true ) );
	$_POST = array();
	wp_set_current_user( 0 );
	// Progetto nascosto: niente pagina per i visitatori
	$codice = function ( $url ) {
		$ctx = stream_context_create( array( 'http' => array( 'ignore_errors' => true, 'timeout' => 10 ) ) );
		@file_get_contents( $url, false, $ctx ); // phpcs:ignore
		return isset( $http_response_header[0] ) && preg_match( '#\s(\d{3})\s#', $http_response_header[0], $m ) ? (int) $m[1] : 0;
	};
	$url = get_permalink( $forno );
	check( 'Pagina del progetto visibile', 200 === $codice( $url ), $url );
	update_post_meta( $forno->ID, '_mo_evidenza', '0' );
	check( 'Progetto nascosto: la sua pagina non si apre (404)', 404 === $codice( $url ) );
	update_post_meta( $forno->ID, '_mo_evidenza', '1' );
}
check( 'Vecchio Portfolio tolto: non è più tra gli elementi e la sua riga non mostra niente', ! in_array( 'mo_portfolio', array_column( $GLOBALS['mo_vc'], 'base' ), true ) && '' === trim( do_shortcode( '[mo_portfolio modalita="ordine"]' ) ) );
check( 'Il carosello è il Portfolio: nome dell’elemento e ancora #portfolio', in_array( 'MoveOn · Portfolio', array_column( $GLOBALS['mo_vc'], 'name' ), true ) && str_contains( do_shortcode( '[mo_carosello]' ), 'id="portfolio"' ) );
$html = do_shortcode( '[mo_hero]' );
check( 'Hero: di serie immagini a tutto schermo (3 di prova), settori e pausa, senza lampadina', 3 === substr_count( $html, 'class="mo-hs-slide' ) && 3 === substr_count( $html, 'class="mo-hs-dot' ) && str_contains( $html, 'mo-hs-pausa' ) && ! str_contains( $html, 'mo-bulb' ) && str_contains( $html, 'data-durata="6"' ) );
$html = do_shortcode( '[mo_hero stile="lampadina"]' );
check( 'Hero: la vecchia lampadina in pixel è stata tolta, chi l’aveva scelta vede le immagini', ! str_contains( $html, 'mo-bulb' ) && str_contains( $html, 'mo-hs-slide' ) );
$html = do_shortcode( '[mo_hero slide="' . rawurlencode( wp_json_encode( array( array( 'settore' => 'Stampa', 'immagine' => (string) $jpg, 'posizione' => '30% 70%' ) ) ) ) . '" scurimento="60" transizione="dissolvenza" durata="10"]' );
check( 'Hero: immagine scelta, punto focale, velo e tempi; con una sola immagine niente settori', str_contains( $html, wp_basename( (string) wp_get_attachment_image_url( $jpg, '2048x2048' ) ) ) && str_contains( $html, 'object-position:30% 70%' ) && str_contains( $html, '--mo-hs-velo:0.6' ) && str_contains( $html, 'data-transizione="dissolvenza"' ) && str_contains( $html, 'data-durata="10"' ) && ! str_contains( $html, 'mo-hs-nav' ) );
/* 12) Pagine pronte, home leggera, testi */
check( 'Indirizzi «/pagina/» verso le pagine di questo sito (anche in /nuovo)', home_url( '/chi-sono/' ) === mo_href( '/chi-sono/' ) && '#contatti' === mo_href( '#contatti' ) && 'https://esempio.it/x' === mo_href( 'https://esempio.it/x' ) );
$html = do_shortcode( '[mo_servizi]' );
check( 'Servizi: 5 schede con «Scopri di più» in home, Gestionali compresi (la Formazione solo nella pagina Servizi), niente App WebView', 5 === substr_count( $html, 'class="mo-svc-more"' ) && ! str_contains( $html, 'App WebView' ) && str_contains( $html, 'href="' . home_url( '/servizi/grafica/' ) . '"' ) );
check( 'Modulo contatti: niente App tra le scelte, «consigliami» c’è', ! str_contains( do_shortcode( '[mo_contatti]' ), '<option>App' ) && str_contains( do_shortcode( '[mo_contatti]' ), 'consigliami' ) );
$html = do_shortcode( '[mo_situazioni]' );
check( 'Non sai da dove partire?: situazioni con il messaggio per il modulo', 6 === substr_count( $html, 'class="mo-si-card"' ) && str_contains( $html, 'data-messaggio="Ciao, la mia situazione è: «Apro una nuova attività»' ) );
check( 'Recensioni di serie: segnaposto chiaramente finti', str_contains( do_shortcode( '[mo_recensioni]' ), '[Nome Cognome]' ) );
$web = do_shortcode( '[mo_lavori area="web"]' );
check( 'Progetti scelti: solo l’area chiesta, e niente sezione se non ci sono progetti', str_contains( $web, 'Studio Legale Ferri' ) && ! str_contains( $web, 'Forno Aurora' ) && '' === do_shortcode( '[mo_lavori area="inesistente"]' ) );
$prima = count( mo_crea_pagine() );
check( 'Crea le pagine: già presenti → nessun doppione', 0 === $prima );
$chi = mo_pagina_pronta( 'chi-sono' );
check( 'Pagina Chi sono: modello MoveOn ed elementi in righe WPBakery', $chi && MO_TEMPLATE === get_page_template_slug( $chi ) && str_contains( $chi->post_content, '[mo_numeri' ) && str_contains( $chi->post_content, '[vc_row full_width="stretch_row_content_no_spaces"' ) );
$graf = mo_pagina_pronta( 'grafica' );
check( 'Pagine dei servizi figlie di Servizi: /servizi/grafica/', $graf && str_ends_with( (string) get_permalink( $graf ), '/servizi/grafica/' ) );
$voci = wp_get_nav_menu_items( wp_get_nav_menu_object( 'MoveOn · menu con le pagine' ) );
$figli = array_filter( (array) $voci, fn( $v ) => (int) $v->menu_item_parent );
check( 'Menu con le pagine: 4 voci principali e 6 servizi a tendina (Gestionali compresi)', 10 === count( (array) $voci ) && 6 === count( $figli ) );
// Alleggerisci la home, su una pagina di prova
$vera = (int) get_option( 'page_on_front' );
$tmp  = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Prova home', 'post_content' => mo_riga( '[mo_hero]' ) . mo_riga( '[mo_chi_siamo etichetta="Chi siamo"]' ) . mo_riga( '[mo_servizi]' ) . mo_riga( '[mo_contatti]' ) ) );
update_option( 'page_on_front', $tmp );
$r1   = mo_alleggerisci_home();
$c1   = get_post( $tmp )->post_content;
$r2   = mo_alleggerisci_home();
update_option( 'page_on_front', $vera );
wp_delete_post( $tmp, true );
check( 'Alleggerisci la home: Chi sono breve e «Non sai da dove partire?» dopo i Servizi; la seconda volta niente', 2 === count( $r1['fatto'] ?? array() ) && ! str_contains( $c1, '[mo_chi_siamo' ) && strpos( $c1, '[mo_situazioni]' ) > strpos( $c1, '[mo_servizi]' ) && strpos( $c1, '[mo_situazioni]' ) < strpos( $c1, '[mo_contatti]' ) && ! ( $r2['fatto'] ?? array() ) );
check( 'Link alle sezioni: nelle pagine normali restano «#sezione»', '#contatti' === mo_link_sezione( '#contatti' ) );

/* 11) Sfondi delle pagine dei progetti (MoveOn → Impostazioni) */
$sp = mo_sfondo_pulito( array( 'sfondo_colore' => 'red;}body{x', 'sfondo_testi' => 'viola', 'sfondo_opacita' => 300, 'sfondo_dimensione' => 'enorme', 'sfondo_img' => 999999, 'sfumatura' => 5000 ) );
check( 'Sfondi: valori sbagliati scartati', '' === $sp['sfondo_colore'] && '' === $sp['sfondo_testi'] && 30 === $sp['sfondo_opacita'] && 'cover' === $sp['sfondo_dimensione'] && 0 === $sp['sfondo_img'] && 600 === $sp['sfumatura'], wp_json_encode( $sp ) );
$di_serie = $forno ? mo_progetto_pagina_html( $forno ) : '';
check( 'Sfondi: di serie nessun livello in più', $forno && ! str_contains( $di_serie, 'mo-bg' ) );
update_option( 'moveon_sfondi', array(
	'progetto_testa' => array( 'sfondo_colore' => '#f5efe6', 'sfondo_testi' => 'scuri', 'sfondo_img' => $jpg, 'sfondo_opacita' => 25 ),
	'progetto_corpo' => array( 'sfondo_colore' => '#1e293b', 'sfondo_testi' => 'chiari' ),
	'progetti_testa' => array( 'sfondo_img' => $jpg, 'sfondo_opacita' => 40, 'sfondo_dimensione' => 'contain', 'sfondo_posizione' => '50% 0%', 'sfumatura' => 160 ),
	'progetti_corpo' => array( 'sfondo_colore' => '#fef3c7', 'sfondo_testi' => 'scuri' ),
) );
if ( $forno ) {
	$html = mo_progetto_pagina_html( $forno );
	$testa = substr( $html, 0, (int) strpos( $html, 'mo-prj-body' ) );
	$corpo = substr( $html, (int) strpos( $html, 'mo-prj-body' ) );
	check( 'Sfondi: parte alta del progetto con colore, testi scuri e immagine al 25%', str_contains( $testa, 'background-color:#f5efe6' ) && str_contains( $testa, 'data-testi="scuri"' ) && str_contains( $testa, 'opacity:0.25' ) );
	check( 'Sfondi: contenuto del progetto con colore e testi chiari (dietro anche la copertina)', str_contains( $corpo, 'background-color:#1e293b' ) && str_contains( $corpo, 'data-testi="chiari"' ) && strpos( $corpo, 'mo-bg--colore' ) < strpos( $corpo, 'mo-prj-cover' ) );
	$altro = get_posts( array( 'post_type' => MO_CPT, 'name' => 'hotel-belvedere', 'numberposts' => 1 ) )[0] ?? null;
	check( 'Sfondi: valgono per tutti i progetti', $altro && str_contains( mo_progetto_pagina_html( $altro ), 'background-color:#f5efe6' ) );
}
$html = mo_progetti_archivio_html();
check( 'Sfumatura: 160 px sotto il contenuto per la parte alta della pagina Progetti', str_contains( $html, 'mo-prj-head mo-prjs-head mo-sfuma' ) && str_contains( $html, 'style="--mo-sfumatura:160px"' ) );
check( 'Pagina Progetti: i filtri (se accesi) stanno sopra le card, non nella parte alta', strpos( $html, 'mo-prjs-filter' ) > strpos( $html, 'mo-prjs-body' ) && strpos( $html, 'mo-prjs-filter' ) < strpos( $html, 'mo-prjs-grid' ) );
$o = (array) get_option( 'moveon_settings', array() ); unset( $o['filtri_progetti'] ); update_option( 'moveon_settings', $o );
check( 'Sfumatura: senza valore nessuna sfumatura', $forno && ! str_contains( mo_progetto_pagina_html( $forno ), 'mo-sfuma' ) );
check( 'Sfondi: pagina Progetti, immagine «intera» in alto e colore dell’elenco', str_contains( $html, 'background-size:contain' ) && str_contains( $html, 'background-position:50% 0%' ) && str_contains( $html, 'opacity:0.4' ) && str_contains( $html, 'background-color:#fef3c7' ) );
$pagina = $forno ? (string) @file_get_contents( get_permalink( $forno ) ) : ''; // phpcs:ignore
check( 'Sfondi: parte alta chiara → header con logo e testi scuri', (bool) preg_match( '/<html[^>]*class="[^"]*\bmo-testa-chiara\b/', $pagina ) );
$arch = (string) @file_get_contents( mo_progetti_url() ); // phpcs:ignore
check( 'Sfondi: parte alta scura → header come sempre', ! str_contains( $arch, 'mo-testa-chiara' ) && str_contains( $arch, 'mo-bg--foto' ) );
delete_option( 'moveon_sfondi' );
if ( ! function_exists( 'mo_admin_impostazioni' ) ) {
	require_once MOVEON_DIR . 'includes/admin.php'; // il pannello si carica solo nella bacheca
	require_once ABSPATH . 'wp-admin/includes/template.php';
}
ob_start();
mo_admin_impostazioni();
$imp = (string) ob_get_clean();
check( 'Impostazioni: 4 zone di sfondo con colore, testi, immagine, opacità, dimensione, posizione', 4 === substr_count( $imp, 'class="mo-sfondo-zona"' ) && 4 === substr_count( $imp, '[sfondo_opacita]' ) && 4 === substr_count( $imp, 'class="mo-colore"' ) && 4 === substr_count( $imp, '[sfondo_posizione]' ) );
check( 'Impostazioni: sfumatura in basso solo per le due parti alte', 2 === substr_count( $imp, '[sfumatura]' ) );

// 1.5.0: situazioni, garanzie, Chi sono breve, video di sfondo
check( 'Non sai da dove partire?: 6 situazioni di serie', 6 === substr_count( mo_render_situazioni( array() ), 'class="mo-si-card"' ) );
$g = mo_render_garanzie( array() );
preg_match_all( '/data-icona="([a-z]+)"/', $g, $ic );
check( 'Garanzie: 6 icone diverse in automatico', 6 === count( $ic[1] ) && 6 === count( array_unique( $ic[1] ) ) && ! str_contains( $g, '{{' ) );
$scelte = rawurlencode( wp_json_encode( array( array( 'titolo' => 'A', 'testo' => 'a', 'icona' => 'stella' ), array( 'titolo' => 'B', 'testo' => 'b' ), array( 'titolo' => 'C', 'testo' => 'c', 'icona' => 'inventata' ) ) ) );
preg_match_all( '/data-icona="([a-z]+)"/', mo_render_garanzie( array( 'garanzie' => $scelte ) ), $ic2 );
check( 'Garanzie: icona scelta rispettata, le altre in ordine', array( 'stella', 'calendario', 'revisioni' ) === $ic2[1], implode( ',', $ic2[1] ) );
$cb = mo_render_chi_breve( array() );
check( 'Chi sono breve: etichetta prima delle colonne, animazione di serie', strpos( $cb, 'mo-overline-h2' ) < strpos( $cb, 'mo-cb-grid' ) && str_contains( $cb, 'data-anima="tutto"' ) && 2 === substr_count( $cb, '>25<' ) );
check( 'Chi sono breve: animazione sconosciuta → quella di serie', str_contains( mo_render_chi_breve( array( 'animazione' => 'x' ) ), 'data-anima="tutto"' ) && str_contains( mo_render_chi_breve( array( 'animazione' => 'nessuna' ) ), 'data-anima="nessuna"' ) );
check( 'Video: indirizzo completo, del sito (/wp-content/…) o niente', 'https://esempio.it/v.mp4' === mo_video_url( 'https://esempio.it/v.mp4' ) && home_url( '/wp-content/uploads/v.mp4' ) === mo_video_url( '/wp-content/uploads/v.mp4' ) && '' === mo_video_url( 'javascript:alert(1)' ) && '' === mo_video_url( '' ) );
$img_id = (int) get_posts( array( 'post_type' => 'attachment', 'post_mime_type' => 'image', 'numberposts' => 1, 'fields' => 'ids' ) )[0];
check( 'Video: il numero di un’immagine non vale come video', '' === mo_video_url( (string) $img_id ) );
$sv = mo_sfondo_html( array( 'sfondo_video' => '/wp-content/uploads/v.mp4', 'sfondo_video_opacita' => '70', 'sfondo_sfumatura' => 'entrambi', 'sfondo_sfumatura_ampiezza' => '55', 'sfondo_posizione' => '30% 20%', 'sfondo_video_telefono' => 'no' ) );
check( 'Video: livello con video muto in ciclo, caricamento rimandato, opacità, sfumatura, posizione', str_contains( $sv, 'class="mo-bg mo-bg--video"' ) && str_contains( $sv, 'muted loop playsinline' ) && str_contains( $sv, 'preload="none"' ) && str_contains( $sv, 'data-src="' . home_url( '/wp-content/uploads/v.mp4' ) . '"' ) && ! str_contains( $sv, ' src=' ) && str_contains( $sv, 'opacity:0.7' ) && str_contains( $sv, 'data-sfuma="entrambi"' ) && str_contains( $sv, '--mo-sf-amp:55%' ) && str_contains( $sv, 'object-position:30% 20%' ) && str_contains( $sv, 'data-telefono="no"' ), $sv );
$sd = mo_sfondo_html( array( 'sfondo_video' => 'https://esempio.it/v.mp4', 'sfondo_sfumatura' => 'basso' ) );
check( 'Video: opacità e ampiezza di serie (40% e media)', str_contains( $sd, 'opacity:0.4' ) && str_contains( $sd, '--mo-sf-amp:35%' ) && ! str_contains( $sd, 'data-telefono' ) );
check( 'Video: la sfumatura vale anche per l’immagine', str_contains( mo_sfondo_html( array( 'sfondo_img' => (string) $img_id, 'sfondo_sfumatura' => 'alto' ) ), 'data-sfuma="alto"' ) && ! str_contains( mo_sfondo_html( array( 'sfondo_img' => (string) $img_id ) ), 'data-sfuma' ) );
check( 'Video: tutti gli elementi hanno video e sfumatura nella scheda Sfondo', 19 === count( array_filter( mo_blocks(), fn( $b ) => in_array( 'sfondo_video', array_column( $b['params'], 'param_name' ), true ) && in_array( 'sfondo_sfumatura', array_column( $b['params'], 'param_name' ), true ) ) ) );
$zp = mo_sfondo_pulito( array( 'sfondo_video' => 'javascript:x', 'sfondo_video_opacita' => '500', 'sfondo_sfumatura' => 'boh' ) );
check( 'Sfondi dei progetti: video, opacità e sfumatura ripuliti', '' === $zp['sfondo_video'] && 100 === $zp['sfondo_video_opacita'] && '' === $zp['sfondo_sfumatura'] && '35' === $zp['sfondo_sfumatura_ampiezza'] );
check( 'Impostazioni: video e sfumatura in ognuna delle 4 zone', 4 === substr_count( $imp, '[sfondo_video]' ) && 4 === substr_count( $imp, 'mo-scegli-video' ) && 4 === substr_count( $imp, '[sfondo_sfumatura]' ) );

// 1.6.0: Chi sono con foto, sfondo che cambia scorrendo
$cbf = mo_render_chi_breve( array( 'immagine' => (string) $img_id, 'immagine_pos' => '40% 20%' ) );
check( 'Chi sono breve: foto tra la frase e il titolo, con il punto focale', str_contains( $cbf, 'class="mo-cb-img"' ) && str_contains( $cbf, 'object-position:40% 20%' ) && strpos( $cbf, 'mo-cb-frase' ) < strpos( $cbf, 'mo-cb-img' ) && strpos( $cbf, 'mo-cb-img' ) < strpos( $cbf, 'mo-sec-title' ) );
check( 'Chi sono breve: senza foto niente riquadro', ! str_contains( mo_render_chi_breve( array() ), 'mo-cb-img' ) );
check( 'Sfondo che cambia scorrendo: spento di serie', 0 === mo_defaults()['settings']['sfondo_scorre'] && ! mo_sfondo_scorre() );
$_GET['mo_scorre'] = '1';
$anteprima = mo_sfondo_scorre();
unset( $_GET['mo_scorre'] );
check( 'Sfondo che cambia scorrendo: anteprima con ?mo_scorre=1', $anteprima );
check( 'Impostazioni: casella «Sfondo che cambia scorrendo»', str_contains( $imp, 'name="mo[sfondo_scorre]"' ) );

// 1.7.0: hero con immagine fissa e nuove transizioni
$hs = mo_render_hero( array() );
check( 'Hero: di serie la transizione «Cubi 3D»', str_contains( $hs, 'data-transizione="cubi"' ) && str_contains( $hs, 'mo-hs-nav' ) );
check( 'Hero: transizione «Portale» e valore sconosciuto → «Cubi 3D»', str_contains( mo_render_hero( array( 'transizione' => 'portale' ) ), 'data-transizione="portale"' ) && str_contains( mo_render_hero( array( 'transizione' => 'boh' ) ), 'data-transizione="cubi"' ) );
$hf = mo_render_hero( array( 'stile' => 'fissa', 'fissa_img' => (string) $img_id, 'fissa_pos' => '20% 30%' ) );
check( 'Hero «Immagine fissa»: una sola foto, la sua, con il punto focale, senza settori', 1 === substr_count( $hf, 'class="mo-hs-slide' ) && str_contains( $hf, 'object-position:20% 30%' ) && ! str_contains( $hf, 'mo-hs-nav' ) );
check( 'Hero «Immagine fissa» senza foto: usa la prima delle slide', 1 === substr_count( mo_render_hero( array( 'stile' => 'fissa' ) ), 'class="mo-hs-slide' ) );

// 1.8.0: colori principali numerati
check( 'Colori: 10 colori principali numerati, di serie nessun CSS in più', 10 === count( mo_colori_base() ) && '' === mo_colori_css() && '#223ab8' === mo_colori()[1] );
mo_colori_salva( array( 1 => '#0F5C4D', 3 => 'rosso', 6 => '#f59e0b', 7 => '#abc' ) );
$salvati = get_option( 'moveon_colori' );
check( 'Colori: si salvano solo quelli cambiati e validi (anche #abc)', array( 1 => '#0f5c4d', 7 => '#aabbcc' ) === $salvati, wp_json_encode( $salvati ) );
check( 'Colori: CSS con le sole variabili cambiate', ':root{--mo-c1:#0f5c4d;--mo-c7:#aabbcc}' === mo_colori_css(), mo_colori_css() );
mo_colori_salva( array(), true );
check( 'Colori: «Ripristina» torna a quelli di serie', '' === mo_colori_css() && array() === get_option( 'moveon_colori' ) );
ob_start();
mo_admin_colori();
$col = (string) ob_get_clean();
check( 'Colori: scheda nel pannello con i 10 colori numerati e il selettore', 10 === substr_count( $col, 'class="mo-colore" name="mo_colori[' ) && str_contains( $col, 'Ripristina i colori di serie' ) );
$css = (string) file_get_contents( MOVEON_DIR . 'assets/css/moveon.css' );
$fuori = 0;
foreach ( mo_colori_base() as $n => $c ) {
	$fuori += substr_count( strtolower( $css ), $c['colore'] ) - 1; // una volta sola: nella definizione di --mo-cN
}
check( 'Colori: nel CSS i colori principali passano tutti dalle variabili --mo-c1 … --mo-c10', 0 === $fuori && str_contains( mo_pixels( 'shield' ), 'var(--mo-c' ), (string) $fuori );

// 1.9.0: la Pausa emozionale dentro il «Chi sono»
$cb9 = mo_render_chi_breve( array() );
check( 'Chi sono: di serie sfondo animato e foto che si apre con la frase', str_contains( $cb9, 'class="mo-emo-canvas mo-cb-canvas"' ) && str_contains( $cb9, 'class="mo-cb-apertura"' ) && str_contains( $cb9, 'mo-cb--apertura' ) && str_contains( $cb9, 'si ricordano.' ) );
check( 'Chi sono: «Sfondo animato: No» e «Foto che si apre: No»', ! str_contains( mo_render_chi_breve( array( 'sfondo_animato' => 'no' ) ), 'mo-cb-canvas' ) && ! str_contains( mo_render_chi_breve( array( 'apertura' => 'no' ) ), 'mo-cb-apertura' ) );
check( 'Chi sono: foto e punto focale scelti, frase tolta con il trattino', str_contains( $f9 = mo_render_chi_breve( array( 'apertura_img' => (string) $img_id, 'apertura_pos' => '30% 60%', 'apertura_frase' => '-' ) ), 'object-position:30% 60%' ) && ! str_contains( $f9, 'mo-emo-text' ) );
$GLOBALS['post'] = (object) array( 'ID' => 0, 'post_content' => '[mo_chi_breve][mo_pausa]', 'post_type' => 'page', 'filter' => 'raw' );
$GLOBALS['post'] = new WP_Post( $GLOBALS['post'] );
$GLOBALS['post'] = new WP_Post( (object) array( 'ID' => 0, 'post_content' => '[mo_chi_breve][mo_pausa frase="Ciao|mondo" punto_focale="20% 10%"]', 'post_type' => 'page', 'filter' => 'raw' ) );
$cbp = mo_render_chi_breve( array() );
check( 'Chi sono: se nella pagina c’è ancora la Pausa, prende la sua foto e la sua frase', str_contains( $cbp, 'mo-cb-apertura' ) && str_contains( $cbp, 'Ciao' ) && str_contains( $cbp, 'object-position:20% 10%' ) );
check( 'Pausa nella stessa pagina del Chi sono: non si mostra (solo un segnaposto per nascondere la riga)', '<span class="mo-pausa-unita" hidden></span>' === mo_render_pausa( array() ) );
check( 'Chi sono: frase scelta nel Chi sono vince su quella della Pausa', str_contains( mo_render_chi_breve( array( 'apertura_frase' => 'Mia' ) ), '>Mia<' ) );
$GLOBALS['post'] = new WP_Post( (object) array( 'ID' => 0, 'post_content' => '[mo_chi_breve apertura="no"][mo_pausa]', 'post_type' => 'page', 'filter' => 'raw' ) );
check( 'Chi sono senza foto che si apre: la Pausa resta visibile', str_contains( mo_render_pausa( array() ), 'mo-emo' ) );
unset( $GLOBALS['post'] );
check( 'Home di serie: la Pausa non c’è più come sezione a sé', ! in_array( 'pausa', mo_home_elementi(), true ) );
$prima = '[vc_row full_width="stretch_row_content_no_spaces"][vc_column][mo_chi_breve numero="30"][/vc_column][/vc_row][vc_row][vc_column][mo_pausa foto="12" punto_focale="40% 20%" frase="Ciao|mondo"][/vc_column][/vc_row][vc_row][vc_column][mo_servizi][/vc_column][/vc_row]';
$dopo  = mo_unisci_pausa( $prima );
check( 'Alleggerisci la home: la Pausa entra nel Chi sono (foto, punto focale, frase) e la sua riga sparisce', str_contains( $dopo, '[mo_chi_breve numero="30" apertura_img="12" apertura_pos="40% 20%" apertura_frase="Ciao|mondo"]' ) && ! str_contains( $dopo, 'mo_pausa' ) && 2 === substr_count( $dopo, '[vc_row' ), $dopo );
check( 'Alleggerisci la home: senza Pausa o senza Chi sono non cambia niente', '[mo_chi_breve]' === mo_unisci_pausa( '[mo_chi_breve]' ) && '[mo_pausa]' === mo_unisci_pausa( '[mo_pausa]' ) );

// 1.10.0: ordine dei servizi e dati per Google
$chiavi = function ( $schede ) { return implode( ',', array_map( 'mo_chiave_servizio', $schede ) ); };
$col    = function ( $schede ) { return implode( ',', array_column( $schede, 'colore' ) ); };
check( 'Servizi di serie: Social, Siti web, Grafica, Stampa, Gestionali in home; pagina Servizi con la Formazione in fondo', 'social,siti-web,grafica,stampa,gestionali' === $chiavi( mo_defaults()['servizi']['servizi'] ) && 'social,siti-web,grafica,stampa,gestionali,formazione' === $chiavi( mo_schede_servizi_tutte() ) && 'social,siti-web,grafica,stampa,gestionali,formazione' === implode( ',', array_keys( mo_servizi_pagine() ) ) );
$vecchie = array(
	array( 'nome' => 'G', 'link' => '/servizi/grafica/', 'colore' => 'bianco' ),
	array( 'nome' => 'W', 'link' => '/servizi/siti-web/', 'colore' => 'blu' ),
	array( 'nome' => 'Mio', 'link' => '#contatti', 'colore' => 'navy' ),
	array( 'nome' => 'S', 'link' => '/servizi/social/', 'colore' => 'grigio' ),
	array( 'nome' => 'T', 'link' => '/servizi/stampa/', 'colore' => 'blu' ),
	array( 'nome' => 'F', 'link' => '/servizi/formazione/', 'colore' => 'bianco' ),
);
$home10 = mo_riordina_schede( $vecchie, false );
$tutte10 = mo_riordina_schede( $vecchie, true );
check( 'Metti in ordine i servizi: nuovo ordine, colori al loro posto, schede proprie in fondo, Formazione solo nella pagina Servizi', 'social,siti-web,grafica,stampa,gestionali,' === $chiavi( $home10 ) && 'bianco,blu,navy,grigio,blu,bianco' === $col( $home10 ) && 'Mio' === $home10[5]['nome'] && 'social,siti-web,grafica,stampa,gestionali,formazione,' === $chiavi( $tutte10 ) && 'navy' === $tutte10[6]['colore'], $chiavi( $home10 ) . ' / ' . $col( $home10 ) );
$sc10 = '[vc_row][vc_column][mo_servizi etichetta="X" servizi="' . rawurlencode( wp_json_encode( $vecchie ) ) . '"][/vc_column][/vc_row]';
$out10 = mo_ordina_servizi_testo( $sc10, false );
preg_match( '/\[mo_servizi\b([^\]]*)\]/', $out10, $m10 );
$a10 = shortcode_parse_atts( trim( $m10[1] ) );
check( 'Metti in ordine i servizi: lo shortcode della home cambia solo le schede (gli altri campi restano)', 'X' === ( $a10['etichetta'] ?? '' ) && 'social,siti-web,grafica,stampa,gestionali,' === $chiavi( mo_group( $a10['servizi'] ?? '' ) ) && $out10 === mo_ordina_servizi_testo( $out10, false ) );
check( 'Metti in ordine i servizi: home con i testi di serie non cambia; pagina Servizi riceve tutte le schede', '[mo_servizi]' === mo_ordina_servizi_testo( '[mo_servizi]', false ) && str_contains( mo_ordina_servizi_testo( '[mo_servizi]', true ), 'formazione' ) );
check( 'Zona di serie: Pescara per primo e i comuni entro 30 km', 'Pescara' === mo_zona()[0] && count( mo_zona() ) >= 20 && in_array( 'Città Sant\'Angelo', mo_zona(), true ) );
$rm = array( 'WebSite' => array( '@id' => home_url( '/#website' ) ), 'publisher' => array( '@type' => 'Organization', '@id' => home_url( '/#organization' ), 'name' => 'Da Rank Math', 'areaServed' => 'Già scelta' ) );
$rm2 = mo_aggiungi_a_rank_math( $rm );
check( 'Rank Math: zona e servizi entrano nella sua scheda dell’attività, senza cambiare quello che c’è già', 'Da Rank Math' === $rm2['publisher']['name'] && 'Già scelta' === $rm2['publisher']['areaServed'] && 6 === count( $rm2['publisher']['hasOfferCatalog']['itemListElement'] ) && ! isset( $rm2['WebSite']['hasOfferCatalog'] ) );
unset( $GLOBALS['mo_dati_google_fatti'] );
$dg10 = mo_dati_google();
check( 'Senza Rank Math: scheda propria con telefono, email, comune senza via', 'ProfessionalService' === $dg10['@type'] && ! empty( $dg10['telephone'] ) && ! empty( $dg10['email'] ) && 'Pescara' === $dg10['address']['addressLocality'] && ! isset( $dg10['address']['streetAddress'] ) );

// 1.11.0: Google Analytics solo dopo il consenso
check( 'Analytics: ID controllato (G-…, maiuscole), quelli sbagliati diventano vuoti', 'G-MBM70CV9SC' === mo_analytics_id( ' g-mbm70cv9sc ' ) && '' === mo_analytics_id( 'UA-1234-1' ) && '' === mo_analytics_id( 'G-<script>' ) && '' === mo_analytics_id( '' ) );
$ga = mo_analytics_codice( 'G-ABC1234' );
check( 'Analytics: consenso negato di serie, gtag.js caricato solo dopo il consenso', str_contains( $ga, "analytics_storage:'denied'" ) && str_contains( $ga, '"G-ABC1234"' ) && ! str_contains( $ga, '<script async src=' ) && str_contains( $ga, "analytics_storage==='granted'" ) );

// 1.11.1: esito dell'email di avviso nella copia della richiesta
check( 'Richieste dal sito: scritto a chi è partita l’email o perché non è partita', str_contains( mo_esito_email( true, 'info@x.it' ), 'spedita a info@x.it' ) && str_contains( mo_esito_email( false, 'info@x.it', 'SMTP Error: Could not authenticate.' ), 'non è partita: SMTP Error: Could not authenticate.' ) );

// 1.11.2: avviso delle richieste anche ad altri indirizzi
check( 'Avviso delle richieste: indirizzi puliti, senza doppioni né indirizzi sbagliati', array( 'a@x.it', 'b@y.com' ) === mo_email_lista( 'a@x.it, b@y.com;A@x.it  non-valido' ) );
$s112 = get_option( 'moveon_settings', array() );
update_option( 'moveon_settings', array_merge( (array) $s112, array( 'email' => 'info@moveonstudio.it', 'email_copia' => 'copia@example.com' ) ) );
check( 'Avviso delle richieste: email principale e copia', array( 'info@moveonstudio.it', 'copia@example.com' ) === mo_destinatari_richieste() );
update_option( 'moveon_settings', $s112 );

// 1.12.0: pannello clienti
check( 'Pannello: ruolo «Cliente del sito» con i soli permessi necessari', ( $r12 = get_role( MO_PANNELLO_RUOLO ) ) && $r12->has_cap( MO_PANNELLO_CAP ) && $r12->has_cap( 'upload_files' ) && ! $r12->has_cap( 'edit_pages' ) && ! $r12->has_cap( 'edit_posts' ) );
$c12 = array_column( mo_pannello_campi( 'hero' ), 'nome' );
check( 'Pannello: campi semplici (niente ancore, link, punti focali, opzioni avanzate)', in_array( 'titolo', $c12, true ) && in_array( 'fissa_img', $c12, true ) && ! array_intersect( array( 'anchor', 'pulsante_link', 'fissa_pos', 'colore_titoli', 'sfondo_video' ), $c12 ), implode( ',', $c12 ) );
$sc12 = '[mo_faq etichetta="Vecchia" anchor="domande" sfondo_colore="#000000"]';
$n12  = mo_pannello_aggiorna_shortcode( $sc12, array( 'etichetta' => 'Nuova "bella" [ok]', 'titolo' => 'Titolo' ) );
check( 'Pannello: nello shortcode cambiano solo i campi modificati, gli altri restano identici', 'Nuova "bella" [ok]' === mo_text( shortcode_parse_atts( substr( $n12, 7, -1 ) )['etichetta'] ) && str_contains( $n12, 'anchor="domande" sfondo_colore="#000000"' ) && str_contains( $n12, 'titolo="Titolo"' ), $n12 );
wp_set_current_user( 1 );
$demo12 = mo_demo_crea( false );
$pid12  = (int) $demo12['pagina'];
$sez12  = mo_pannello_trova_sezioni( (string) get_post( $pid12 )->post_content );
$faq12  = array_search( 'faq', array_column( $sez12, 0 ), true );
check( 'Demo del dentista: pagina con marchio proprio, utente che vede solo quella pagina', $pid12 && is_array( get_post_meta( $pid12, '_mo_marchio', true ) ) && array( $pid12 ) === array_map( 'intval', (array) get_user_meta( (int) $demo12['utente'], 'mo_pagine', true ) ) && false !== $faq12 );
$u12 = (int) $demo12['utente'];
wp_set_current_user( $u12 );
$prima12 = (string) get_post( $pid12 )->post_content;
$res12   = mo_pannello_salva( $pid12, (int) $faq12, array( 'titolo' => "Domande & risposte\n«vere»", 'domande' => array( array( 'domanda' => 'Una?', 'risposta' => 'Sì "certo".' ) ) ) );
$letta12 = mo_pannello_sezione( 'faq', mo_pannello_trova_sezioni( (string) get_post( $pid12 )->post_content )[ $faq12 ][1], (int) $faq12 )['valori'];
check( 'Pannello: il cliente salva una sezione e il testo torna identico (a capo, virgolette, &)', ! is_wp_error( $res12 ) && "Domande & risposte\n«vere»" === $letta12['titolo'] && 'Sì "certo".' === $letta12['domande'][0]['risposta'] && 1 === count( $letta12['domande'] ) );
check( 'Pannello: il cliente non può aprire altre pagine del sito', mo_pannello_puo_pagina( $pid12 ) && ! mo_pannello_puo_pagina( (int) get_option( 'page_on_front' ) ) );
$ric12 = mo_pannello_richieste();
check( 'Pannello: la demo vede solo le richieste di esempio', count( $ric12 ) >= 3 && ! array_filter( $ric12, fn( $r ) => ! get_post_meta( $r['id'], '_mo_demo', true ) && (string) $pid12 !== get_post_meta( $r['id'], '_mo_pagina', true ) ) );
$ann12 = mo_pannello_annulla( $pid12 );
check( 'Pannello: «Annulla l’ultima modifica» riporta la pagina com’era', true === $ann12 && $prima12 === (string) get_post( $pid12 )->post_content );
wp_set_current_user( 0 );
check( 'Pagina con marchio: colori propri e niente motori di ricerca', str_contains( mo_marchio_css( get_post_meta( $pid12, '_mo_marchio', true ) ), '--mo-c1:#0f766e' ) );

// 1.12.1: scelte chiare e campi che dipendono da una scelta
$h121 = array_column( mo_pannello_campi( 'hero' ), null, 'nome' );
check( 'Pannello: «Immagine fissa» solo con l’immagine fissa, le slide solo con le slide; niente «versione precedente»', array( 'fissa' ) === ( $h121['fissa_img']['se']['valori'] ?? null ) && array( 'slide' ) === ( $h121['slide']['se']['valori'] ?? null ) && ! in_array( 'lampadina', array_column( $h121['stile']['opzioni'], 'value' ), true ) );
check( 'Demo: la copertina ha le slide dello studio (non quelle di MoveOn)', str_contains( rawurldecode( (string) get_post( (int) mo_demo()['pagina'] )->post_content ), '"settore":"Prevenzione"' ) );

// 1.13.0: foto per smartphone, misure ideali, protezione degli accessi
$imgs13 = get_posts( array( 'post_type' => 'attachment', 'post_mime_type' => 'image', 'numberposts' => 2, 'fields' => 'ids' ) );
list( $pc13, $tel13 ) = array( (int) $imgs13[0], (int) $imgs13[1] );
$telurl = mo_image( $tel13, '', 'full' )['url'];
$slide13 = rawurlencode( wp_json_encode( array( array( 'settore' => 'A', 'immagine' => (string) $pc13, 'immagine_tel' => (string) $tel13 ), array( 'settore' => 'B', 'immagine' => (string) $pc13 ) ) ) );
$h13 = do_shortcode( '[mo_hero slide="' . $slide13 . '"]' );
check( 'Foto per smartphone: la slide con la versione per telefono ha <source> sotto i 767 px, l’altra no', 1 === substr_count( $h13, '<source media="(max-width: 767px)"' ) && str_contains( $h13, 'srcset="' . esc_url( $telurl ) . '"' ) && 2 === substr_count( $h13, '<picture class="mo-pic">' ) );
$h13f = do_shortcode( '[mo_hero stile="fissa" fissa_img="' . $pc13 . '" fissa_img_tel="' . $tel13 . '"]' );
check( 'Foto per smartphone: anche l’immagine fissa della hero', 1 === substr_count( $h13f, '<source media="(max-width: 767px)"' ) && 1 === substr_count( $h13f, 'class="mo-hs-slide' ) );
$cb13 = do_shortcode( '[mo_chi_breve immagine="' . $pc13 . '" immagine_tel="' . $tel13 . '" apertura_img="' . $pc13 . '" apertura_img_tel="' . $tel13 . '"]' );
check( 'Foto per smartphone: foto e foto che si apre del Chi sono', 2 === substr_count( $cb13, '<source media="(max-width: 767px)"' ) );
$sf13 = mo_sfondo_html( array( 'sfondo_img' => $pc13, 'sfondo_img_tel' => $tel13 ) );
check( 'Foto per smartphone: sfondo della sezione (variabile per il telefono)', str_contains( $sf13, ' data-tel ' ) && str_contains( $sf13, "--mo-bg-tel:url('" . esc_url( $telurl ) . "')" ) );
check( 'Foto per smartphone: senza versione per telefono niente in più', ! str_contains( mo_sfondo_html( array( 'sfondo_img' => $pc13 ) ), 'data-tel' ) && ! str_contains( do_shortcode( '[mo_chi_breve immagine="' . $pc13 . '"]' ), '<source' ) );
check( 'Foto per smartphone: anche negli sfondi delle pagine dei progetti', $tel13 === mo_sfondo_pulito( array( 'sfondo_img_tel' => $tel13 ) )['sfondo_img_tel'] && 0 === mo_sfondo_pulito( array( 'sfondo_img_tel' => 'x' ) )['sfondo_img_tel'] );
$foto13 = array();
foreach ( mo_blocks() as $k13 => $b13 ) {
	foreach ( $b13['params'] as $p13 ) {
		foreach ( 'param_group' === $p13['type'] ? $p13['params'] : array( $p13 ) as $q13 ) {
			if ( 'attach_image' === $q13['type'] && empty( $q13['mo_misura'] ) ) {
				$foto13[] = $k13 . '.' . $q13['param_name'];
			}
		}
	}
}
check( 'Misure ideali: ogni campo foto dice la misura in px', ! $foto13, implode( ', ', $foto13 ) );
$hp13 = array_column( mo_pannello_campi( 'hero' ), null, 'nome' );
$sl13 = array_column( $hp13['slide']['campi'], null, 'nome' );
$cbp13 = array_column( mo_pannello_campi( 'chi_breve' ), null, 'nome' );
check( 'Pannello: misura ideale e versione per smartphone (con le stesse condizioni della foto per computer)', str_contains( $hp13['fissa_img']['misura'] ?? '', '1920 × 1080' ) && array( 'fissa' ) === ( $hp13['fissa_img_tel']['se']['valori'] ?? null ) && isset( $sl13['immagine_tel']['vuota'] ) && array( 'si' ) === ( $cbp13['apertura_img_tel']['se']['valori'] ?? null ) && isset( $cbp13['sfondo_img_tel'] ) );
// Bug della 1.12: la prima modifica in assoluto di una pagina (senza revisioni) non si poteva annullare
wp_set_current_user( 1 );
$np13 = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Prova annulla', 'post_content' => '[mo_faq titolo="Primo titolo"]' ) );
$sv13 = mo_pannello_salva( $np13, 0, array( 'titolo' => 'Titolo cambiato' ) );
$an13 = mo_pannello_annulla( $np13 );
check( 'Pannello: anche la prima modifica di una pagina nuova si può annullare', ! is_wp_error( $sv13 ) && true === $an13 && '[mo_faq titolo="Primo titolo"]' === (string) get_post( $np13 )->post_content, (string) get_post( $np13 )->post_content );
wp_delete_post( $np13, true );
wp_set_current_user( 0 );
$_SERVER['REMOTE_ADDR'] = '203.0.113.' . wp_rand( 1, 250 );
$adm13 = get_user_by( 'login', 'admin' );
for ( $i13 = 0; $i13 < 4; $i13++ ) {
	wp_authenticate( 'admin', 'sbagliata' );
}
$ok13 = wp_authenticate( 'admin', 'prova-moveon-1' );
check( 'Accessi: 4 password sbagliate non bloccano', $ok13 instanceof WP_User );
delete_transient( mo_accessi_chiave() );
for ( $i13 = 0; $i13 < 5; $i13++ ) {
	wp_authenticate( 'admin', 'sbagliata' );
}
$no13 = wp_authenticate( 'admin', 'prova-moveon-1' );
check( 'Accessi: dopo 5 password sbagliate l’accesso è bloccato per 15 minuti, anche con quella giusta', is_wp_error( $no13 ) && 'mo_troppi_tentativi' === $no13->get_error_code() && 15 === mo_accessi_bloccato() && str_contains( $no13->get_error_message(), '15 minuti' ) );
$_SERVER['REMOTE_ADDR'] = '198.51.100.7';
check( 'Accessi: il blocco vale solo per quell’indirizzo internet', wp_authenticate( 'admin', 'prova-moveon-1' ) instanceof WP_User );
$_SERVER['REMOTE_ADDR'] = '203.0.113.1';
delete_transient( 'mo_acc_' . md5( '198.51.100.7' ) );

// 1.14.0: Pausa non più aggiungibile, numero dedicato
$vc14 = array_column( $GLOBALS['mo_vc'], null, 'base' );
check( 'Pausa emozionale: non si può più aggiungere da WPBakery (deprecata), le altre sezioni sì', '1.14.0' === ( $vc14['mo_pausa']['deprecated'] ?? '' ) && ! isset( $vc14['mo_chi_breve']['deprecated'] ) && false === ( $vc14['mo_hero']['show_settings_on_create'] ?? null ) );
check( 'Numero di telefono di serie: quello dedicato a MoveOn', '+39 329 038 9954' === mo_defaults()['settings']['telefono'] && '+39 329 038 9954' === mo_defaults()['settings']['whatsapp'] );

// 1.15.1: scheda finale dei Servizi nascosta di serie (si riaccende), colore «Blu notte»
$sv151 = do_shortcode( '[mo_servizi]' );
$sv151b = do_shortcode( '[mo_servizi finale="si" finale_frase="Frase di prova"]' );
check( 'Servizi: scheda finale nascosta di serie, visibile con «Scheda finale: Visibile»', ! str_contains( $sv151, 'mo-svc-end' ) && str_contains( $sv151b, 'mo-svc-end' ) && str_contains( $sv151b, 'Frase di prova' ) );
$sv151c = do_shortcode( '[mo_servizi servizi="' . rawurlencode( wp_json_encode( array( array( 'nome' => 'A', 'colore' => 'notte' ) ) ) ) . '"]' );
check( 'Servizi: colore «Blu notte» per le schede', str_contains( $sv151c, 'mo-t-navy mo-t-notte' ) );

// 1.16.2: CSS e JavaScript senza caratteri speciali fuori dai commenti (letti giusti con qualsiasi codifica: virgolette delle Recensioni)
$ascii162 = array();
foreach ( array( 'assets/css/moveon.css', 'assets/css/fonts.css', 'assets/js/moveon.js', 'assets/js/admin.js', 'assets/pannello/pannello.js', 'assets/pannello/pannello.css' ) as $f162 ) {
	$t162 = preg_replace( array( '~/\*.*?\*/~s', '~(^|\s)//[^\n]*~' ), array( '', '$1' ), (string) file_get_contents( MOVEON_DIR . $f162 ) );
	if ( preg_match( '/[^\x00-\x7F]/', $t162 ) ) {
		$ascii162[] = $f162;
	}
}
check( 'CSS e JavaScript: nessun carattere speciale fuori dai commenti (niente «â€œ» con codifiche sbagliate)', array() === $ascii162 && str_starts_with( (string) file_get_contents( MOVEON_DIR . 'assets/css/moveon.css' ), '@charset "UTF-8";' ), implode( ', ', $ascii162 ) );

// 1.16.0: tema del sito chiaro, scuro o automatico
$s16 = get_option( 'moveon_settings', array() );
$prova16 = function ( $tema, $vecchia ) use ( $s16 ) {
	$x = $s16;
	unset( $x['tema'] );
	if ( null !== $tema ) { $x['tema'] = $tema; }
	$x['tema_scuro'] = $vecchia;
	update_option( 'moveon_settings', $x );
	return mo_tema_sito() . '|' . mo_tema_attributo();
};
$r16 = array( $prova16( null, 1 ), $prova16( null, 0 ), $prova16( 'scuro', 0 ), $prova16( 'chiaro', 1 ), $prova16( 'auto', 0 ) );
update_option( 'moveon_settings', $s16 );
check( 'Tema del sito: di serie «Sempre scuro» (chiaro se la vecchia casella era spenta); «chiaro», «scuro» e «automatico» danno l’attributo giusto', array( 'scuro| data-theme="dark"', 'chiaro| data-theme="light"', 'scuro| data-theme="dark"', 'chiaro| data-theme="light"', 'auto|' ) === $r16, wp_json_encode( $r16 ) );

// 1.15.0: Gestionali, card con pulsante, demo del pannello pubblica
$g15 = mo_pagina_pronta( 'gestionali' );
check( 'Gestionali: pagina sotto Servizi con i vantaggi del cloud, le due demo e i moduli aggiuntivi', $g15 && str_ends_with( (string) get_permalink( $g15 ), '/servizi/gestionali/' ) && str_contains( stripslashes( rawurldecode( $g15->post_content ) ), '/demo/ristorante/' ) && str_contains( stripslashes( rawurldecode( $g15->post_content ) ), '/demo/dentista/' ) && str_contains( rawurldecode( $g15->post_content ), 'Studi associati' ) );
$siti15 = mo_pagina_pronta( 'siti-web' );
check( 'Aggiungi i Gestionali: riquadro «Prova il pannello» nella pagina Siti web, prima delle domande; seconda volta niente da fare', $siti15 && 1 === substr_count( (string) $siti15->post_content, 'dentista-demo' ) && strpos( $siti15->post_content, 'dentista-demo' ) < strpos( $siti15->post_content, '[mo_faq' ) && array() === mo_aggiungi_gestionali()['fatto'] );
$card15 = do_shortcode( '[mo_punti punti="' . rawurlencode( wp_json_encode( array( array( 'titolo' => 'A', 'testo' => 'B', 'pulsante' => 'Prova', 'link' => '/demo/ristorante/', 'nota' => 'Utente {utente-demo} · {password-demo}' ) ) ) ) . '"]' );
$demo15 = mo_demo_dati_pubblici();
check( 'Punti di forza: pulsante in una nuova scheda e nota con i dati veri della demo', str_contains( $card15, 'href="' . home_url( '/demo/ristorante/' ) . '" target="_blank"' ) && $demo15 && str_contains( $card15, '<small class="mo-pt-nota">Utente dentista-demo</small><small class="mo-pt-nota">' . esc_html( $demo15['password'] ) . '</small>' ) );
check( 'Demo del pannello: ripristino ogni notte programmato', (bool) wp_next_scheduled( 'mo_demo_notte' ) );
$u15 = get_user_by( 'login', MO_DEMO_UTENTE );
$att15 = wp_insert_attachment( array( 'post_title' => 'caricata da un visitatore', 'post_mime_type' => 'image/jpeg', 'post_status' => 'inherit', 'post_author' => $u15->ID ) );
mo_demo_crea( true );
check( 'Demo del pannello: il ripristino toglie le foto caricate dai visitatori e tiene la password', ! get_post( $att15 ) && $demo15['password'] === mo_demo()['password'] );
$req15 = new WP_REST_Request( 'POST', '/moveon/v1/contatti' );
$req15->set_body_params( array( 'nome' => 'Prova Demo', 'email' => 'prova@esempio.it', 'messaggio' => 'Ciao', 'privacy' => '1', 'area' => 'Prima visita', 'pagina' => (string) mo_demo()['pagina'] ) );
$mail15 = 0;
$conta15 = function ( $r ) use ( &$mail15 ) { ++$mail15; return $r; };
add_filter( 'pre_wp_mail', $conta15 );
$_SERVER['REMOTE_ADDR'] = '203.0.113.99';
$res15 = rest_do_request( $req15 );
remove_filter( 'pre_wp_mail', $conta15 );
$ult15 = get_posts( array( 'post_type' => MO_RICHIESTE, 'post_status' => 'any', 'numberposts' => 1, 's' => 'Prova Demo' ) );
check( 'Modulo nella pagina della demo: nessuna email, la richiesta resta come esempio', 200 === $res15->get_status() && 0 === $mail15 && $ult15 && '1' === get_post_meta( $ult15[0]->ID, '_mo_demo', true ) );
mo_demo_crea( true );

// 1.16.5: Come lavoro con la foto
$f165 = get_posts( array( 'post_type' => 'attachment', 'numberposts' => 1, 'post_mime_type' => 'image/jpeg', 'fields' => 'ids' ) );
$p165 = do_shortcode( '[mo_passi immagine="' . ( $f165[0] ?? 0 ) . '"]' );
check( 'Come lavoro: con la foto impaginazione foto + passi su due file e riquadro; senza foto come prima', $f165 && str_contains( $p165, 'mo-ps--foto' ) && str_contains( $p165, 'mo-ps-riquadro' ) && str_contains( $p165, 'class="mo-ps-foto"' ) && ! str_contains( do_shortcode( '[mo_passi]' ), 'mo-ps--foto' ) && ! str_contains( do_shortcode( '[mo_passi riquadro="no" immagine="' . ( $f165[0] ?? 0 ) . '"]' ), 'mo-ps-riquadro' ) );

// 1.16.7: nessun resto della sintassi dei modelli ({{ o }}) nella pagina, per nessun elemento (bug «)) }}» della 1.16.3)
$resti = array();
foreach ( array_keys( mo_blocks() ) as $k17 ) {
	if ( ! shortcode_exists( 'mo_' . $k17 ) ) { continue; }
	$h17 = do_shortcode( '[mo_' . $k17 . ']' );
	if ( str_contains( $h17, '}}' ) || str_contains( $h17, '{{' ) ) { $resti[] = $k17; }
}
foreach ( glob( WP_PLUGIN_DIR . '/moveon-blocks/templates/*.html' ) as $t17 ) {
	if ( preg_match( '/\{\{![^}]*\{\{/', file_get_contents( $t17 ) ) ) { $resti[] = basename( $t17 ); }
}
check( 'Nessun resto di {{ }} nelle sezioni e nessun {{ dentro le note dei modelli', ! $resti, implode( ', ', $resti ) );

// 1.17.1: un Invio salvato da WPBakery (<br /> + a capo) è un solo a capo; vecchio titolo di Chi sono su due righe
check( 'A capo: «<br />» seguito dall\u2019a capo diventa un solo a capo', "forma,\ncon tempi" === mo_text( "forma,<br />\ncon tempi" ) && "a\nb" === mo_text( "a\r\n\r\nb" ) );
check( 'Chi sono: il vecchio titolo su una riga viene mostrato su due', array( '25 anni di comunicazione,', 'un solo referente.' ) === mo_lines( mo_titolo_chi_sono( '25 anni di comunicazione. Un solo referente.' ) ) && 'Altro titolo' === mo_titolo_chi_sono( 'Altro titolo' ) );

// 1.17.0: effetti nelle pagine
$serv = get_posts( array( 'post_type' => 'page', 'meta_key' => '_moveon_pagina', 'meta_value' => 'stampa', 'numberposts' => 1 ) ); // phpcs:ignore
$serv_html = $serv ? (string) @file_get_contents( get_permalink( $serv[0] ) ) : ''; // phpcs:ignore
$chi_html  = (string) @file_get_contents( home_url( '/chi-sono/' ) ); // phpcs:ignore
check( 'Effetti: di serie accesi (classe mo-effetti), simbolo automatico solo nelle pagine dei servizi', ! empty( mo_defaults()['settings']['effetti_pagine'] ) && (bool) preg_match( '/<html[^>]*class="[^"]*\bmo-effetti\b/', $serv_html ) && str_contains( $serv_html, 'data-simbolo="stampa"' ) && ! str_contains( $chi_html, 'mo-ph-simbolo' ) );
check( 'Effetti: simbolo scelto a mano o tolto con «Nessuno»', str_contains( do_shortcode( '[mo_intestazione titolo="Prova" simbolo="grafica"]' ), 'data-simbolo="grafica"' ) && ! str_contains( do_shortcode( '[mo_intestazione titolo="Prova" simbolo="no"]' ), 'mo-ph-simbolo' ) );
$o = (array) get_option( 'moveon_settings', array() ); $o['effetti_pagine'] = 0; update_option( 'moveon_settings', $o );
check( 'Effetti: spenti dalle Impostazioni → niente classe mo-effetti', ! mo_effetti_pagine() );
$o['effetti_pagine'] = 1; update_option( 'moveon_settings', $o );

echo "\n{$ok}/" . ( $ok + $fail ) . " controlli superati\n";
exit( $fail ? 1 : 0 );
