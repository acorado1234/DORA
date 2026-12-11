"""ICONOS DE ANDROID: arma el ícono y la pantalla de arranque de la app desde marca/app (sin tocar el logo).
Correr desde movil/ después de cambiar marca/app: python3 iconos.py (necesita Pillow)."""
from pathlib import Path
from PIL import Image

MARCA = Path('../marca/app')
RES = Path('android/app/src/main/res')
COLOR_FONDO = (5, 6, 11)
DENSIDADES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def guardar_cuadrado(origen: Image.Image, lado: int, destino: Path) -> None:
    origen.resize((lado, lado), Image.LANCZOS).save(destino)


def pantalla_de_arranque(icono: Image.Image, ancho: int, alto: int, destino: Path) -> None:
    fondo = Image.new('RGB', (ancho, alto), COLOR_FONDO)
    lado = min(ancho, alto) // 3
    chico = icono.resize((lado, lado), Image.LANCZOS)
    fondo.paste(chico, ((ancho - lado) // 2, (alto - lado) // 2), chico)
    fondo.save(destino)


def main() -> None:
    icono = Image.open(MARCA / 'icono-512.png').convert('RGBA')
    recortable = Image.open(MARCA / 'icono-512-maskable.png').convert('RGBA')
    for nombre, factor in DENSIDADES.items():
        carpeta = RES / f'mipmap-{nombre}'
        guardar_cuadrado(icono, round(48 * factor), carpeta / 'ic_launcher.png')
        guardar_cuadrado(icono, round(48 * factor), carpeta / 'ic_launcher_round.png')
        guardar_cuadrado(recortable, round(108 * factor), carpeta / 'ic_launcher_foreground.png')
    for archivo in RES.glob('drawable*/splash.png'):
        with Image.open(archivo) as actual:
            ancho, alto = actual.size
        pantalla_de_arranque(icono, ancho, alto, archivo)


if __name__ == '__main__':
    main()
