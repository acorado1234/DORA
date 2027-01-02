/**
 * SI LLUEVE (s52-1): qué lugar puede ser el plan B de un encuentro y cómo queda el encuentro al pasarse.
 * Un plan B es un lugar del catálogo (activo y aprobado), techado, de la misma zona y distinto del lugar del encuentro.
 * Espejo de la regla de la base (trigger eventos_plan_b, migración 20270113030000_si_llueve.sql).
 */

export type LugarParaPlanB = { id: string; activo: boolean; estado: string; techado: boolean; zona: string | null };

export type EncuentroConPlanB = { lugarId: string; planBLugarId: string | null };

/** La zona como la compara la base: sin mayúsculas ni espacios de más. Vacía = null. */
export function zonaComparable(zona: string | null): string | null {
  const limpia = (zona ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  return limpia === '' ? null : limpia;
}

/** Dos lugares están en la misma zona solo si los dos la tienen y coincide. */
export function mismaZona(a: string | null, b: string | null): boolean {
  const zonaA = zonaComparable(a);
  return zonaA !== null && zonaA === zonaComparable(b);
}

export function puedeSerPlanB(principal: LugarParaPlanB, candidato: LugarParaPlanB): boolean {
  return candidato.id !== principal.id
    && candidato.activo && candidato.estado === 'aprobado'
    && candidato.techado
    && mismaZona(principal.zona, candidato.zona);
}

/** Los lugares que se pueden ofrecer como plan B de `principal`, en el mismo orden en que vienen. */
export function opcionesDePlanB<L extends LugarParaPlanB>(principal: LugarParaPlanB, lugares: L[]): L[] {
  return lugares.filter((l) => puedeSerPlanB(principal, l));
}

/** Pasarse al plan B: el encuentro queda en el lugar techado y ya no tiene otro plan B. Sin plan B, no cambia (null). */
export function cambiarAPlanB(encuentro: EncuentroConPlanB): EncuentroConPlanB | null {
  if (!encuentro.planBLugarId) return null;
  return { lugarId: encuentro.planBLugarId, planBLugarId: null };
}
