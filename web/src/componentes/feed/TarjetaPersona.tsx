/**
 * TARJETA DE UNA PERSONA (como Tinder, 5 dic): sus fotos a pantalla grande (se pasan de lado), su nombre,
 * "N salidas verificadas" (solo con 3 o más), su frase y sus intereses. Sin seguidores: en DORA solo
 * se siguen comunidades. En tu propio perfil es "Tu portada": se arma sola con 3 intereses
 * (data-portada) y los huecos invitan a elegir más.
 */
import { iniciales, INTERESES_PARA_PORTADA, interesesDePortada } from '@/dominio/perfiles';
import { textoSalidasVerificadas } from '@/dominio/feed';
import { Fotos } from './Fotos';
import estilos from './feed.module.css';

type Props = {
  nombre: string;
  fotos: string[];
  frase: string | null;
  intereses: readonly string[];
  salidasVerificadas: number;
  esMia: boolean;
};

export function TarjetaPersona({ nombre, fotos, frase, intereses, salidasVerificadas, esMia }: Props) {
  const areas = interesesDePortada(intereses);
  const huecos = esMia ? Math.max(0, INTERESES_PARA_PORTADA - areas.length) : 0;
  const salidas = textoSalidasVerificadas(salidasVerificadas);
  return (
    <section className={estilos.persona} aria-label={esMia ? 'Tu portada' : `Perfil de ${nombre}`}
      data-portada={esMia ? (areas.length >= INTERESES_PARA_PORTADA ? 'armada' : 'a-medias') : undefined}>
      {fotos.length > 0 ? <Fotos fotos={fotos} de={nombre} /> : <span className={estilos.personaIniciales} aria-hidden="true">{iniciales(nombre)}</span>}
      <div className={estilos.personaPie}>
        <h1 className={estilos.personaNombre}>{nombre}</h1>
        {salidas && <p className={estilos.personaDato}>{salidas}</p>}
        {frase && <p className={estilos.frase}>{frase}</p>}
        <ul className={estilos.chips} aria-label={esMia ? 'Lo que te mueve' : 'Lo que le mueve'}>
          {areas.map((a) => <li key={a.id}>{a.nombre}</li>)}
          {Array.from({ length: huecos }, (_, i) => <li key={`hueco-${i}`} aria-hidden="true">+</li>)}
        </ul>
      </div>
    </section>
  );
}
