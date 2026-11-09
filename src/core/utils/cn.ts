import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Single canonical class combiner for every BuzMag component. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
