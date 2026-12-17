import type * as github from '@actions/github';
import { logInfo, logWarn } from '@averlon/github-actions-utils';

/**
 * Read the PR_ASSIGNEES input, passed to the step as an environment variable:
 * GitHub usernames, comma-separated. A leading "@" is dropped and duplicates
 * (case ignored) are kept once. Empty means no assignee.
 */
export function parsePrAssignees(env: NodeJS.ProcessEnv = process.env): string[] {
  const seen = new Set<string>();
  const assignees: string[] = [];
  for (const item of (env['PR_ASSIGNEES'] ?? '').split(',')) {
    const login = item.trim().replace(/^@/, '').trim();
    if (login && !seen.has(login.toLowerCase())) {
      seen.add(login.toLowerCase());
      assignees.push(login);
    }
  }
  return assignees;
}

/**
 * Assign the users to a PR. GitHub skips, without an error, a user who cannot
 * be assigned (no access to the repository, or past the 10 assignees of a PR),
 * so compare its answer with the request and warn about each user it skipped.
 * A failure is logged and does not stop the run.
 */
export async function ensurePrAssignees(
  octokit: ReturnType<typeof github.getOctokit>,
  owner: string,
  repo: string,
  prNumber: number,
  assignees: string[]
): Promise<boolean> {
  if (assignees.length === 0) {
    return true;
  }
  try {
    const { data } = await octokit.rest.issues.addAssignees({
      owner,
      repo,
      issue_number: prNumber,
      assignees,
    });
    const assigned = new Set((data.assignees ?? []).map(user => user.login.toLowerCase()));
    const skipped = assignees.filter(login => !assigned.has(login.toLowerCase()));
    if (skipped.length > 0) {
      logWarn(
        `GitHub did not assign ${skipped.join(', ')} to PR #${prNumber}: an assignee must have access to ${owner}/${repo}, and a PR has at most 10 assignees`
      );
    }
    if (skipped.length < assignees.length) {
      logInfo(
        `Assigned PR #${prNumber} to ${assignees.filter(a => !skipped.includes(a)).join(', ')}`
      );
    }
    return skipped.length === 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logWarn(`Failed to assign PR #${prNumber} to ${assignees.join(', ')}: ${message}`);
    return false;
  }
}
