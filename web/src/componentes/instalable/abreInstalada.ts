'use client';
/**
 * ABRE INSTALADA: DORA se abre desde la app de la tienda, a pantalla completa (Android) o con
 * navigator.standalone (iPhone). La usan la invitación a instalar y "Avisame cuando se arme".
 */
import { esAppNativa } from '@/dominio/instalable';

export function abreInstalada(): boolean {
  if (esAppNativa((window as Window & { Capacitor?: unknown }).Capacitor)) return true;
  const iphone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iphone || window.matchMedia('(display-mode: standalone)').matches;
}
