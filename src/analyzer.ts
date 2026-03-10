import type { Commit } from './git-reader.ts';

export type CommitType =
  | 'initial'
  | 'minor-fix'
  | 'feature'
  | 'major-rewrite'
  | 'refactor'
  | 'security';

export interface AnalyzedCommit extends Commit {
  type: CommitType;
  isFirst: boolean;
}

const SECURITY_PATTERNS = /security|vulnerabilit|cve|timing.attack|injection|xss|csrf/i;
const FIX_PATTERNS = /^fix|bug|typo|patch|hotfix|correct/i;
const FEATURE_PATTERNS = /^feat|add|implement|introduce|support/i;
const REFACTOR_PATTERNS = /refactor|rename|restructure|reorganize|cleanup|clean.up|extract/i;

export function analyzeCommits(commits: Commit[]): AnalyzedCommit[] {
  return commits.map((commit, index) => {
    const isFirst = index === commits.length - 1;
    const type = classifyCommit(commit, isFirst);
    return { ...commit, type, isFirst };
  });
}

function classifyCommit(commit: Commit, isFirst: boolean): CommitType {
  if (isFirst) return 'initial';

  const msg = commit.message;

  if (SECURITY_PATTERNS.test(msg)) return 'security';
  if (commit.totalChanged > 200) return 'major-rewrite';
  if (REFACTOR_PATTERNS.test(msg)) return 'refactor';
  if (FEATURE_PATTERNS.test(msg)) return 'feature';
  if (FIX_PATTERNS.test(msg)) return 'minor-fix';

  return commit.totalChanged > 50 ? 'major-rewrite' : 'minor-fix';
}
