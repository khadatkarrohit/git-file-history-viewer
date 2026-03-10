import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AnalyzedCommit } from '../src/analyzer.ts';
import { buildNarrative } from '../src/narrator.ts';

function makeAnalyzed(overrides: Partial<AnalyzedCommit> = {}): AnalyzedCommit {
  return {
    hash: 'abc123',
    author: 'rohit',
    date: '2024-01-01',
    message: 'feat: add something',
    linesAdded: 10,
    linesRemoved: 5,
    totalChanged: 15,
    type: 'feature',
    isFirst: false,
    ...overrides,
  };
}

describe('buildNarrative', () => {
  it('returns a no-commits message when input is empty', () => {
    const result = buildNarrative('src/auth.ts', []);
    assert.ok(result.includes('No commits found'));
  });

  it('includes the file path in the output', () => {
    const commits = [makeAnalyzed({ isFirst: true, type: 'initial' })];
    const result = buildNarrative('src/auth.ts', commits);
    assert.ok(result.includes('src/auth.ts'));
  });

  it('includes author name', () => {
    const commits = [makeAnalyzed({ author: 'alice', isFirst: true, type: 'initial' })];
    const result = buildNarrative('src/auth.ts', commits);
    assert.ok(result.includes('alice'));
  });

  it('includes commit message', () => {
    const commits = [makeAnalyzed({ message: 'feat: add JWT support', isFirst: true, type: 'initial' })];
    const result = buildNarrative('src/auth.ts', commits);
    assert.ok(result.includes('feat: add JWT support'));
  });

  it('includes stats footer with commit count', () => {
    const commits = [
      makeAnalyzed({ date: '2024-06-01', isFirst: false, type: 'feature' }),
      makeAnalyzed({ date: '2024-01-01', isFirst: true, type: 'initial' }),
    ];
    const result = buildNarrative('src/auth.ts', commits);
    assert.ok(result.includes('2 commits'));
  });

  it('handles multiple contributors correctly', () => {
    const commits = [
      makeAnalyzed({ author: 'bob', date: '2024-06-01', isFirst: false, type: 'feature' }),
      makeAnalyzed({ author: 'alice', date: '2024-01-01', isFirst: true, type: 'initial' }),
    ];
    const result = buildNarrative('src/auth.ts', commits);
    assert.ok(result.includes('2 contributors'));
  });
});
