<?php
/**
 * Elementi per comporre le pagine (Chi sono, Servizi, Contatti…) e la versione breve di «Chi sono» per la home.
 * Si aggiungono agli elementi della home in mo_blocks(). Ognuno ha il suo modello HTML in templates/ e la scheda Sfondo.
 */

defined( 'ABSPATH' ) || exit;

/** Definizioni dei nuovi elementi (stesso formato di mo_blocks()). */
function mo_sezioni_def( array $d ): array {
	$aree = array( 'Tutte le aree' => 'tutte' );
	foreach ( mo_aree() as $k => $nome ) {
		$aree[ $nome ] = $k;
	}
	$trattino = 'Scrivi - (un trattino) per non mostrarlo.';
	return array(
		'chi_breve'    => array(
			'name'   => 'MoveOn · Chi sono (breve, per la home)',
			'desc'   => 'Il numero grande, una frase e tre punti di forza, con il pulsante verso la pagina Chi sono.',
			'params' => array(
				mo_p_text( 'etichetta', 'Etichetta in alto', '', 'Testi', $d['chi_breve']['etichetta'] ),
				mo_p_text( 'numero', 'Numero grande', 'Es. «25».', 'Testi', $d['chi_breve']['numero'] ),
				mo_p_text( 'frase_numero', 'Frase sotto il numero', 'Numero e frase insieme sono alti quanto i testi a destra (su computer).', 'Testi', $d['chi_breve']['frase_numero'] ),
				mo_p_drop( 'animazione', 'Animazione del numero', array( 'Colori che scorrono e bagliore' => 'tutto', 'Solo colori che scorrono' => 'colori', 'Solo bagliore' => 'bagliore', 'Nessuna' => 'nessuna' ), 'tutto', 'Un movimento leggero e continuo dentro il numero. Si ferma da solo per chi ha scelto «riduci movimento».', 'Testi' ),
				mo_p_area( 'titolo', 'Frase principale', 'Una o due frasi, in parole semplici.', 'Testi', $d['chi_breve']['titolo'] ),
				mo_p_img( 'immagine', 'Foto · computer (facoltativa)', 'Con angoli arrotondati, sotto la frase del numero: riempie lo spazio libero della colonna, può tagliarsi sopra e sotto.', 'Immagini', mo_misure_foto()['cb'] ),
				mo_p_img_tel( 'immagine_tel', 'Foto · smartphone', mo_misure_foto()['cb_tel'] ),
				mo_p_text( 'immagine_pos', 'Punto focale della foto', 'Il punto da tenere sempre visibile, in percentuale orizzontale e verticale: «50% 50%» = centro, «50% 30%» = un po’ più in alto.', 'Immagini', $d['chi_breve']['immagine_pos'] ),
				mo_p_drop( 'apertura', 'Foto che si apre', array( 'Sì, sotto i testi' => 'si', 'No' => 'no' ), 'si', 'La foto a tutta larghezza che si apre dal centro verso i lati, come un sipario, mentre scorri (era la «Pausa emozionale»). Se nella pagina c’è ancora l’elemento Pausa emozionale, qui non compare, per non ripeterla: usa MoveOn → Strumenti → Alleggerisci la home.', 'Foto che si apre' ),
				mo_p_img( 'apertura_img', 'Foto · computer', 'Se manca si usa la foto di prova.', 'Foto che si apre', mo_misure_foto()['apertura'] ),
				mo_p_img_tel( 'apertura_img_tel', 'Foto · smartphone', mo_misure_foto()['apertura_tel'], 'Foto che si apre' ),
				mo_p_text( 'apertura_pos', 'Punto focale', 'La parte da tenere sempre visibile: 50% 50% = centro; 50% 30% = più in alto.', 'Foto che si apre', $d['chi_breve']['apertura_pos'] ),
				mo_p_area( 'apertura_frase', 'Frase sulla foto', 'Massimo 8 parole. Va a capo dove premi Invio. Scrivi - (un trattino) per nessuna frase.', 'Foto che si apre', $d['chi_breve']['apertura_frase'] ),
				mo_p_area( 'punti', 'Tre punti di forza', 'Uno per riga, brevi.', 'Testi', $d['chi_breve']['punti'] ),
				mo_p_text( 'pulsante', 'Pulsante: testo', $trattino, 'Testi', $d['chi_breve']['pulsante'] ),
				mo_p_text( 'link', 'Pulsante: porta a', 'Es. /chi-sono/ (pagina del sito) oppure #contatti.', 'Testi', $d['chi_breve']['link'] ),
				mo_p_anchor( $d['chi_breve']['anchor'] ),
				mo_p_drop( 'sfondo_animato', 'Sfondo animato (pixel e linee)', array( 'Sì: pixel che salgono e linee che ondeggiano' => 'si', 'No: solo colore o immagine (campi qui sotto)' => 'no' ), 'si', 'L’animazione copre tutta la sezione, sopra il colore e l’immagine di sfondo. Con «No» restano il colore e l’immagine con la sua opacità.', 'Sfondo' ),
				...mo_p_sfondo(),
			),
		),
		'intestazione' => array(
			'name'   => 'MoveOn · Intestazione di pagina',
			'desc'   => 'La parte alta di una pagina: titolo grande, testo e pulsante. Con la scheda Sfondo puoi metterci una foto.',
			'params' => array(
				mo_p_area( 'titolo', 'Titolo della pagina', 'È il titolo principale (per Google conta molto): dì cosa offri e dove, es. «Siti web per la tua attività, a Pescara».', 'Testi', $d['intestazione']['titolo'] ),
				mo_p_area( 'testo', 'Testo', $trattino, 'Testi', $d['intestazione']['testo'] ),
				mo_p_text( 'pulsante', 'Pulsante: testo', $trattino, 'Testi', $d['intestazione']['pulsante'] ),
				mo_p_text( 'link', 'Pulsante: porta a', 'Es. /contatti/ oppure #contatti.', 'Testi', $d['intestazione']['link'] ),
				mo_p_drop( 'simbolo', 'Simbolo a puntini', array( 'Automatico (nelle pagine dei servizi)' => '', 'Nessuno' => 'no', 'Social' => 'social', 'Siti web' => 'siti-web', 'Grafica' => 'grafica', 'Stampa' => 'stampa', 'Gestionali' => 'gestionali', 'Formazione' => 'formazione' ), '', 'Un simbolo fatto di puntini che si compone a destra del titolo e si sposta col mouse (solo su computer e tablet). «Automatico» lo mette da solo nelle pagine dei servizi.', 'Testi' ),
				mo_p_drop( 'sfumatura', 'Sfumatura in basso', array( 'Nessuna' => '0', '120 px' => '120', '200 px' => '200', '300 px' => '300' ), $d['intestazione']['sfumatura'], 'La foto di sfondo prosegue sotto la sezione successiva, svanendo.', 'Sfondo' ),
				mo_p_anchor( $d['intestazione']['anchor'] ),
				...mo_p_sfondo(),
			),
		),
		'numeri'       => array(
			'name'   => 'MoveOn · Numeri',
			'desc'   => 'Numeri grandi con una breve spiegazione (anni, progetti…).',
			'params' => array(
				mo_p_text( 'etichetta', 'Etichetta in alto', $trattino, 'Testi', $d['numeri']['etichetta'] ),
				mo_p_group( 'numeri', 'Numeri', array( mo_p_text( 'numero', 'Numero', 'Es. «25+».', '' ), mo_p_text( 'testo', 'Spiegazione', '', '' ) ), $d['numeri']['numeri'], 'Da 2 a 4.' ),
				mo_p_anchor( $d['numeri']['anchor'] ),
				...mo_p_sfondo(),
			),
		),
		'punti'        => array(
			'name'   => 'MoveOn · Punti di forza',
			'desc'   => 'Card brevi con titolo, testo e, se vuoi, una foto.',
			'params' => array(
				mo_p_text( 'etichetta', 'Etichetta in alto', $trattino, 'Testi', $d['punti']['etichetta'] ),
				mo_p_area( 'titolo', 'Titolo', $trattino, 'Testi', $d['punti']['titolo'] ),
				mo_p_group(
					'punti',
					'Card',
					array(
						mo_p_text( 'titolo', 'Titolo', '', '' ),
						mo_p_area( 'testo', 'Testo', 'Una o due frasi.', '' ),
						mo_p_img( 'immagine', 'Foto (facoltativa)', 'JPG o PNG. Stessa forma su computer e telefono.', '', mo_misure_foto()['punti'] ),
						mo_p_text( 'pulsante', 'Pulsante (facoltativo)', 'Es. «Prova la demo». Vuoto = niente pulsante.', '' ),
						mo_p_text( 'link', 'Pulsante: porta a', 'Es. /demo/ristorante/ (si apre in una nuova scheda) oppure /contatti/.', '' ),
						mo_p_text( 'nota', 'Nota sotto il pulsante (facoltativa)', 'Scritta piccola. Va a capo dove scrivi | oppure · (punto in mezzo). {utente-demo} e {password-demo} diventano i dati della demo del pannello.', '' ),
					),
					$d['punti']['punti'],
					'Trascinale per cambiare l’ordine.'
				),
				mo_p_anchor( $d['punti']['anchor'] ),
				...mo_p_sfondo(),
			),
		),
		'passi'        => array(
			'name'   => 'MoveOn · Come lavoro (passi)',
			'desc'   => 'I passi del lavoro, numerati.',
			'params' => array(
				mo_p_text( 'etichetta', 'Etichetta in alto', $trattino, 'Testi', $d['passi']['etichetta'] ),
				mo_p_area( 'titolo', 'Titolo', $trattino, 'Testi', $d['passi']['titolo'] ),
				mo_p_group( 'passi', 'Passi', array( mo_p_text( 'titolo', 'Titolo', '', '' ), mo_p_area( 'testo', 'Testo', '', '' ) ), $d['passi']['passi'], 'Di solito 3 o 4.' ),
				mo_p_img( 'immagine', 'Foto · computer (facoltativa)', 'Con la foto, sotto i titoli: foto a sinistra e passi a destra su due file (01 02 / 03 04). La foto è alta quanto i passi e può tagliarsi un po’. Senza foto i passi stanno tutti in una riga.', 'Immagini', mo_misure_foto()['passi'] ),
				mo_p_img_tel( 'immagine_tel', 'Foto · smartphone', mo_misure_foto()['passi_tel'] ),
				mo_p_text( 'immagine_pos', 'Punto focale della foto', 'Il punto da tenere sempre visibile, in percentuale orizzontale e verticale: «50% 50%» = centro, «50% 30%» = un po’ più in alto.', 'Immagini', $d['passi']['immagine_pos'] ),
				mo_p_drop( 'riquadro', 'Riquadro a righe dietro i testi', array( 'Sì' => 'si', 'No' => 'no' ), $d['passi']['riquadro'], 'Solo con la foto: un riquadro a righe sottili che parte da dietro la foto e arriva al bordo destro.', 'Immagini' ),
				mo_p_anchor( $d['passi']['anchor'] ),
				...mo_p_sfondo(),
			),
		),
		'elenco'       => array(
			'name'   => 'MoveOn · Cosa realizzo (elenco)',
			'desc'   => 'Tutto quello che puoi realizzare, come etichette, anche divise in gruppi.',
			'params' => array(
				mo_p_text( 'etichetta', 'Etichetta in alto', $trattino, 'Testi', $d['elenco']['etichetta'] ),
				mo_p_area( 'titolo', 'Titolo', $trattino, 'Testi', $d['elenco']['titolo'] ),
				mo_p_group( 'gruppi', 'Gruppi', array( mo_p_text( 'titolo', 'Titolo del gruppo', 'Es. «Grafica». ' . $trattino, '' ), mo_p_area( 'voci', 'Voci', 'Una per riga.', '' ) ), $d['elenco']['gruppi'], 'Con un solo gruppo puoi togliere il titolo del gruppo.' ),
				mo_p_img( 'immagine', 'Foto (facoltativa)', 'Con la foto: foto a sinistra divisa in due parti con gli angoli arrotondati, riquadro blu in basso a sinistra, titoli ed etichette a destra. Senza foto la sezione resta su tutta la larghezza.', 'Immagini', mo_misure_foto()['elenco'] ),
				mo_p_text( 'immagine_pos', 'Punto focale della foto', 'Il punto da tenere sempre visibile, in percentuale orizzontale e verticale: «50% 50%» = centro, «50% 30%» = un po’ più in alto.', 'Immagini', $d['elenco']['immagine_pos'] ),
				mo_p_text( 'riquadro_titolo', 'Riquadro sulla foto: testo grande', 'Es. «100%» o «+50». Se scrivi - (un trattino) qui e sotto, il riquadro sparisce e la foto prende tutto lo spazio.', 'Immagini', $d['elenco']['riquadro_titolo'] ),
				mo_p_area( 'riquadro_testo', 'Riquadro sulla foto: testo piccolo', 'Una o due righe (vai a capo con Invio). ' . $trattino, 'Immagini', $d['elenco']['riquadro_testo'] ),
				mo_p_anchor( $d['elenco']['anchor'] ),
				...mo_p_sfondo(),
			),
		),
		'situazioni'   => array(
			'name'   => 'MoveOn · Non sai da dove partire?',
			'desc'   => 'Situazioni scritte come le direbbe il cliente, con i lavori consigliati e il pulsante «Chiedimi un consiglio» (scrive già il messaggio nel modulo contatti).',
			'params' => array(
				mo_p_text( 'etichetta', 'Etichetta in alto', $trattino, 'Testi', $d['situazioni']['etichetta'] ),
				mo_p_area( 'titolo', 'Titolo', $trattino, 'Testi', $d['situazioni']['titolo'] ),
				mo_p_group( 'situazioni', 'Situazioni', array( mo_p_text( 'situazione', 'Situazione', 'Come la direbbe il cliente, es. «Apro una nuova attività».', '' ), mo_p_area( 'consigli', 'Cosa consigli', 'Uno per riga.', '' ) ), $d['situazioni']['situazioni'], 'Da 3 a 6.' ),
				mo_p_text( 'pulsante', 'Pulsante: testo', $trattino, 'Testi', $d['situazioni']['pulsante'] ),
				mo_p_text( 'link', 'Pulsante: porta a', 'Il modulo contatti: #contatti (nella stessa pagina) oppure /contatti/.', 'Testi', $d['situazioni']['link'] ),
				mo_p_anchor( $d['situazioni']['anchor'] ),
				...mo_p_sfondo(),
			),
		),
		'faq'          => array(
			'name'   => 'MoveOn · Domande frequenti',
			'desc'   => 'Domande che si aprono con un clic.',
			'params' => array(
				mo_p_text( 'etichetta', 'Etichetta in alto', $trattino, 'Testi', $d['faq']['etichetta'] ),
				mo_p_area( 'titolo', 'Titolo', $trattino, 'Testi', $d['faq']['titolo'] ),
				mo_p_group( 'domande', 'Domande', array( mo_p_text( 'domanda', 'Domanda', '', '' ), mo_p_area( 'risposta', 'Risposta', '', '' ) ), $d['faq']['domande'], 'Trascinale per cambiare l’ordine.' ),
				mo_p_anchor( $d['faq']['anchor'] ),
				...mo_p_sfondo(),
			),
		),
		'recensioni'   => array(
			'name'   => 'MoveOn · Recensioni',
			'desc'   => 'Le parole dei clienti. Quelle di serie sono segnaposto da sostituire prima della messa online.',
			'params' => array(
				mo_p_text( 'etichetta', 'Etichetta in alto', $trattino, 'Testi', $d['recensioni']['etichetta'] ),
				mo_p_area( 'titolo', 'Titolo', $trattino, 'Testi', $d['recensioni']['titolo'] ),
				mo_p_group( 'recensioni', 'Recensioni', array( mo_p_area( 'testo', 'Recensione', 'Le parole del cliente, con il suo permesso.', '' ), mo_p_text( 'nome', 'Nome', '', '' ), mo_p_text( 'attivita', 'Attività e città', '', '' ) ), $d['recensioni']['recensioni'], 'Usa solo recensioni vere, con il permesso del cliente.' ),
				mo_p_anchor( $d['recensioni']['anchor'] ),
				...mo_p_sfondo(),
			),
		),
		'lavori'       => array(
			'name'   => 'MoveOn · Progetti scelti',
			'desc'   => 'Alcuni progetti del portfolio, anche di una sola area, con il link alla pagina Progetti.',
			'params' => array(
				mo_p_text( 'etichetta', 'Etichetta in alto', $trattino, 'Testi', $d['lavori']['etichetta'] ),
				mo_p_area( 'titolo', 'Titolo', $trattino, 'Testi', $d['lavori']['titolo'] ),
				mo_p_drop( 'area', 'Quali progetti', $aree, $d['lavori']['area'], 'I primi nell’ordine di «Progetti portfolio».' ),
				mo_p_drop( 'quanti', 'Quanti', array( '3' => '3', '6' => '6' ), $d['lavori']['quanti'] ),
				mo_p_text( 'pulsante', 'Pulsante verso la pagina Progetti', $trattino, 'Testi', $d['lavori']['pulsante'] ),
				mo_p_anchor( $d['lavori']['anchor'] ),
				...mo_p_sfondo(),
			),
		),
		'invito'       => array(
			'name'   => 'MoveOn · Invito finale',
			'desc'   => 'La fascia finale che invita a contattarti.',
			'params' => array(
				mo_p_area( 'titolo', 'Titolo', '', 'Testi', $d['invito']['titolo'] ),
				mo_p_area( 'testo', 'Testo', $trattino, 'Testi', $d['invito']['testo'] ),
				mo_p_text( 'pulsante', 'Pulsante: testo', '', 'Testi', $d['invito']['pulsante'] ),
				mo_p_text( 'link', 'Pulsante: porta a', 'Es. /contatti/ oppure #contatti.', 'Testi', $d['invito']['link'] ),
				mo_p_anchor( $d['invito']['anchor'] ),
				...mo_p_sfondo(),
			),
		),
	);
}

