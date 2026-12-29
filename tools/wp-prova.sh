#!/usr/bin/env bash
# Crea un WordPress di prova (6.5, database SQLite) in una sottocartella /nuovo, come su Aruba,
# con il plugin MoveOn Blocks collegato, la pagina demo e la pagina "prova-classi" per i controlli.
# Non serve MySQL né accesso a wordpress.org: WordPress arriva da un pacchetto npm.
#
# Uso:  bash tools/wp-prova.sh [cartella]          (di serie /tmp/moveon-wp)
# Poi:  sito su http://127.0.0.1:8080/nuovo/  ·  pannello: admin / prova-moveon-1
#       node tests/check.mjs  ·  php tests/plugin-check.php <cartella>/wp
set -euo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
DIR="${1:-/tmp/moveon-wp}"
PORT=8080
mkdir -p "$DIR"
cd "$DIR"

if [ ! -f wp/wp-load.php ]; then
  echo "· Scarico WordPress dal pacchetto npm @wp-playground/wordpress-builds…"
  npm pack @wp-playground/wordpress-builds@0.9.19 >/dev/null
  TGZ=wp-playground-wordpress-builds-0.9.19.tgz
  tar xzf "$TGZ" package/src/wordpress/wp-6.5.zip package/src/sqlite-database-integration/sqlite-database-integration.zip package/public/wp-6.5
  mkdir -p wp && (cd wp && unzip -q ../package/src/wordpress/wp-6.5.zip)
  cp -r --update=none package/public/wp-6.5/. wp/           # file statici (CodeMirror, stili del pannello…)
  rm -f wp/wp-content/database/.ht.sqlite                   # il pacchetto ha un database di un altro indirizzo
  (cd wp/wp-content/plugins && unzip -q -o ../../../package/src/sqlite-database-integration/sqlite-database-integration.zip)
  SQ="$DIR/wp/wp-content/plugins/sqlite-database-integration-main"
  sed -e "s#{SQLITE_IMPLEMENTATION_FOLDER_PATH}#$SQ#" -e "s#{SQLITE_PLUGIN}#sqlite-database-integration-main/load.php#" "$SQ/db.copy" > wp/wp-content/db.php
  python3 - "$DIR/wp/wp-config.php" <<'PY'
import re, secrets, sys
p = sys.argv[1]; s = open(p).read()
s = re.sub(r"put your unique phrase here", lambda m: secrets.token_hex(24), s)
s = s.replace("define( 'WP_DEBUG', false );", "define( 'WP_DEBUG', true );\ndefine( 'WP_DEBUG_LOG', true );\ndefine( 'WP_DEBUG_DISPLAY', false );\ndefine( 'DB_DIR', __DIR__ . '/wp-content/database/' );\ndefine( 'DB_FILE', '.ht.sqlite' );\ndefine( 'FS_METHOD', 'direct' );\ndefine( 'AUTOMATIC_UPDATER_DISABLED', true );\ndefine( 'WP_HTTP_BLOCK_EXTERNAL', true );")
open(p, 'w').write(s)
PY
  rm -rf package "$TGZ"
fi

# Sottocartella /nuovo e router per il server PHP integrato
mkdir -p site && ln -sfn "$DIR/wp" site/nuovo
cat > router.php <<'PHP'
<?php
$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH)); $root = $_SERVER['DOCUMENT_ROOT'];
if ($uri !== '/' && file_exists($root . $uri) && !is_dir($root . $uri)) return false;
if (is_dir($root . $uri) && file_exists(rtrim($root . $uri, '/') . '/index.php')) { $_SERVER['SCRIPT_NAME'] = rtrim($uri, '/') . '/index.php'; require rtrim($root . $uri, '/') . '/index.php'; return; }
if (is_dir($root . $uri) && file_exists(rtrim($root . $uri, '/') . '/index.html')) { header('Content-Type: text/html; charset=utf-8'); readfile(rtrim($root . $uri, '/') . '/index.html'); return; } // demo dei gestionali, come su Aruba
if (strpos($uri, '/nuovo') === 0) { $_SERVER['SCRIPT_NAME'] = '/nuovo/index.php'; require $root . '/nuovo/index.php'; return; }
http_response_code(404);
PHP
if ! curl -s -o /dev/null "http://127.0.0.1:$PORT/nuovo/wp-login.php"; then
  nohup php -S 127.0.0.1:$PORT -t "$DIR/site" "$DIR/router.php" > "$DIR/php.log" 2>&1 < /dev/null &
  disown
  sleep 1
