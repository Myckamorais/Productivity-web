import { clsx, type ClassValue } from 'clsx'

/**
 * Junta classes CSS condicionalmente: cn('px-4', ativo && 'bg-primary') → "px-4 bg-primary".
 * Evita concatenar strings na mão (e os espaços/undefined que isso costuma deixar).
 */
export function cn(...values: ClassValue[]): string {
  return clsx(values)
}
