'use client';
/**
 * PARA EMPEZAR: en la tarjeta "Ahora", después de "Ya llegué", una frase chica para romper el hielo.
 * Todos los del encuentro ven la misma (semilla = id del encuentro); "Otra" solo cambia la tuya y no se guarda.
 * Reglas y frases en dominio/paraEmpezar.ts.
 */
import { useState } from 'react';
import { paraEmpezar } from '@/dominio/paraEmpezar';
import estilos from './eventos.module.css';

export function ParaEmpezar({ interes, eventoId }: { interes: string | null; eventoId: string }) {
  const [salto, setSalto] = useState(0);
  return (
    <div className={estilos.paraEmpezar} aria-label="Para empezar" role="group">
      <span className={estilos.paraEmpezarTitulo}>Para empezar</span>
      <p className={estilos.paraEmpezarFrase} aria-live="polite">{paraEmpezar(interes, eventoId, salto)}</p>
      <button type="button" className={estilos.meQuieroIrEnlace} onClick={() => setSalto((s) => s + 1)}>Otra</button>
    </div>
  );
}
