'use client';
/**
 * OFERTA DE INSTALAR: guarda el aviso "se puede instalar" que da Chrome en Android (beforeinstallprompt).
 * Chrome lo da una sola vez y temprano, así que se escucha desde el arranque (RegistrarServiceWorker)
 * y la tarjeta de Mi semana lo usa cuando aparece.
 */

type OfertaDeInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

let oferta: OfertaDeInstalar | null = null;
const avisos = new Set<() => void>();

function cambiarOferta(nueva: OfertaDeInstalar | null) {
  oferta = nueva;
  for (const avisar of avisos) avisar();
}

/** Empieza a escuchar; devuelve cómo dejar de hacerlo. */
export function escucharOfertaDeInstalar(): () => void {
  const guardar = (evento: Event) => {
    evento.preventDefault();
    cambiarOferta(evento as OfertaDeInstalar);
  };
  const olvidar = () => cambiarOferta(null);
  window.addEventListener('beforeinstallprompt', guardar);
  window.addEventListener('appinstalled', olvidar);
  return () => {
    window.removeEventListener('beforeinstallprompt', guardar);
    window.removeEventListener('appinstalled', olvidar);
  };
}

export function suscribirOferta(avisar: () => void): () => void {
  avisos.add(avisar);
  return () => avisos.delete(avisar);
}

export function hayOfertaDeInstalar(): boolean {
  return oferta !== null;
}

/** Abre la ventana del sistema para instalar. true si la persona aceptó. */
export async function instalarConOferta(): Promise<boolean> {
  if (!oferta) return false;
  const actual = oferta;
  cambiarOferta(null);
  await actual.prompt();
  return (await actual.userChoice).outcome === 'accepted';
}
