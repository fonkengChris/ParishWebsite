/** Split a multi-line admin field into its non-empty lines (one point or step per line). */
export const toLines = (value?: string): string[] =>
  (value || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
