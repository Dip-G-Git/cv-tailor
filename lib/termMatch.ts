/**
 * One matcher for "is this JD term in this CV?". The checklist and the JD table both use it,
 * so they always agree.
 *
 * Terms are compared as words, after light normalisation:
 * - case, and punctuation or spacing inside a term ("Node.js" = "NodeJS" = "Node js", "CI/CD" = "CI-CD")
 * - "&" is read as "and"
 * - simple plurals ("REST APIs" = "REST API", "tests" = "test")
 *
 * Whole words only, so "java" does not match "javascript" and "c" does not match "c++".
 */

/** Drops a plural "s" from longer words, keeping "ss", "c++", "c#" and short words like "aws". */
function stemToken(token: string): string {
  if (token.length > 3 && token.endsWith("s") && !token.endsWith("ss") && !/[+#]$/.test(token)) {
    return token.slice(0, -1);
  }
  return token;
}

/** Lower-case words, split on anything that is not a letter, digit, "+" or "#". */
export function rawTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/&/g, " and ")
    .split(/[^a-z0-9+#]+/)
    .filter(Boolean);
}

export function termPresent(haystack: string, term: string): boolean {
  const rawWant = rawTokens(term);
  if (rawWant.length === 0) return false;
  const rawHave = rawTokens(haystack);

  // The words appear in a row, with plurals ignored: "REST API" in "...REST APIs...".
  const want = rawWant.map(stemToken);
  const have = rawHave.map(stemToken);
  for (let i = 0; i + want.length <= have.length; i++) {
    if (want.every((w, j) => have[i + j] === w)) return true;
  }

  // Same letters split differently: "NodeJS" vs "Node.js", "backend" vs "back end".
  // Compared on the raw spelling; only exact joins count, so "java" does not match "javascript".
  const joined = rawWant.join("");
  for (let i = 0; i < rawHave.length; i++) {
    let acc = "";
    for (let j = i; j < rawHave.length && acc.length < joined.length; j++) {
      acc += rawHave[j];
      if (acc === joined) return true;
    }
  }
  return false;
}
