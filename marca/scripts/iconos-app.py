"""
ÍCONOS DE LA APP INSTALADA: arma los íconos de DORA para el teléfono desde el isotipo oficial.
No redibuja el logo: lo centra tal cual sobre el fondo de la app (--bg de web/src/estilos/tokens.css).
Correr desde la raíz del repo: python3 marca/scripts/iconos-app.py
"""
from pathlib import Path
from PIL import Image

MARCA = Path(__file__).resolve().parent.parent
FONDO = (0x05, 0x06, 0x0B, 255)  # igual a --bg; la prueba del manifest vigila que no se separen
ISOTIPO = Image.open(MARCA / 'isotipo-original.png').convert('RGBA')

# nombre → (lado en px, alto del isotipo como parte del lado)
# El "maskable" deja el logo dentro del círculo seguro (80 % central) porque Android lo recorta.
ICONOS = {
    'icono-192.png': (192, 0.66),
    'icono-512.png': (512, 0.66),
    'icono-512-maskable.png': (512, 0.5),
    'apple-180.png': (180, 0.62),
}


def icono(lado: int, proporcion: float) -> Image.Image:
    lienzo = Image.new('RGBA', (lado, lado), FONDO)
    alto = round(lado * proporcion)
    ancho = round(ISOTIPO.width * alto / ISOTIPO.height)
    logo = ISOTIPO.resize((ancho, alto), Image.LANCZOS)
    lienzo.alpha_composite(logo, ((lado - ancho) // 2, (lado - alto) // 2))
    return lienzo.convert('RGB')


for nombre, (lado, proporcion) in ICONOS.items():
    icono(lado, proporcion).save(MARCA / 'app' / nombre, optimize=True)
    print(f'✓ {nombre}')
