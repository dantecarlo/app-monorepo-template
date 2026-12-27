// ---------------------------------------------------------------------------
// decide.fixtures — the synthetic policy, agent context and host the decide
// suites share, and the helpers that build a payload and read its verdict.
// ---------------------------------------------------------------------------

import { decide } from './decide.mjs'
import { AGENT_CONTEXT, POLICY, REPO, SCRATCH } from './decide.constant.mjs'
export { AGENT_CONTEXT, POLICY, REPO, SCRATCH } from './decide.constant.mjs'

export const testHost = {
  isCheckout: ({ dir }) =>
    ['c:/work/repo', 'c:/users/me/appdata/local/temp/clone'].includes(
      dir.toLowerCase()
    ),
  ownRoot: REPO,
  scratchRoots: [SCRATCH, '/tmp'],
  windows: true
}

export const payloadFor = ({
  agent,
  cwd = REPO,
  filePath,
  tool = 'Write'
}) => ({
  ...(agent === undefined ? {} : { agent_type: agent }),
  cwd,
  tool_input:
    tool === 'NotebookEdit'
      ? { new_source: 'x', notebook_path: filePath }
      : { content: 'x', file_path: filePath },
  tool_name: tool
})

export const verdict = ({
  agent,
  agentContext = AGENT_CONTEXT,
  cwd,
  filePath,
  host = testHost,
  policy = POLICY,
  tool
}) =>
  decide({
    agentContext,
    host,
    payload: payloadFor({ agent, cwd, filePath, tool }),
    policy
  })

export const decisionOf = ({ ...input }) => verdict(input)?.decision ?? '—'
