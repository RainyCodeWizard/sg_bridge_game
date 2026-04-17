import { describe, it, expect } from 'vitest';
import { secureRandomInt } from '../src/random';

describe('secureRandomInt', () => {
  it('handles range of 1', () => {
    expect(secureRandomInt(0, 0)).toBe(0);
  });
  it('handles max uint32 range', () => {
    // This used to cause an infinite loop
    expect(typeof secureRandomInt(0, 0xffffffff)).toBe('number');
  });
});
