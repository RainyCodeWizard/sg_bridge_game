/**
 * Returns a cryptographically secure random float between 0 (inclusive) and 1 (exclusive).
 * Equivalent to Math.random() but using the Web Crypto API.
 */
export function secureRandom(): number {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  // Divide by 2^32 to get a value in [0, 1)
  return array[0] / 4294967296;
}

/**
 * Returns a cryptographically secure random integer between 0 (inclusive) and max (exclusive).
 * @param max The upper bound (exclusive).
 */
export function secureRandomInt(max: number): number {
  if (max <= 1) return 0;

  const array = new Uint32Array(1);
  const range = 4294967296;
  const limit = range - (range % max);

  while (true) {
    crypto.getRandomValues(array);
    if (array[0] < limit) {
      return array[0] % max;
    }
  }
}

/**
 * Shuffles an array in-place using the Fisher-Yates algorithm and a secure PRNG.
 * @param array The array to shuffle.
 */
export function shuffle<T>(array: T[]): void {
  for (let i = array.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
}
