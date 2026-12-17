import { describe, it, expect, mock, spyOn, afterEach } from 'bun:test';
import * as githubActionsUtils from '@averlon/github-actions-utils';
import { ensurePrAssignees, parsePrAssignees } from '../../src/pr-assignees';

describe('parsePrAssignees', () => {
  it('assigns no one when PR_ASSIGNEES is unset or blank', () => {
    expect(parsePrAssignees({})).toEqual([]);
    expect(parsePrAssignees({ PR_ASSIGNEES: ' , ' })).toEqual([]);
  });

  it('splits, trims, drops a leading @ and keeps each user once', () => {
    expect(parsePrAssignees({ PR_ASSIGNEES: ' alice, @bob ,,Alice, @ carol' })).toEqual([
      'alice',
      'bob',
      'carol',
    ]);
  });
});

describe('ensurePrAssignees', () => {
  const warn = spyOn(githubActionsUtils, 'logWarn');

  afterEach(() => {
    warn.mockClear();
  });

  const octokitWith = (addAssignees: unknown) => ({ rest: { issues: { addAssignees } } }) as never;

  it('calls GitHub nothing when there is no assignee', async () => {
    const addAssignees = mock(() => Promise.resolve({ data: {} }));
    expect(await ensurePrAssignees(octokitWith(addAssignees), 'o', 'r', 1, [])).toBe(true);
    expect(addAssignees).not.toHaveBeenCalled();
  });

  it('assigns the users to the PR', async () => {
    const addAssignees = mock(() =>
      Promise.resolve({ data: { assignees: [{ login: 'Alice' }, { login: 'bob' }] } })
    );
    expect(await ensurePrAssignees(octokitWith(addAssignees), 'o', 'r', 5, ['alice', 'bob'])).toBe(
      true
    );
    expect(addAssignees).toHaveBeenCalledWith({
      owner: 'o',
      repo: 'r',
      issue_number: 5,
      assignees: ['alice', 'bob'],
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns about each user GitHub skipped', async () => {
    const addAssignees = mock(() => Promise.resolve({ data: { assignees: [{ login: 'alice' }] } }));
    expect(
      await ensurePrAssignees(octokitWith(addAssignees), 'o', 'r', 5, ['alice', 'outsider'])
    ).toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('did not assign outsider to PR #5'));
  });

  it('warns and does not throw when GitHub refuses', async () => {
    const addAssignees = mock(() => Promise.reject(new Error('Resource not accessible')));
    expect(await ensurePrAssignees(octokitWith(addAssignees), 'o', 'r', 5, ['alice'])).toBe(false);
    expect(warn).toHaveBeenCalledWith('Failed to assign PR #5 to alice: Resource not accessible');
  });
});