fi

# Installazione (solo la prima volta)
if [ ! -f wp/wp-content/database/.ht.sqlite ]; then
  curl -s -o /dev/null -d "weblog_title=MoveOn Studio&user_name=admin&admin_password=prova-moveon-1&admin_password2=prova-moveon-1&pw_weak=1&admin_email=admin@example.com&blog_public=0" "http://127.0.0.1:$PORT/nuovo/wp-admin/install.php?step=2"
fi

# Plugin collegato alla cartella del repository (le modifiche si vedono subito)
ln -sfn "$REPO/wordpress/moveon-blocks" wp/wp-content/plugins/moveon-blocks
mkdir -p wp/wp-content/mu-plugins
printf '%s\n' '<?php' "add_filter( 'moveon_limite_richieste_ora', function () { return 1000; } ); // prove automatiche" > wp/wp-content/mu-plugins/prova-limiti.php
cp "$REPO/tests/tema-ostile.php" wp/wp-content/mu-plugins/tema-ostile.php   # simula le regole di Porto che interferivano

cat > wpcli.php <<'PHP'
<?php
$_SERVER['HTTP_HOST'] = '127.0.0.1:8080'; $_SERVER['REQUEST_URI'] = '/nuovo/';
define('WP_USE_THEMES', false);
require __DIR__ . '/wp/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/plugin.php';
eval($argv[1]);
PHP
php wpcli.php '
update_option("permalink_structure", "/%postname%/");
// I controlli provano sia il tema chiaro sia quello scuro: qui il sito segue il browser di prova (di serie è «Sempre scuro»)
$mo_s = get_option( "moveon_settings", array() ); $mo_s = is_array( $mo_s ) ? $mo_s : array(); $mo_s["tema"] = "auto"; update_option( "moveon_settings", $mo_s );
if ( ! is_plugin_active("moveon-blocks/moveon-blocks.php") ) { activate_plugin("moveon-blocks/moveon-blocks.php"); }
flush_rewrite_rules();
' 2>/dev/null
php wpcli.php '
if ( ! get_option("page_on_front") ) { $e = mo_crea_demo(true); echo "· Pagina demo creata\n"; }
if ( ! get_page_by_path("prova-classi") ) {
  $c = "[mo_hero]\n<div class=\"mo-section mo-section--alt\" style=\"min-height:60vh\"><h2 class=\"mo-overline mo-reveal\">Recensioni</h2><p class=\"mo-h1 mo-reveal mo-delay-2\">Cosa dicono di noi</p><div class=\"mo-stagger\"><div class=\"mo-card mo-card--pad mo-tilt\">Uno</div><div class=\"mo-card mo-card--pad\">Due</div><div class=\"mo-card mo-card--pad\">Tre</div></div><p class=\"mo-lead mo-words\">Testo con <strong>grassetto</strong> e un <a href=\"#top\">link</a> che si accende parola per parola.</p><div class=\"mo-parallax\" style=\"height:80px;background:var(--mo-brand)\"></div><a class=\"mo-btn mo-btn--primary mo-magnetic\" href=\"#top\">Pulsante</a></div><div style=\"height:120vh\"></div>";
  $id = wp_insert_post(["post_type"=>"page","post_status"=>"publish","post_title"=>"Prova classi","post_name"=>"prova-classi","post_content"=>$c]);
  update_post_meta($id, "_wp_page_template", "moveon-pagina-intera");
  echo "· Pagina prova-classi creata\n";
}
' 2>/dev/null
php wpcli.php '
$vecchia = get_page_by_path("prova-sfondo"); if ( $vecchia && ( false === strpos( $vecchia->post_content, "colore_titoli" ) || false !== strpos( $vecchia->post_content, "mo_portfolio" ) ) ) { wp_delete_post( $vecchia->ID, true ); $vecchia = null; }
if ( ! $vecchia ) {
  $img = mo_importa_immagine("pausa-cuffie.jpg", "Foto di prova per lo sfondo");
  $c = "[mo_garanzie sfondo_img=\"$img\" sfondo_opacita=\"40\"]\n[mo_contatti sfondo_img=\"$img\" sfondo_dimensione=\"contain\" sfondo_posizione=\"50% 0%\"]\n[mo_carosello sfondo_colore=\"#2563eb\" sfondo_testi=\"chiari\" anchor=\"pf2\"]\n[mo_garanzie sfondo_colore=\"#0f172a\" sfondo_testi=\"chiari\" anchor=\"gar2\"]\n[mo_carosello anchor=\"pf3\" sfondo_colore=\"#f59e0b\" sfondo_testi=\"scuri\" colore_titoli=\"#7c2d12\" colore_testi=\"#431407\" colore_etichette=\"#1d4ed8\"]";
  $id = wp_insert_post(["post_type"=>"page","post_status"=>"publish","post_title"=>"Prova sfondo","post_name"=>"prova-sfondo","post_content"=>$c]);
  update_post_meta($id, "_wp_page_template", "moveon-pagina-intera");
  echo "· Pagina prova-sfondo creata\n";
}
' 2>/dev/null
php wpcli.php '
$home = get_post( (int) get_option("page_on_front") );
$riga_car = "[vc_row full_width=\"stretch_row_content_no_spaces\" el_class=\"mo-riga\"][vc_column][mo_carosello][/vc_column][/vc_row]";
if ( $home && false !== strpos( $home->post_content, "[mo_portfolio" ) ) {
  // Il vecchio Portfolio non esiste più (1.2.0): al suo posto il carosello (una volta sola)
  $vecchia = "#\\[vc_row[^\\]]*\\]\\[vc_column\\]\\[mo_portfolio[^\\]]*\\]\\[/vc_column\\]\\[/vc_row\\]#";
  $c = preg_replace( $vecchia, false === strpos( $home->post_content, "[mo_carosello" ) ? $riga_car : "", $home->post_content, 1 );
  wp_update_post( array( "ID" => $home->ID, "post_content" => $c ) );
  echo "· Vecchio Portfolio tolto dalla home\n";
}
$p = get_posts( array( "post_type" => MO_CPT, "name" => "forno-aurora", "numberposts" => 1 ) );
if ( $p && ! get_post_meta( $p[0]->ID, "_mo_galleria", true ) ) {
  $ids = array( mo_importa_immagine( "pausa-cuffie.jpg", "Foto di prova 1" ), mo_importa_immagine( "idea-arcobaleno.jpg", "Foto di prova 2" ), mo_importa_immagine( "contatti-lettore.jpg", "Foto di prova 3" ) );
  update_post_meta( $p[0]->ID, "_mo_galleria", implode( ",", array_filter( $ids ) ) );
  update_post_meta( $p[0]->ID, "_mo_risultato", "+40% di clienti nuovi nei primi tre mesi." );
  wp_update_post( array( "ID" => $p[0]->ID, "post_content" => "<p>Il racconto del progetto: <strong>come è nato</strong> il marchio del forno.</p>" ) );
  echo "· Galleria di prova su Forno Aurora\n";
}
if ( ! get_page_by_path( "prova-chi-siamo" ) ) {
  $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => "Prova Chi siamo", "post_name" => "prova-chi-siamo", "post_content" => mo_riga( "[mo_chi_siamo]" ) . mo_riga( "[mo_contatti]" ) ) );
  update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
  echo "· Pagina prova-chi-siamo creata\n";
}
if ( ! get_page_by_path( "prova-sfumatura" ) ) {
  $img = mo_importa_immagine( "pausa-cuffie.jpg", "Foto di prova per lo sfondo" );
  $c = mo_riga( "[mo_intestazione titolo=\"Prova sfumatura\" sfondo_img=\"$img\" sfondo_opacita=\"40\" sfumatura=\"300\"]" ) . mo_riga( "[mo_punti sfondo_colore=\"#182343\" sfondo_testi=\"chiari\"]" ) . mo_riga( "[mo_invito sfondo_colore=\"#ffffff\" sfondo_testi=\"scuri\"]" );
  $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => "Prova sfumatura", "post_name" => "prova-sfumatura", "post_content" => $c ) );
  update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
  echo "· Pagina prova-sfumatura creata\n";
}
// Pagine Chi sono, Servizi (+ una per servizio), Contatti, menu con le pagine, home alleggerita (come con MoveOn → Strumenti)
$nuove = mo_crea_pagine();
if ( $nuove ) { echo "· Pagine create: " . count( $nuove ) . "\n"; }
mo_crea_menu_pagine();
$a = mo_alleggerisci_home();
if ( ! empty( $a["fatto"] ) ) { echo "· Home alleggerita\n"; }
flush_rewrite_rules( false );
' 2>/dev/null
php wpcli.php '
if ( ! get_page_by_path( "prova-chi-breve" ) ) {
  $img = mo_importa_immagine( "contatti-lettore.jpg", "Foto di prova per Chi sono" );
  $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => "Prova Chi sono breve", "post_name" => "prova-chi-breve", "post_content" => mo_riga( "[mo_chi_breve immagine=\"$img\" immagine_pos=\"50% 40%\"]" ) ) );
  update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
  echo "· Pagina prova-chi-breve creata\n";
}
' 2>/dev/null
php wpcli.php '
foreach ( array( "prova-hero-portale" => "[mo_hero transizione=\"portale\"]", "prova-hero-fissa" => "[mo_hero stile=\"fissa\" transizione=\"portale\"]" ) as $slug => $sc ) {
  if ( ! get_page_by_path( $slug ) ) {
    $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => $slug, "post_name" => $slug, "post_content" => mo_riga( $sc ) . mo_riga( "[mo_chi_breve]" ) ) );
    update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
    echo "· Pagina $slug creata\n";
  }
}
' 2>/dev/null
php wpcli.php '
if ( ! get_page_by_path( "prova-pausa-unita" ) ) {
  $c = mo_riga( "[mo_chi_breve]" ) . mo_riga( "[mo_pausa frase=\"Prova|unita\" punto_focale=\"40% 30%\"]" ) . mo_riga( "[mo_garanzie]" );
  $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => "Prova Pausa unita", "post_name" => "prova-pausa-unita", "post_content" => $c ) );
  update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
  echo "· Pagina prova-pausa-unita creata\n";
}
' 2>/dev/null
# Gestionali (1.15.0): pagina, menu, schede, riquadro del pannello; demo nella cartella demo dentro WordPress
php wpcli.php 'mo_aggiungi_gestionali();' >/dev/null 2>&1 || true
if [ -d "$REPO/demo-gestionali/demo" ]; then mkdir -p wp/demo && cp -r "$REPO/demo-gestionali/demo/." wp/demo/; fi
# Servizi tra due sezioni scure, per lo sfondo che cambia scorrendo (1.14.0)
php wpcli.php '
if ( ! get_page_by_path( "prova-servizi-scorre" ) ) {
  $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => "Prova servizi scorre", "post_name" => "prova-servizi-scorre", "post_content" => mo_riga( "[mo_carosello]" ) . mo_riga( "[mo_servizi]" ) . mo_riga( "[mo_contatti]" ) ) );
  update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
  echo "· Pagina prova-servizi-scorre creata\n";
}
' 2>/dev/null
# Contatti su sfondo bianco con «Testi scuri» (1.16.1)
php wpcli.php '
if ( ! get_page_by_path( "prova-contatti-bianco" ) ) {
  $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => "Prova contatti bianco", "post_name" => "prova-contatti-bianco", "post_content" => mo_riga( "[mo_servizi]" ) . mo_riga( "[mo_contatti sfondo_colore=\"#ffffff\" sfondo_testi=\"scuri\"]" ) ) );
  update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
  echo "· Pagina prova-contatti-bianco creata\n";
}
' 2>/dev/null
# Contatti su fondo azzurro con «Testi scuri», come la pagina Contatti del cliente (1.16.10)
php wpcli.php '
if ( ! get_page_by_path( "prova-contatti-azzurro" ) ) {
  $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => "Prova contatti azzurro", "post_name" => "prova-contatti-azzurro", "post_content" => mo_riga( "[mo_contatti sfondo_colore=\"#60a5fa\" sfondo_testi=\"scuri\"]" ) . mo_riga( "[mo_contatti anchor=\"contatti-scuri\"]" ) ) );
  update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
  echo "· Pagina prova-contatti-azzurro creata\n";
}
' 2>/dev/null
# A capo come li salva WPBakery (Invio = <br /> + a capo) e vecchio titolo di Chi sono (1.17.1)
php wpcli.php '
if ( ! get_page_by_path( "prova-a-capo" ) ) {
  $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => "Prova a capo", "post_name" => "prova-a-capo", "post_content" => mo_riga( "[mo_intestazione titolo=\"25 anni di comunicazione. Un solo referente.\" testo=\"Prova\"]" ) . mo_riga( "[mo_invito testo=\"Raccontami la tua idea: ti dico come darle forma,<br />\ncon tempi e costi chiari.\"]" ) ) );
  update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
  echo "· Pagina prova-a-capo creata\n";
}
' 2>/dev/null
# Cosa realizzo con la foto a maschera e il riquadro (1.16.8)
php wpcli.php '
if ( ! get_page_by_path( "prova-elenco-foto" ) ) {
  $f = mo_importa_immagine( "pausa-cuffie.jpg", "Foto di prova per lo sfondo" );
  $c = mo_riga( "[mo_elenco immagine=\"$f\" titolo=\"Dal sito vetrina al negozio online.\"]" ) . mo_riga( "[mo_elenco immagine=\"$f\" riquadro_titolo=\"-\" riquadro_testo=\"-\" anchor=\"senza-riquadro\"]" ) . mo_riga( "[mo_elenco anchor=\"senza-foto\"]" );
  $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => "Prova elenco foto", "post_name" => "prova-elenco-foto", "post_content" => $c ) );
  update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
  echo "· Pagina prova-elenco-foto creata\n";
}
' 2>/dev/null
# Come lavoro con la foto a sinistra e i passi su due file (1.16.5), dopo i Punti di forza su sfondo blu
php wpcli.php '
if ( ! get_page_by_path( "prova-passi-foto" ) ) {
  $f = mo_importa_immagine( "contatti-lettore.jpg", "Foto di prova per Chi sono" );
  $c = mo_riga( "[mo_punti sfondo_colore=\"#223ab8\" sfondo_testi=\"chiari\"]" ) . mo_riga( "[mo_passi immagine=\"$f\"]" ) . mo_riga( "[mo_passi anchor=\"senza-foto\"]" );
  $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => "Prova passi foto", "post_name" => "prova-passi-foto", "post_content" => $c ) );
  update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
  echo "· Pagina prova-passi-foto creata\n";
}
' 2>/dev/null
# Foto per smartphone (1.13.0): ogni foto ha la sua versione per il telefono
php wpcli.php '
if ( ! get_page_by_path( "prova-foto-telefono" ) ) {
  $pc = mo_importa_immagine( "pausa-cuffie.jpg", "Foto di prova per lo sfondo" );
  $tel = mo_importa_immagine( "contatti-lettore.jpg", "Foto di prova per Chi sono" );
  $cb = mo_importa_immagine( "idea-arcobaleno.jpg", "Foto di prova 2" );
  $slide = rawurlencode( wp_json_encode( array( array( "settore" => "Uno", "immagine" => (string) $pc, "immagine_tel" => (string) $tel, "posizione" => "50% 50%" ), array( "settore" => "Due", "immagine" => (string) $cb, "posizione" => "50% 50%" ) ) ) );
  $c = mo_riga( "[mo_hero slide=\"$slide\"]" ) . mo_riga( "[mo_chi_breve immagine=\"$cb\" immagine_tel=\"$tel\" apertura_img=\"$pc\" apertura_img_tel=\"$tel\" sfondo_img=\"$pc\" sfondo_img_tel=\"$tel\" sfondo_opacita=\"40\"]" ) . mo_riga( "[mo_garanzie sfondo_img=\"$pc\" anchor=\"g2\"]" );
  $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => "Prova foto telefono", "post_name" => "prova-foto-telefono", "post_content" => $c ) );
  update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
  echo "· Pagina prova-foto-telefono creata\n";
}
' 2>/dev/null
# Video di sfondo: un breve video di prova (serve ffmpeg) e la pagina prova-video
if command -v ffmpeg >/dev/null && [ ! -f wp/wp-content/uploads/prova-video.mp4 ]; then
  mkdir -p wp/wp-content/uploads
  ffmpeg -loglevel error -y -f lavfi -i "testsrc2=size=640x360:rate=25:duration=4" -c:v libx264 -pix_fmt yuv420p -an wp/wp-content/uploads/prova-video.mp4
