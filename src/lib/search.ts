/**
 * Product search. Matches the query against the products loaded by
 * `getProducts()` in memory (fine at this catalogue size) and ranks them by
 * where the words matched: name first, then category, colour, department,
 * material and description.
 */

import { getProducts } from "@/lib/catalog";
import type { Product } from "@/lib/types";
import { firstParam } from "@/lib/utils";

/** Longer queries are cut off; nobody types a paragraph into search. */
export const MAX_QUERY_LENGTH = 80;

/** Lowercase, strip accents, and keep letters and digits only. */
function normalize(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Very light stemming so "jackets" finds "jacket" and "dresses" finds "dress". */
function stem(word: string) {
  if (word.length > 4 && /(ss|sh|ch|x)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss"))
    return word.slice(0, -1);
  return word;
}

const words = (value: string) => normalize(value).split(" ").filter(Boolean);

/** Read `?q=` from the URL: trimmed, single value, length-capped. */
export function parseQuery(
  params: Record<string, string | string[] | undefined>,
) {
  return firstParam(params.q).trim().slice(0, MAX_QUERY_LENGTH);
}

type Field = { weight: number; words: string[] };

function fieldsFor(product: Product): Field[] {
  return [
    { weight: 12, words: words(`${product.name} ${product.code}`) },
    { weight: 8, words: words(product.category.name) },
    { weight: 5, words: product.colors.flatMap((color) => words(color.name)) },
    // Whole words only, so "men" never matches "women".
    {
      weight: 4,
      words: product.department === "unisex" ? [] : [product.department],
    },
    { weight: 2, words: words(product.material) },
    { weight: 1, words: words(product.description) },
  ];
}

/**
 * Score one query term against a product: a whole-word match counts fully,
 * a word that starts with the term (as you type) counts half.
 */
function scoreTerm(term: string, fields: Field[]) {
  let best = 0;
  for (const field of fields) {
    for (const word of field.words) {
      const score =
        stem(word) === term || word === term
          ? field.weight
          : word.startsWith(term)
            ? field.weight / 2
            : 0;
      best = Math.max(best, score);
    }
  }
  return best;
}

/**
 * Products matching every word of the query, best match first. Ties keep the
 * catalogue order (newest first).
 */
export async function searchProducts(query: string): Promise<Product[]> {
  const terms = [...new Set(words(query).map(stem))];
  if (terms.length === 0) return [];

  const scored: { product: Product; score: number }[] = [];
  for (const product of await getProducts()) {
    const fields = fieldsFor(product);
    let score = 0;
    for (const term of terms) {
      const termScore = scoreTerm(term, fields);
      if (termScore === 0) {
        score = 0;
        break;
      }
      score += termScore;
    }
    if (score > 0) scored.push({ product, score });
  }

  // Stable sort: equal scores stay newest first.
  return scored.sort((a, b) => b.score - a.score).map((item) => item.product);
}

/** Category names to suggest as searches, most stocked first. */
export async function getPopularSearches(limit = 8) {
  const counts = new Map<string, number>();
  for (const product of await getProducts()) {
    counts.set(
      product.category.name,
      (counts.get(product.category.name) ?? 0) + 1,
    );
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name]) => name);
}
