import { twMerge } from 'tailwind-merge'

// Compatible with clsx/cva class name inputs (not exported from class-variance-authority main entry)
type ClassValue = string | number | boolean | undefined | null | ClassValue[] | Record<string, boolean | undefined | null>

export function cn(...inputs: ClassValue[]) {
  // @ts-expect-error
  return twMerge(...inputs)
}