/** Testo facoltativo: il trattino lo nasconde. */
function mo_facoltativo( $v ): string {
	$t = mo_text( $v );
	return '-' === $t ? '' : $t;
}

/** Intestazione comune delle sezioni (etichetta, titolo). */
function mo_testa_sezione( array $a, string $anchor ): array {
	return array(
		'anchor'    => $anchor,
		'sfondo'    => mo_sfondo_html( $a ),
		'etichetta' => mo_facoltativo( $a['etichetta'] ?? '' ),
		'titolo'    => mo_facoltativo( $a['titolo'] ?? '' ),
	);
}

/**
 * Attributi dell'elemento Pausa emozionale nella pagina che si sta mostrando (null se non c'è).
 */
function mo_pausa_nella_pagina(): ?array {
	$pagina = function_exists( 'get_post' ) ? get_post() : null;
	if ( ! $pagina || ! preg_match( '/\[mo_pausa\b([^\]]*)\]/', (string) $pagina->post_content, $m ) ) {
		return null;
	}
	$a = shortcode_parse_atts( trim( $m[1] ) );
	return is_array( $a ) ? $a : array();
}

/**
 * La Pausa emozionale è già dentro il «Chi sono» di questa pagina? (c'è un Chi sono breve con la foto che si apre)
 */
