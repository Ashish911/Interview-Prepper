/** A Module or Step number as the design shows it: two digits, e.g. "03". */
export const twoDigits = (n: number) => String(n).padStart(2, '0')

/** A count and its noun, e.g. "1 Topic" or "3 Topics". */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
