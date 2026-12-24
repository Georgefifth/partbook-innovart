import { describe, expect, it } from 'vitest';
import { parseScript } from './script';
import { findBestAssignment, getConflicts, scoreAssignment } from './cast';

describe('table reading', () => {
  it('uses source numbering across blanks and stage directions', () => {
    const { lines } = parseScript('A: Wait.\n\n[Rain.]\nB: What?\nB: Really?');
    const pairs = getConflicts(lines, { A: 0, B: 0 });
    expect(
      pairs.map(({ left, right }) => [left.index + 1, right.index + 1]),
    ).toEqual([[1, 4]]);
  });
  it('counts whitespace-delimited dialogue and omits standalone directions', () => {
    const { roles, lines, wordCounts } = parseScript(
      'AL: I see.\n[She turns.]\nBEA: What?\nAl: The light.',
    );
    expect(
      scoreAssignment(roles, 2, wordCounts, { AL: 0, BEA: 1 }, lines)
        .readerTotals,
    ).toEqual([4, 1]);
  });
  it('keeps all pins even if an awkward exchange remains', () => {
    const { roles, lines, wordCounts } = parseScript(
      'A: Wait.\nB: What?\nC: Go.',
    );
    const pinned = { A: 0, B: 0, C: 1 };
    expect(
      findBestAssignment(roles, 2, wordCounts, new Set(roles), pinned, lines),
    ).toEqual(pinned);
    expect(getConflicts(lines, pinned)).toHaveLength(1);
  });
  it('keeps pins on the bounded search path with twelve roles', () => {
    const { roles, lines, wordCounts } = parseScript(
      Array.from('ABCDEFGHIJKL', (x) => x + ': Go!').join('\n'),
    );
    const result = findBestAssignment(
      roles,
      6,
      wordCounts,
      new Set(['D']),
      { D: 5 },
      lines,
    );
    expect(result.D).toBe(5);
    expect(Object.keys(result)).toHaveLength(12);
    expect(Object.values(result).every((n) => n >= 0 && n < 6)).toBe(true);
    expect(getConflicts(lines, result)).toHaveLength(0);
  });
});