function mo_pausa_dentro_chi_sono(): bool {
	$pagina = function_exists( 'get_post' ) ? get_post() : null;
	if ( ! $pagina || ! preg_match( '/\[mo_chi_breve\b([^\]]*)\]/', (string) $pagina->post_content, $m ) ) {
		return false;
	}
	$a = shortcode_parse_atts( trim( $m[1] ) );
	return 'no' !== ( is_array( $a ) ? ( $a['apertura'] ?? 'si' ) : 'si' );
}

function mo_render_chi_breve( $atts ): string {
	$a   = mo_atts( 'chi_breve', $atts );
	$btn = mo_facoltativo( $a['pulsante'] );
	$img = mo_image( $a['immagine'] ?? '', '', 'large' );
	if ( $img ) {
		$img['pos'] = implode( '% ', mo_focus( $a['immagine_pos'] ?? '50% 50%' ) ) . '%';
		$img['tel'] = mo_image_tel( $a['immagine_tel'] ?? 0 );
	}
	// Foto che si apre (la vecchia Pausa emozionale). Se nella pagina c'è ancora l'elemento Pausa, il Chi sono prende
	// la sua foto, il punto focale e la frase (se qui non sono stati scelti) e la Pausa non si mostra: una sezione sola.
	$apertura = null;
	$pausa    = mo_pausa_nella_pagina();
	$propri   = is_array( $atts ) ? $atts : array();
	foreach ( array( 'foto' => 'apertura_img', 'punto_focale' => 'apertura_pos', 'frase' => 'apertura_frase' ) as $da => $a2 ) {
		if ( null !== $pausa && isset( $pausa[ $da ] ) && '' !== $pausa[ $da ] && ! isset( $propri[ $a2 ] ) ) {
			$a[ $a2 ] = $pausa[ $da ];
		}
	}
	if ( 'no' !== ( $a['apertura'] ?? 'si' ) ) {
		list( $fx, $fy ) = mo_focus( $a['apertura_pos'] ?? '50% 32%', array( 50, 32 ) );
		$foto            = mo_image( $a['apertura_img'] ?? '', 'pausa', '2048x2048' );
		if ( $foto ) {
			$foto['pos'] = $fx . '% ' . $fy . '%';
			$foto['tel'] = mo_image_tel( $a['apertura_img_tel'] ?? 0 );
			$frase       = mo_facoltativo( $a['apertura_frase'] ?? '' );
			$righe       = '' !== $frase ? mo_lines( $frase ) : array();
			$apertura    = array( 'foto' => $foto, 'righe' => $righe, 'frase_piana' => implode( ' ', $righe ), 'fx' => $fx, 'fy' => $fy );
		}
	}
	return MO_Tpl::render(
		'chi-breve',
		array_merge(
			mo_testa_sezione( $a, mo_anchor( $a['anchor'], 'chi-siamo' ) ),
			array(
				'numero'       => mo_text( $a['numero'] ),
				'frase_numero' => mo_text( $a['frase_numero'] ),
				'immagine'     => $img,
				'apertura'     => $apertura,
				'animato'      => 'no' !== ( $a['sfondo_animato'] ?? 'si' ),
				'animazione'   => in_array( $a['animazione'], array( 'tutto', 'colori', 'bagliore', 'nessuna' ), true ) ? $a['animazione'] : 'tutto',
				'punti'        => mo_lines( $a['punti'] ),
				'pulsante'     => '' !== $btn ? array( 'testo' => $btn, 'href' => mo_href( $a['link'] ) ) : null,
			)
		)
	);
}

