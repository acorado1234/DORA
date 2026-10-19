#!/usr/bin/env python3
"""Constructor de DORA.

Une las piezas de app/fuente/ en un solo archivo listo para publicar
(app/dist/dora.html), en el orden exacto que dice app/piezas.json.

Uso (desde la raíz del repo):
    python3 herramientas/construir.py

Qué hace, paso a paso:
  1. Lee app/piezas.json (plantilla, estilos, scripts y salida).
  2. A cada pieza le quita su ficha inicial (el comentario /** ... */ de arriba),
     que es documentación para nosotros y no hace falta en la app publicada.
  3. Pone todos los estilos donde la plantilla dice /* @estilos */
     y todos los scripts donde dice /* @scripts */.
  4. Cambia cada @recurso(ruta) por la imagen embebida (data URI en base64).
     La ruta es desde la raíz del repo; los logos viven en marca/.
  5. Escribe app/dist/dora.html.

Solo usa la biblioteca estándar de Python: no hay nada que instalar.
"""
import base64
import json
import mimetypes
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
APP = RAIZ / 'app'
FUENTE = APP / 'fuente'

MARCA_ESTILOS = '/* @estilos */\n'
MARCA_SCRIPTS = '/* @scripts */\n'
RECURSO = re.compile(r'@recurso\(([^)]+)\)')
TIPOS = {'.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp'}


def error(msg):
    sys.exit('✗ ' + msg)


def leer(ruta):
    p = APP / ruta
    if not p.is_file():
        error(f'No existe la pieza {ruta} (está en app/piezas.json pero no en disco).')
    return p.read_text(encoding='utf-8')


def sin_ficha(texto):
    """Quita el comentario /** ... */ con el que arranca cada pieza."""
    if texto.startswith('/**\n'):
        fin = texto.find('\n */\n')
        if fin == -1:
            error('Una ficha /** ... */ no está cerrada.')
        return texto[fin + len('\n */\n'):]
    return texto


def unir(rutas):
    return ''.join(sin_ficha(leer(r)) for r in rutas)


def incrustar(m):
    ruta = RAIZ / m.group(1)
    if not ruta.is_file():
        error(f'No existe el recurso {m.group(1)} (la ruta es desde la raíz del repo).')
    tipo = TIPOS.get(ruta.suffix) or mimetypes.guess_type(ruta.name)[0]
    return f'data:{tipo};base64,' + base64.b64encode(ruta.read_bytes()).decode()


def revisar_manifiesto(m):
    """Avisa si hay piezas en disco que nadie anotó en piezas.json (código huérfano)."""
    anotadas = set(m['estilos']) | set(m['scripts'])
    for carpeta, ext in (('estilos', '*.css'), ('js', '*.js')):
        for p in sorted((FUENTE / carpeta).rglob(ext)):
            rel = p.relative_to(APP).as_posix()
            if rel not in anotadas:
                error(f'{rel} existe pero no está en app/piezas.json. Anotala o borrala.')
    repetidas = [r for r in anotadas if (m['estilos'] + m['scripts']).count(r) > 1]
    if repetidas:
        error('Piezas repetidas en app/piezas.json: ' + ', '.join(repetidas))


def construir():
    m = json.loads((APP / 'piezas.json').read_text(encoding='utf-8'))
    revisar_manifiesto(m)
    html = leer(m['plantilla'])
    for marca in (MARCA_ESTILOS, MARCA_SCRIPTS):
        if html.count(marca) != 1:
            error(f'La plantilla debe tener exactamente una línea {marca.strip()}')
    html = html.replace(MARCA_ESTILOS, unir(m['estilos']))
    html = html.replace(MARCA_SCRIPTS, unir(m['scripts']))
    html = RECURSO.sub(incrustar, html)
    salida = APP / m['salida']
    salida.parent.mkdir(parents=True, exist_ok=True)
    salida.write_text(html, encoding='utf-8', newline='\n')
    kb = salida.stat().st_size / 1024
    print(f'✓ {salida.relative_to(RAIZ)} · {len(m["estilos"])} estilos · {len(m["scripts"])} scripts · {kb:.0f} KB')
    return salida


if __name__ == '__main__':
    construir()
