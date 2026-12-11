import { getInput, setFailed, debug, error } from '@actions/core';
import { getOctokit, context } from '@actions/github';

import { BAD_KEYWORDS } from './constants.js';

function filterCommit(commit) {
  commit = commit.toLowerCase();
  const result = [];

  for (const keyword of BAD_KEYWORDS) {
    if (commit.indexOf(keyword) != -1) {
      result.push(keyword);
    }
  }

  return result;
}

async function verifyCommits(repoToken) {
  const client = getOctokit(repoToken);
  const commits = await client.paginate(client.rest.pulls.listCommits, {
    owner: context.repo.owner,
    repo: context.repo.repo,
    pull_number: context.issue.number,
    per_page: 100
  });

  debug(`There are ${commits.length} commits in this pull request`);

  let badCommits = 0;

  for (const commit of commits) {
    const { message } = commit.commit;
    const badKeywords = filterCommit(message);

    if (badKeywords.length) {
      error(`commit message "${message}" contains ${badKeywords.join()}`);
      badCommits++;
    }
  }

  if (badCommits) {
    throw new Error(`${badCommits} bad commit(s) encountered. Please fix the above errors`);
  }
}

async function main() {
  try {
    const repoToken = getInput('repo-token', { required: true });

    debug('Received repo token');

    await verifyCommits(repoToken);
  } catch (e) {
    setFailed(`Action failed with error: ${e.message}`);
  }
}

main();
