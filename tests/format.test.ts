import { describe, expect, it } from 'vitest';
import { formatCompact, formatDuration } from '../src/systems/format';

describe('formatCompact', () => {
  it('keeps small integers as-is', () => {
    expect(formatCompact(0)).toBe('0');
    expect(formatCompact(7)).toBe('7');
    expect(formatCompact(999)).toBe('999');
  });

  it('uses compact suffixes for thousands and millions', () => {
    expect(formatCompact(1_000)).toBe('1K');
    expect(formatCompact(1_500)).toBe('1.5K');
    expect(formatCompact(1_000_000)).toBe('1M');
    expect(formatCompact(2_450_000)).toBe('2.4M');
  });

  it('never displays more than the actual amount', () => {
    expect(formatCompact(999_999)).toBe('999.9K');
    expect(formatCompact(1_999)).toBe('1.9K');
  });

  it('floors fractions and clamps negative or invalid values', () => {
    expect(formatCompact(12.99)).toBe('12');
    expect(formatCompact(-50)).toBe('0');
    expect(formatCompact(Number.NaN)).toBe('0');
    expect(formatCompact(Number.POSITIVE_INFINITY)).toBe('0');
  });

  it('handles values beyond the suffix table', () => {
    expect(formatCompact(1e21)).toBe('1000Qi');
  });
});

describe('formatDuration', () => {
  it('formats seconds and minutes', () => {
    expect(formatDuration(0)).toBe('0с');
    expect(formatDuration(-10)).toBe('0с');
    expect(formatDuration(45)).toBe('45с');
    expect(formatDuration(60)).toBe('1м');
    expect(formatDuration(125)).toBe('2м 5с');
  });

  it('formats hours of offline progress', () => {
    expect(formatDuration(3600)).toBe('1ч');
    expect(formatDuration(8 * 3600)).toBe('8ч');
    expect(formatDuration(8 * 3600 + 90)).toBe('8ч 1м');
  });
});
