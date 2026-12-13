// The identity block of the template itself, as .agents/harness.config.json
// holds it before `pnpm run init` names a project.
export const TEMPLATE_IDENTITY = Object.freeze({
  packageScope: '@app',
  product: 'app-monorepo-template',
  repository: 'dantecarlo/app-monorepo-template'
})

// `owner/name` at the end of a GitHub remote URL, in each of its spellings:
// https://github.com/o/n(.git), git@github.com:o/n(.git),
// ssh://git@github.com/o/n(.git).
export const GITHUB_REPOSITORY =
  /github\.com[:/]([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/iu

export const ORIGIN_URL = ['config', '--get', 'remote.origin.url']