/** Simbolo a puntini dell'intestazione (1.17.0): scelto nel campo, oppure automatico nelle pagine dei servizi. */
function mo_simbolo_intestazione( $v ): string {
	$tutti = array( 'social', 'siti-web', 'grafica', 'stampa', 'gestionali', 'formazione' );
	$v     = sanitize_key( mo_text( $v ) );
	if ( '' === $v ) {
		$v = (string) get_post_meta( (int) get_the_ID(), '_moveon_pagina', true );
	}
	return in_array( $v, $tutti, true ) ? $v : '';
}

/** Il vecchio titolo di serie di Chi sono (su una riga) diventa quello nuovo su due righe (1.17.1). */
function mo_titolo_chi_sono( $v ): string {
	$t = mo_text( $v );
	return preg_match( '/^25 anni di comunicazione[.,]\s*un solo referente\.?$/iu', $t ) ? "25 anni di comunicazione,\nun solo referente." : $t;
}

function mo_render_intestazione( $atts ): string {
	$a   = mo_atts( 'intestazione', $atts );
	$btn = mo_facoltativo( $a['pulsante'] );
	$sf  = (int) mo_text( $a['sfumatura'] );
	return MO_Tpl::render(
		'intestazione',
		array_merge(
			mo_testa_sezione( $a, mo_anchor( $a['anchor'], 'inizio' ) ),
			array(
				'etichetta' => '', // 1.16.4: l'etichetta sopra il titolo è stata tolta in tutto il sito (anche se resta salvata nella pagina)
				'righe'     => mo_lines( mo_titolo_chi_sono( $a['titolo'] ) ),
				'testo'     => mo_facoltativo( $a['testo'] ),
				'pulsante'  => '' !== $btn ? array( 'testo' => $btn, 'href' => mo_href( $a['link'] ) ) : null,
				'sfumatura' => in_array( $sf, array( 120, 200, 300 ), true ) ? '--mo-sfumatura:' . $sf . 'px' : '',
				'simbolo'   => mo_simbolo_intestazione( $a['simbolo'] ?? '' ),
			)
		)
	);
}