fi
php wpcli.php '
if ( ! get_page_by_path( "prova-video" ) && file_exists( WP_CONTENT_DIR . "/uploads/prova-video.mp4" ) ) {
  $v = "/wp-content/uploads/prova-video.mp4";
  $img = mo_importa_immagine( "pausa-cuffie.jpg", "Foto di prova per lo sfondo" );
  $c = mo_riga( "[mo_intestazione titolo=\"Prova video\" sfondo_video=\"$v\" sfondo_video_opacita=\"60\" sfumatura=\"200\"]" ) . mo_riga( "[mo_punti sfondo_colore=\"#182343\" sfondo_testi=\"chiari\" sfondo_img=\"$img\" sfondo_video=\"$v\" sfondo_video_opacita=\"50\" sfondo_sfumatura=\"entrambi\" anchor=\"pv2\"]" ) . mo_riga( "[mo_invito sfondo_video=\"$v\" sfondo_sfumatura=\"basso\" sfondo_sfumatura_ampiezza=\"55\" sfondo_video_telefono=\"no\"]" );
  $id = wp_insert_post( array( "post_type" => "page", "post_status" => "publish", "post_title" => "Prova video", "post_name" => "prova-video", "post_content" => $c ) );
  update_post_meta( $id, "_wp_page_template", "moveon-pagina-intera" );
  echo "· Pagina prova-video creata\n";
}
' 2>/dev/null
# Demo del pannello clienti (studio dentistico), con una password nota per i controlli
php wpcli.php '
wp_set_current_user( 1 );
$d = mo_demo_crea( false );
$u = get_user_by( "login", MO_DEMO_UTENTE );
if ( $u && ( $d["password"] ?? "" ) !== "demo-prova-1" ) {
  wp_set_password( "demo-prova-1", $u->ID );
  $d["password"] = "demo-prova-1";
  update_option( "mo_pannello_demo", $d, false );
}
flush_rewrite_rules( false );
' 2>/dev/null
echo "Pronto: http://127.0.0.1:$PORT/nuovo/  (pannello: admin / prova-moveon-1 · pannello clienti: /nuovo/gestione/ dentista-demo / demo-prova-1)"
