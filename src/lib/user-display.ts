/** Shown when an account has no usable name. */
const FALLBACK_NAME = "Account";

/** The first word of a name, for short greetings in the header. */
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || FALLBACK_NAME;
}

/** One uppercase character for an avatar; empty when the name is blank. */
export function userInitial(name: string) {
  // Array.from splits by character, so an emoji stays in one piece.
  const [first = ""] = Array.from(name.trim());
  return first.toLocaleUpperCase();
}