function mo_render_numeri( $atts ): string {
	$a     = mo_atts( 'numeri', $atts );
	$righe = array();
	foreach ( mo_group( $a['numeri'] ) as $n ) {
		if ( '' !== mo_text( $n['numero'] ?? '' ) ) {
			$righe[] = array( 'numero' => mo_text( $n['numero'] ), 'testo' => mo_text( $n['testo'] ?? '' ) );
		}
	}
	return MO_Tpl::render( 'numeri', array_merge( mo_testa_sezione( $a, mo_anchor( $a['anchor'], 'numeri' ) ), array( 'numeri' => $righe, 'quanti' => max( 1, count( $righe ) ) ) ) );
}

function mo_render_punti( $atts ): string {
	$a     = mo_atts( 'punti', $atts );
	$punti = array();
	foreach ( mo_group( $a['punti'] ) as $p ) {
		$img     = absint( $p['immagine'] ?? 0 ) ? mo_image( $p['immagine'], '', 'large' ) : null;
		$card    = array( 'titolo' => mo_text( $p['titolo'] ?? '' ), 'testo' => mo_text( $p['testo'] ?? '' ), 'immagine' => $img, 'pulsante' => null, 'nota' => '' );
		$nota    = mo_text( $p['nota'] ?? '' );
		$testo   = mo_text( $p['pulsante'] ?? '' );
		$link    = mo_text( $p['link'] ?? '' );
		$demo    = mo_demo_dati_pubblici();
		$usa     = str_contains( $nota . $link, '{utente-demo}' ) || str_contains( $nota . $link, '{password-demo}' ) || str_contains( $link, 'dentista-demo' );
		if ( $usa && ! $demo ) {
			$testo = ''; // la demo del pannello non c'è (o è stata tolta): niente pulsante né credenziali
			$nota  = '';
		}
		if ( $demo ) {
			$nota = strtr( $nota, array( '{utente-demo}' => $demo['utente'], '{password-demo}' => $demo['password'] ) );
		}
		if ( '' !== $testo && '-' !== $testo && '' !== $link ) {
			$href             = mo_href( $link );
			$card['pulsante'] = array( 'testo' => $testo, 'href' => $href, 'nuova' => ! str_starts_with( $link, '#' ) && ! str_starts_with( $link, '/contatti' ) );
		}
		// Nota su più righe: va a capo al posto di « · » e di «|» (es. nome utente e password uno sotto l'altro)
		$card['nota'] = '-' === $nota ? array() : array_values( array_filter( array_map( 'trim', preg_split( '/\s+·\s+|\s*\|\s*/u', $nota ) ), 'strlen' ) );
		$punti[]      = $card;
	}
	return MO_Tpl::render( 'punti', array_merge( mo_testa_sezione( $a, mo_anchor( $a['anchor'], 'punti-di-forza' ) ), array( 'punti' => $punti ) ) );
}

