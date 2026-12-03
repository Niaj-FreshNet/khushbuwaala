// Small text helpers shared by server and client components.

/** Fills "{name}" placeholders: fill("{n} perfumes", { n: 3 }) → "3 perfumes" */
export const fill = (text: string, vars: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m))

/** English needs "1 item" / "2 items"; Bangla uses one form. Pass both forms of the language. */
export const plural = (n: number, one: string, other: string): string => fill(n === 1 ? one : other, { n })
