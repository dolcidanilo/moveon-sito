<?php
/**
 * Contenuti iniziali: i testi del prototipo approvato.
 * Sono i valori con cui ogni elemento compare quando lo inserisci in WPBakery:
 * poi li cambi dai campi dell'elemento.
 */

defined( 'ABSPATH' ) || exit;

function mo_defaults(): array {
	static $d = null;
	if ( null !== $d ) {
		return $d;
	}
	$d = array(
		'settings'  => array(
			'logo_chiaro_id'  => 0,
			'logo_scuro_id'   => 0,
			'telefono'        => '+39 329 038 9954',
			'whatsapp'        => '+39 329 038 9954',
			'email'           => 'info@moveonstudio.it',
			'email_copia'     => '',
			'header_cta'      => 'Richiedi Preventivo',
			'cta_link'        => '#contatti',
			'mobile_cta'      => 'Contattami Ora',
			'claim'           => 'Do forma alle tue idee, pixel dopo pixel.',
			'legali'          => 'MoveOn Studio. Tutti i diritti riservati. P. IVA 02117290680',
			'privacy_url'     => 'https://www.iubenda.com/privacy-policy/78862801',
			'cookie_url'      => 'https://www.iubenda.com/privacy-policy/78862801/cookie-policy',
			'carica_tema'     => 0,
			'salva_richieste' => 1,
			'tema'            => '', // auto | chiaro | scuro; vuoto = scuro (chiaro se la vecchia casella tema_scuro era spenta)
			'tema_scuro'      => 1,
			'sfondo_scorre'   => 0,
			'filtri_progetti' => 0,
			'effetti_pagine'  => 1,
			'analytics_id'    => 'G-MBM70CV9SC',
			'zona'            => "Pescara\nMontesilvano\nSpoltore\nCittà Sant'Angelo\nCappelle sul Tavo\nMoscufo\nCollecorvino\nPianella\nCepagatti\nRosciano\nLoreto Aprutino\nManoppello\nPenne\nChieti\nFrancavilla al Mare\nSan Giovanni Teatino\nOrtona\nTollo\nMiglianico\nRipa Teatina\nSilvi\nPineto\nAtri",
			'progetti_titolo' => 'Progetti',
			'progetti_testo'  => 'Identità visive, siti, social e stampa: una selezione dei lavori che ho realizzato. Apri un progetto per vedere com’è nato.',
		),
		'hero'      => array(
			'anchor'          => 'top',
			'titolo'          => "Creatività,\nstrategia\ne risultati.",
			'parola'          => 'risultati.',
			'testo'           => 'Do forma alle tue idee, pixel dopo pixel: grafica, siti, social e stampa con un solo referente, da oltre 25 anni.',
			'pulsante_testo'  => 'Scopri i Servizi',
			'pulsante_link'   => '#servizi',
			'stile'           => 'slide',
			// Immagini di prova: da sostituire con le foto di ogni settore
			'slide'           => array(
				array( 'settore' => 'Grafica', 'posizione' => '50% 45%' ),
				array( 'settore' => 'Social', 'posizione' => '60% 35%' ),
				array( 'settore' => 'Web', 'posizione' => '50% 40%' ),
			),
			'durata'          => '6',
			'transizione'     => 'cubi',
			'fissa_pos'       => '50% 50%',
			'scurimento'      => '45',
		),
		'nastro'    => array(
			'anchor'   => 'parole',
			'riga1'    => array(
				array( 'testo' => 'Creatività', 'stile' => 'foto' ),
				array( 'testo' => 'Strategia', 'stile' => 'blu' ),
				array( 'testo' => 'Risultati', 'stile' => 'navy' ),
				array( 'testo' => 'Su misura', 'stile' => 'bluchiaro' ),
			),
			'riga2'    => array(
				array( 'testo' => 'A 360°', 'stile' => 'bluchiaro' ),
				array( 'testo' => 'Esperienza', 'stile' => 'foto' ),
				array( 'testo' => 'Consulenza', 'stile' => 'blu' ),
				array( 'testo' => 'Dall’idea al prodotto finito', 'stile' => 'navy' ),
			),
			'foto_pos' => '30% 45%',
		),
		'chi_siamo' => array(
			'anchor'        => 'chi-siamo',
			'etichetta'     => 'Chi siamo',
			'numero'        => '25',
			'foto_pos'      => '30% 45%',
			'frase_numero'  => 'anni di creatività e innovazione',
			'manifesto'     => 'Nel mondo della comunicazione visiva, l’esperienza fa la differenza. Da 25 anni, MoveOn è il partner di riferimento per aziende e professionisti che desiderano distinguersi con un’immagine forte, coerente ed efficace. La nostra forza risiede nella completezza dell’offerta, nella competenza acquisita e nella rete di contatti che mettiamo a disposizione dei nostri clienti per trasformare ogni idea in un progetto concreto e di successo.',
			'idea_titolo'   => 'Dall’idea al prodotto finito',
			'idea_testo'    => 'Ci occupiamo di tutto: dall’ideazione alla progettazione, fino alla realizzazione finale. Non dovrai preoccuparti di coordinare più fornitori o gestire complessità tecniche: pensiamo a tutto noi, lasciandoti libero di concentrarti sul tuo business.',
			'passo_da'      => 'Idea',
			'passo_a'       => 'Prodotto finito',
			'motivi_titolo' => 'Tanti buoni motivi per sceglierci',
			'motivi'        => array(
				array(
					'titolo' => '25 Anni di Esperienza',
					'testo'  => 'Due decenni e mezzo di attività ci hanno permesso di affinare competenze, tecniche e strategie per offrire sempre soluzioni innovative, funzionali e di grande impatto.',
					'icona'  => 'orologio',
				),
				array(
					'titolo' => 'Know-how e Consulenza Strategica',
					'testo'  => 'Grazie alla nostra profonda conoscenza del settore, siamo in grado di offrirti una consulenza mirata per aiutarti a prendere le migliori decisioni per la tua comunicazione. Dall’analisi del brand alla scelta degli strumenti più efficaci, ti guidiamo passo dopo passo per ottenere il massimo risultato.',
					'icona'  => 'bussola',
				),
				array(
					'titolo' => 'Una rete di contatti per ogni esigenza',
					'testo'  => 'Negli anni abbiamo costruito un network di collaboratori qualificati in diversi ambiti: stampa, fotografia, copywriting, marketing e sviluppo tecnologico. Questo ci permette di offrirti soluzioni complete e su misura, riducendo i tempi di realizzazione e garantendo la massima qualità in ogni fase del progetto.',
					'icona'  => 'rete',
				),
				array(
					'titolo'    => 'Un servizio completo, dalla creatività alla realizzazione',
					'testo'     => 'Siamo il tuo unico punto di riferimento per tutto ciò che riguarda la comunicazione visiva e digitale.',
					'icona'     => 'scatola',
					'etichette' => "Editoria e Grafica\nLogo e Brand Identity\nCampagne Pubblicitarie\nSiti Web ed E-commerce\nGestione Social Media\nCorsi di Formazione",
				),
			),
			'chiusura'      => 'Se cerchi un partner affidabile, esperto e sempre aggiornato, capace di trasformare la tua visione in una comunicazione efficace e vincente, MoveOn è la scelta giusta.',
			'link_testo'    => 'Contattaci oggi stesso',
			'link_resto'    => 'e scopri come possiamo far crescere la tua attività!',
			'link_href'     => '#contatti',
		),
		'pausa'     => array(
			'anchor'       => 'pausa',
			'punto_focale' => '50% 32%',
			'frase'        => "Le idee che emozionano\nsi ricordano.",
		),
		'servizi'   => array(
			'anchor'         => 'servizi',
			'etichetta'      => 'Servizi',
			'apertura'       => 'Dall’idea al prodotto finito: tutto quello che serve alla tua attività, con un solo referente.',
			'servizi'        => array(
				array( 'nome' => 'Social e pubblicità online', 'link' => '/servizi/social/', 'beneficio' => 'Pagine curate e pubblicità che porta clienti, con risultati che capisci al volo.', 'voci' => "Facebook e Instagram\nCalendario dei post\nGrafiche e video\nPubblicità online\nResoconto mensile\nRecensioni", 'parola_sfondo' => 'Social', 'colore' => 'bianco', 'illustrazione' => 'social' ),
				array( 'nome' => 'Siti web e negozi online', 'link' => '/servizi/siti-web/', 'beneficio' => 'Siti chiari e veloci, che trasformano le visite in contatti e vendite.', 'voci' => "Sito vetrina\nNegozio online\nPagina per una promozione\nNotizie e blog\nAggiornamenti\nNewsletter", 'parola_sfondo' => 'Web', 'colore' => 'blu', 'illustrazione' => 'web' ),
				array( 'nome' => 'Grafica e immagine', 'link' => '/servizi/grafica/', 'beneficio' => 'Un’immagine riconoscibile e coerente, ovunque i tuoi clienti ti incontrino.', 'voci' => "Logo e branding\nImmagine coordinata\nBrochure e cataloghi\nPackaging ed etichette\nRoll-up e manifesti\nSegnaletica e menù", 'parola_sfondo' => 'Brand', 'colore' => 'grigio', 'illustrazione' => 'identita' ),
				array( 'nome' => 'Stampa e allestimenti', 'link' => '/servizi/stampa/', 'beneficio' => 'Fornitori scelti in 25 anni: qualità alta, prezzi giusti e un solo referente.', 'voci' => "Stampa di ogni tipo\nInsegne e affissioni\nStand per le fiere\nDistribuzione di volantini\nMateriali speciali\nSMS ed email promozionali", 'parola_sfondo' => '360°', 'colore' => 'blu', 'illustrazione' => 'rete' ),
				array( 'nome' => 'Gestionali', 'link' => '/servizi/gestionali/', 'beneficio' => 'Prenotazioni e agenda online per ristoranti e studi dentistici: niente da installare, sempre aggiornati, da provare subito.', 'voci' => "Prenotazioni per ristoranti\nAgenda per studi dentistici\nIn cloud, dal browser\nAccesso ovunque\nBackup automatici\nDemo da provare", 'parola_sfondo' => 'Cloud', 'colore' => 'navy', 'illustrazione' => 'app' ),
			),
			'finale'         => 'no', // scheda finale dopo i servizi: tolta su richiesta del cliente (1.15.1), si riaccende dall'elemento
			'finale_frase'   => 'Hai un’idea? Le do forma io.',
			'pulsante_testo' => 'Contattami Ora',
			'pulsante_link'  => '#contatti',
		),
		'carosello' => array(
			'anchor'    => 'portfolio', // la voce «Portfolio» del menu porta qui
			'etichetta' => 'Progetti',
			'titolo'    => 'Lavori che lasciano il segno.',
			'testo'     => 'Trascina per sfogliarli, oppure usa le frecce. Apri un progetto per vedere com’è nato.',
			'filtri'    => 'si',
			'pulsante'  => 'Tutti i progetti',
		),
		'garanzie'  => array(
			'anchor'      => 'garanzie',
			'etichetta'   => 'Le mie garanzie',
			'titolo'      => 'Meglio andare sul sicuro, non credi?',
			'sottotitolo' => 'Impegni concreti, messi per iscritto: la fiducia si costruisce con i fatti.',
			'garanzie'    => array(
				array( 'titolo' => 'Preventivo chiaro e dettagliato', 'testo' => 'Sai subito cosa comprende ogni voce e quanto costa. Nessuna sorpresa a fine lavoro.' ),
				array( 'titolo' => 'Tempi scritti nero su bianco', 'testo' => 'Le date di consegna sono nel preventivo e ti aggiorno a ogni fase del progetto.' ),
				array( 'titolo' => 'Revisioni incluse', 'testo' => '[N] giri di modifiche compresi nel prezzo, per arrivare al risultato che hai in mente.' ),
				array( 'titolo' => 'I file sono tuoi', 'testo' => 'Alla consegna ricevi i file originali e la piena proprietà del lavoro realizzato.' ),
				array( 'titolo' => 'Un unico referente', 'testo' => 'Seguo io il tuo progetto dall’inizio alla fine: sai sempre a chi chiedere.' ),
				array( 'titolo' => 'Assistenza dopo la consegna', 'testo' => '[N] mesi di supporto per piccoli aggiustamenti, dubbi e aggiornamenti.' ),
			),
			'sigillo'     => 'Garanzia MoveOn Studio, scelta sicura',
		),
		'contatti'  => array(
			'anchor'          => 'contatti',
			'etichetta'       => 'Contatti',
			'titolo'          => "Parliamo\ndel tuo\nprogetto.",
			'testo'           => "Raccontami la tua idea: ti dico come darle forma,\ncon tempi e costi chiari.",
			'foto_pos'        => '50% 50%',
			'bollino'         => 'Raccontami la tua idea',
			'opzioni'         => "Social e pubblicità online\nSito web o negozio online\nGrafica e immagine\nStampa e allestimenti\nFormazione\nNon lo so ancora, consigliami",
			'titolo_pulsanti' => 'Preferisci parlarmi subito?',
			'conferma'        => 'Ti ricontatto al più presto.',
		),
		'progetti'  => array(
			array( 'slug' => 'forno-aurora', 'nome' => 'Forno Aurora', 'area' => 'branding', 'tipo' => 'Logo e packaging', 'richiesta' => 'Un forno artigianale che voleva farsi riconoscere anche fuori dal quartiere.', 'lavoro' => 'Logo, palette colori, sacchetti e scatole per i dolci, insegna del punto vendita.' ),
			array( 'slug' => 'studio-legale-ferri', 'nome' => 'Studio Legale Ferri', 'area' => 'web', 'tipo' => 'Sito istituzionale', 'richiesta' => 'Uno studio professionale che cercava un sito chiaro e autorevole.', 'lavoro' => 'Struttura dei contenuti, design delle pagine, sito WordPress e schede dei servizi.' ),
			array( 'slug' => 'cantina-valtenna', 'nome' => 'Cantina Valtenna', 'area' => 'stampa', 'tipo' => 'Etichette e packaging', 'richiesta' => 'Una cantina pronta a lanciare la sua nuova linea di vini.', 'lavoro' => 'Sistema di etichette, cartoni da sei bottiglie e materiali per le fiere di settore.' ),
			array( 'slug' => 'fitlab', 'nome' => 'FitLab', 'area' => 'social', 'tipo' => 'Campagna Meta Ads', 'richiesta' => 'Una palestra che voleva riempire i corsi del nuovo anno.', 'lavoro' => 'Piano editoriale, grafiche e video per Instagram, campagne Meta Ads con report mensile.' ),
			array( 'slug' => 'ottica-bellavista', 'nome' => 'Ottica Bellavista', 'area' => 'web', 'tipo' => 'E-commerce', 'richiesta' => 'Un negozio di ottica che voleva vendere anche online.', 'lavoro' => 'E-commerce con catalogo montature, pagamenti, spedizioni e newsletter ai clienti.' ),
			array( 'slug' => 'festival-jazz', 'nome' => 'Festival Jazz', 'area' => 'stampa', 'tipo' => 'Manifesti e roll-up', 'richiesta' => 'Un festival estivo da far conoscere in tutta la regione.', 'lavoro' => 'Identità dell’evento, manifesti, roll-up, affissioni e grafiche per i social.' ),
			array( 'slug' => 'dolcemente', 'nome' => 'Dolcemente', 'area' => 'social', 'tipo' => 'Piano editoriale', 'richiesta' => 'Una pasticceria che voleva più clienti nel fine settimana.', 'lavoro' => 'Shooting dei prodotti, calendario dei post, storie settimanali e gestione delle recensioni.' ),
			array( 'slug' => 'hotel-belvedere', 'nome' => 'Hotel Belvedere', 'area' => 'branding', 'tipo' => 'Immagine coordinata', 'richiesta' => 'Un hotel storico che voleva un’immagine più moderna senza perdere eleganza.', 'lavoro' => 'Restyling del logo, biglietti da visita, carta intestata, segnaletica interna e menù.' ),
		),
	);
	$d = array_merge( $d, mo_defaults_sezioni() ); // elementi delle pagine (testi-pagine.php)
	return $d;
}

/** Immagini incluse nel plugin, usate finché non ne scegli una dalla Libreria media. */
function mo_default_images(): array {
	return array(
		'logo_chiaro' => array( 'file' => 'logo-chiaro.png', 'alt' => 'MoveOn Studio', 'w' => 216, 'h' => 49 ),
		'logo_scuro'  => array( 'file' => 'logo-scuro.png', 'alt' => 'MoveOn Studio', 'w' => 216, 'h' => 49 ),
		'idea'        => array( 'file' => 'idea-arcobaleno.jpg', 'alt' => 'Profilo di una ragazza con i capelli color arcobaleno mossi dal vento', 'w' => 784, 'h' => 452 ),
		'pausa'       => array( 'file' => 'pausa-cuffie.jpg', 'alt' => 'Ritratto di una ragazza con le cuffie, illuminata da luci rosse e azzurre', 'w' => 1920, 'h' => 954 ),
		'contatti'    => array( 'file' => 'contatti-lettore.jpg', 'alt' => 'Un personaggio viola e peloso legge un libro seduto su una poltrona azzurra', 'w' => 784, 'h' => 827 ),
	);
}