function mo_render_passi( $atts ): string {
	$a     = mo_atts( 'passi', $atts );
	$passi = array();
	foreach ( mo_group( $a['passi'] ) as $i => $p ) {
		$passi[] = array( 'num' => sprintf( '%02d', $i + 1 ), 'titolo' => mo_text( $p['titolo'] ?? '' ), 'testo' => mo_text( $p['testo'] ?? '' ) );
	}
	$img = mo_image( $a['immagine'] ?? '', '', 'large' );
	if ( $img ) {
		$img['pos'] = implode( '% ', mo_focus( $a['immagine_pos'] ?? '50% 50%' ) ) . '%';
		$img['tel'] = mo_image_tel( $a['immagine_tel'] ?? 0 );
	}
	return MO_Tpl::render(
		'passi',
		array_merge(
			mo_testa_sezione( $a, mo_anchor( $a['anchor'], 'come-lavoro' ) ),
			array(
				'passi'    => $passi,
				'quanti'   => max( 1, count( $passi ) ),
				'con_foto' => (bool) $img,
				'foto'     => $img,
				'riquadro' => $img && 'no' !== ( $a['riquadro'] ?? 'si' ),
			)
		)
	);
}

function mo_render_elenco( $atts ): string {
	$a      = mo_atts( 'elenco', $atts );
	$gruppi = array();
	foreach ( mo_group( $a['gruppi'] ) as $g ) {
		$voci = mo_lines( $g['voci'] ?? '' );
		if ( $voci ) {
			$gruppi[] = array( 'titolo' => mo_facoltativo( $g['titolo'] ?? '' ), 'voci' => $voci );
		}
	}
	$img = mo_image( $a['immagine'] ?? '', '', 'large' );
	if ( $img ) {
		$img['pos'] = implode( '% ', mo_focus( $a['immagine_pos'] ?? '50% 50%' ) ) . '%';
	}
	$rt       = mo_facoltativo( $a['riquadro_titolo'] ?? '' );
	$rr       = mo_lines( mo_facoltativo( $a['riquadro_testo'] ?? '' ) );
	$riquadro = $img && ( '' !== $rt || $rr ) ? array( 'titolo' => $rt, 'righe' => $rr ) : null;
	return MO_Tpl::render(
		'elenco',
		array_merge(
			mo_testa_sezione( $a, mo_anchor( $a['anchor'], 'cosa-realizzo' ) ),
			array(
				'gruppi'   => $gruppi,
				'con_foto' => (bool) $img,
				'foto'     => $img,
				'riquadro' => $riquadro,
			)
		)
	);
}

