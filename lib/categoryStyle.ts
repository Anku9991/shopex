/** Each category gets its own colour field. Unknown slugs cycle through the set. */
const styles = [
  { bg: "#7b1e3a", fg: "#fbe9ed", accent: "#e8c94a" },   // maroon
  { bg: "#eba6b1", fg: "#22121a", accent: "#7b1e3a" },   // blush
  { bg: "#22121a", fg: "#f6e9ec", accent: "#eba6b1" },   // ink
  { bg: "#b4920e", fg: "#1d0f15", accent: "#fffbf8" },   // gold
];
const bySlug: Record<string, number> = { textiles: 0, cosmetics: 1, electronics: 2, jewellery: 3 };
export const categoryStyle = (slug: string, i = 0) => styles[bySlug[slug] ?? i % styles.length];
