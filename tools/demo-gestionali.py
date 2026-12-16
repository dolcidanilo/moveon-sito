"""Prepara le demo dei gestionali per il sito: dagli originali (demo-gestionali/originali/*.html) crea
demo-gestionali/demo/<nome>/index.html con
  - <meta name="robots" content="noindex, nofollow"> (le demo non devono uscire su Google),
  - la barra «Versione dimostrativa · MoveOn Studio» con il link per tornare alla pagina Gestionali,
e lo zip dist/demo-gestionali.zip con la cartella «demo» al primo livello.
Le demo vanno caricate DENTRO la cartella di WordPress (oggi moveonstudio.it/nuovo/demo/…): così il link
relativo ../../servizi/gestionali/ funziona prima e dopo lo spostamento del sito, e Duplicator le porta con sé.
Uso: python3 tools/demo-gestionali.py
"""
import os
import zipfile

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(ROOT, 'demo-gestionali', 'originali')
OUT = os.path.join(ROOT, 'demo-gestionali', 'demo')
ZIP = os.path.join(ROOT, 'dist', 'demo-gestionali.zip')

META = '<meta name="robots" content="noindex, nofollow">'
BARRA = """<!-- MoveOn Studio: barra della versione dimostrativa -->
<style>
#mo-demo-bar{position:fixed;left:12px;bottom:12px;z-index:2147483000;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 24px);padding:8px 8px 8px 14px;border-radius:999px;background:rgba(24,35,67,.92);color:#f4f5f7;font:600 12px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
#mo-demo-bar a{color:#182343;background:#f59e0b;border-radius:999px;padding:6px 12px;text-decoration:none;white-space:nowrap}
#mo-demo-bar a:focus-visible,#mo-demo-bar button:focus-visible{outline:2px solid #fff;outline-offset:2px}
#mo-demo-bar button{width:26px;height:26px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.14);color:#f4f5f7;font:700 15px/26px system-ui,sans-serif;cursor:pointer}
@media print{#mo-demo-bar{display:none}}
</style>
<div id="mo-demo-bar" role="note"><span>Versione dimostrativa · MoveOn Studio</span><a href="../../servizi/gestionali/">← Torna al sito</a><button type="button" aria-label="Nascondi questa barra" onclick="this.parentNode.remove()">×</button></div>
<!-- /MoveOn Studio -->"""


def prepara(nome, html):
    if 'mo-demo-bar' in html:
        return html  # già preparata
    low = html.lower()
    i = low.find('</head>')
    assert i > 0, nome + ': manca </head>'
    html = html[:i] + META + html[i:]
    j = html.lower().rfind('</body>')
    if j < 0:
        return html + BARRA
    return html[:j] + BARRA + html[j:]


def main():
    nomi = sorted(f[:-5] for f in os.listdir(SRC) if f.endswith('.html'))
    os.makedirs(os.path.dirname(ZIP), exist_ok=True)
    with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
        for nome in nomi:
            html = open(os.path.join(SRC, nome + '.html'), encoding='utf-8').read()
            pronto = prepara(nome, html)
            cartella = os.path.join(OUT, nome)
            os.makedirs(cartella, exist_ok=True)
            open(os.path.join(cartella, 'index.html'), 'w', encoding='utf-8').write(pronto)
            z.writestr(f'demo/{nome}/index.html', pronto)
    print('Demo pronte:', ', '.join(nomi), '→', os.path.relpath(ZIP, ROOT))


if __name__ == '__main__':
    main()
