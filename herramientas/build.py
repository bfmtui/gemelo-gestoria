#!/usr/bin/env python3
"""Genera la edición Firebase del Gemelo a partir del index.html original (el de Claude).
Uso: python3 build.py <index.html original> <carpeta de salida>"""
import sys, re, shutil, os
src, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
h = open(src, encoding='utf-8').read()
os.makedirs(out, exist_ok=True)

def rep(old, new, count=1):
    global h
    if old not in h:
        print('AVISO: no encontrado ->', old[:70]); return
    h = h.replace(old, new, count)

# Versiones: la del Gemelo (de su historial), la de la edición Firebase (del adaptador) y la del APK
import json
gem = re.search(r"\[\s*'(\d+\.\d+)'\s*,\s*'\d\d/\d\d/\d{4}'", h).group(1)
fbv = re.search(r"var EDICION = '([\d.]+)'", open(os.path.join(here, 'firebase-shim.js'), encoding='utf-8').read()).group(1)
apk = sys.argv[3] if len(sys.argv) > 3 else '2.1'
build = {'gemelo': gem, 'firebase': fbv, 'apk': apk, 'apk_url': 'GemeloGestoria-v' + apk + '.apk'}
# 1) Cargar configuración y adaptador antes que cualquier script de la página
i = h.find('<script')
h = h[:i] + '<script>window.GEMELO_BUILD=' + json.dumps(build) + ';</script><script src="firebase-config.js"></script><script src="firebase-shim.js"></script>\n' + h[i:]
json.dump(build, open(os.path.join(out, 'version.json'), 'w'))
print('Versiones:', build)
# 2) Textos que hablan de Claude
rep("No se ha podido abrir tu espacio privado en Claude (", "No se ha podido abrir la base de datos de Firebase (")
rep("Los datos se guardan en el espacio privado de tu cuenta de Claude, dentro de esta página. Nadie más los ve, aunque compartas el enlace, y no se envían a ningún otro sitio.",
    "Los datos se guardan en tu proyecto de Firebase (Google). Solo entran los correos autorizados en las reglas de Firebase.")
rep("setStore('Guardado en tu espacio privado','ok')", "setStore('Guardado en Firebase','ok')")
rep("quien abre la app necesita además tu cuenta de Claude.", "quien abre la app necesita además un correo autorizado en Firebase.")
rep("Todavía no han llegado tus datos de Claude.", "Todavía no han llegado tus datos de Firebase.")
rep("const APP_URL='https://claude.ai/artifact/Bh1xHHPcncSfU7dbcXgBU2';", "const APP_URL=location.href.split('#')[0];")
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(h)
for f in ['firebase-shim.js']:
    shutil.copy(os.path.join(here, f), os.path.join(out, f))
# Archivos de datos que la página lee junto a ella (ayudas, normativa, APK…)
srcdir = os.path.dirname(os.path.abspath(src))
for f in sorted(os.listdir(srcdir)):
    if f.endswith('.json') and f != 'apk-android.json':
        shutil.copy(os.path.join(srcdir, f), os.path.join(out, f))
open(os.path.join(out, 'CNAME'), 'w').write('gemelo.kenoa.es\n')
print('OK ->', out)
