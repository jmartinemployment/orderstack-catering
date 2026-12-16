import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Per geek-style-guide.html: never pass font-black and Sora font class through tailwind-merge,
 * because twMerge drops one of them and headings render light. Use clsx directly for headings.
 */
export function headingCn(...inputs: ClassValue[]) {
  return clsx(inputs);
}
