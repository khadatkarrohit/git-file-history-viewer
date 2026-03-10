import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { analyzeCommits } from '../src/analyzer.ts';
import type { Commit } from '../src/git-reader.ts';

function makeCommit(overrides: Partial<Commit> = {}): Commit {
  return {
    hash: 'abc123',
    author: 'rohit',
    date: '2024-01-01',
    message: 'feat: add something',
    linesAdded: 10,
    linesRemoved: 5,
    totalChanged: 15,
    ...overrides,
  };
}

describe('analyzeCommits', () => {
  it('marks the last commit (oldest) as initial', () => {
    const commits = [
      makeCommit({ message: 'feat: add login', totalChanged: 50 }),
      makeCommit({ message: 'init: initial commit', totalChanged: 20 }),
    ];
    const analyzed = analyzeCommits(commits);
    assert.equal(analyzed[0].isFirst, false);
    assert.equal(analyzed[1].isFirst, true);
    assert.equal(analyzed[1].type, 'initial');
  });

  it('classifies security commits correctly', () => {
    const commits = [
      makeCommit({ message: 'fix: prevent timing attack in token comparison' }),
      makeCommit({ message: 'init: initial commit' }),
    ];
    const analyzed = analyzeCommits(commits);
    assert.equal(analyzed[0].type, 'security');
  });

  it('classifies major rewrites by line count', () => {
    const commits = [
      makeCommit({ message: 'update: various changes', totalChanged: 300 }),
      makeCommit({ message: 'init: initial commit' }),
    ];
    const analyzed = analyzeCommits(commits);
    assert.equal(analyzed[0].type, 'major-rewrite');
  });

  it('classifies refactor commits', () => {
    const commits = [
      makeCommit({ message: 'refactor: restructure auth module', totalChanged: 40 }),
      makeCommit({ message: 'init: initial commit' }),
    ];
    const analyzed = analyzeCommits(commits);
    assert.equal(analyzed[0].type, 'refactor');
  });

  it('classifies feature commits', () => {
    const commits = [
      makeCommit({ message: 'feat: add OAuth support', totalChanged: 80 }),
      makeCommit({ message: 'init: initial commit' }),
    ];
    const analyzed = analyzeCommits(commits);
    assert.equal(analyzed[0].type, 'feature');
  });

  it('classifies fix commits', () => {
    const commits = [
      makeCommit({ message: 'fix: correct null check', totalChanged: 3 }),
      makeCommit({ message: 'init: initial commit' }),
    ];
    const analyzed = analyzeCommits(commits);
    assert.equal(analyzed[0].type, 'minor-fix');
  });

  it('returns empty array for empty input', () => {
    assert.deepEqual(analyzeCommits([]), []);
  });
});