function mo_render_situazioni( $atts ): string {
	$a   = mo_atts( 'situazioni', $atts );
	$btn = mo_facoltativo( $a['pulsante'] );
	$sit = array();
	foreach ( mo_group( $a['situazioni'] ) as $s ) {
		$nome = mo_text( $s['situazione'] ?? '' );
		if ( '' === $nome ) {
			continue;
		}
		$sit[] = array(
			'situazione' => $nome,
			'consigli'   => mo_lines( $s['consigli'] ?? '' ),
			'messaggio'  => 'Ciao, la mia situazione è: «' . $nome . '». Da dove mi consigli di partire?',
		);
	}
	return MO_Tpl::render(
		'situazioni',
		array_merge(
			mo_testa_sezione( $a, mo_anchor( $a['anchor'], 'da-dove-partire' ) ),
			array(
				'situazioni' => $sit,
				'pulsante'   => $btn,
				'href'       => mo_href( $a['link'] ),
				'home'       => home_url( '/' ),
			)
		)
	);
}

function mo_render_faq( $atts ): string {
	$a    = mo_atts( 'faq', $atts );
	$dom  = array();
	foreach ( mo_group( $a['domande'] ) as $q ) {
		if ( '' !== mo_text( $q['domanda'] ?? '' ) ) {
			$dom[] = array( 'domanda' => mo_text( $q['domanda'] ), 'risposta' => mo_text( $q['risposta'] ?? '' ) );
		}
	}
	return MO_Tpl::render( 'faq', array_merge( mo_testa_sezione( $a, mo_anchor( $a['anchor'], 'domande' ) ), array( 'domande' => $dom ) ) );
}

function mo_render_recensioni( $atts ): string {
	$a   = mo_atts( 'recensioni', $atts );
	$rec = array();
	foreach ( mo_group( $a['recensioni'] ) as $r ) {
		if ( '' !== mo_text( $r['testo'] ?? '' ) ) {
			$rec[] = array( 'testo' => mo_text( $r['testo'] ), 'nome' => mo_text( $r['nome'] ?? '' ), 'attivita' => mo_text( $r['attivita'] ?? '' ) );
		}
	}
	return MO_Tpl::render( 'recensioni', array_merge( mo_testa_sezione( $a, mo_anchor( $a['anchor'], 'recensioni' ) ), array( 'recensioni' => $rec ) ) );
}

function mo_render_lavori( $atts ): string {
	$a      = mo_atts( 'lavori', $atts );
	$area   = mo_text( $a['area'] );
	$quanti = '6' === mo_text( $a['quanti'] ) ? 6 : 3;
	$lista  = array();
	foreach ( mo_progetti_in_evidenza() as $p ) {
		if ( 'tutte' !== $area && $p['area'] !== $area ) {
			continue;
		}
		$lista[] = array( 'url' => $p['url'], 'nome' => $p['nome'], 'tipo' => $p['tipo'], 'area_nome' => $p['area_nome'], 'immagine' => $p['copertina'] ?: $p['carosello'] );
		if ( count( $lista ) >= $quanti ) {
			break;
		}
	}
	if ( ! $lista ) {
		return ''; // nessun progetto di quest'area: la sezione non compare
	}
	$btn = mo_facoltativo( $a['pulsante'] );
	return MO_Tpl::render(
		'lavori',
		array_merge(
			mo_testa_sezione( $a, mo_anchor( $a['anchor'], 'lavori' ) ),
			array(
				'progetti' => $lista,
				'pulsante' => '' !== $btn ? array( 'testo' => $btn, 'href' => mo_progetti_url() ) : null,
			)
		)
	);
}

function mo_render_invito( $atts ): string {
	$a = mo_atts( 'invito', $atts );
	return MO_Tpl::render(
		'invito',
		array(
			'anchor'   => mo_anchor( $a['anchor'], 'parliamone' ),
			'sfondo'   => mo_sfondo_html( $a ),
			'righe'    => mo_lines( $a['titolo'] ),
			'testo'    => mo_facoltativo( $a['testo'] ),
			'pulsante' => array( 'testo' => mo_text( $a['pulsante'] ), 'href' => mo_href( $a['link'] ) ),
		)
	);
}
