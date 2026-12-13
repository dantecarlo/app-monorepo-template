export const NEUTRAL_AGENTS_DIRECTORY = '.agents/agents'

export const SHARED_CONTEXT = 'AGENTS.md'

export const JSON_INDENT = 2

export const MAPPED_MODEL =
  'A Claude Code model alias means nothing here and is not passed through: ' +
  'it renders only through MODEL_MAP, and an unmapped alias is left out so ' +
  'the agent runs on the model of the session that spawned it.'

// The target's own model id and effort for each Claude alias. An entry holds
// only an id that target accepted in a run; the runs are dated in
// docs/model-selection.md § Other runtimes. Copilot has none.
export const MODEL_MAP = {
  codex: {
    fable: { effort: 'high', id: 'gpt-6.1-sol' },
    haiku: { effort: 'low', id: 'gpt-5.6-luna' },
    opus: { effort: 'high', id: 'gpt-5.6-sol' },
    sonnet: { effort: 'medium', id: 'gpt-5.6-terra' }
  },
  copilot: {},
  opencode: {
    fable: { effort: 'high', id: 'openai/gpt-6.1-sol' },
    haiku: { effort: 'low', id: 'openai/gpt-5.6-luna' },
    opus: { effort: 'high', id: 'openai/gpt-5.6-sol' },
    sonnet: { effort: 'medium', id: 'openai/gpt-5.6-terra' }
  }
}

/**
 * What each target CARRIES, and what it cannot.
 *
 * `supported` is the field reaching the rendered output. `unexpressible` is a
 * field the neutral source may declare and this target has no slot for; each
 * carries the reason.
 */
export const EXPRESSIVENESS = {
  claude: {
    supported: ['description', 'model', 'name', 'tools'],
    unexpressible: {}
  },
  codex: {
    mapped: { model: MAPPED_MODEL },
    supported: ['description', 'name'],
    unexpressible: {
      tools:
        'Codex has no per-agent tool allowlist; its TOML carries name, ' +
        'description and developer_instructions only. An agent declared ' +
        'read-only is unrestricted here, held by its prompt alone.'
    }
  },
  copilot: {
    mapped: { model: MAPPED_MODEL },
    supported: ['description', 'name', 'tools'],
    unexpressible: {}
  },
  opencode: {
    mapped: { model: MAPPED_MODEL },
    supported: ['description', 'tools'],
    unexpressible: {
      name: 'the agent file name is the identity; a name key would be a second spelling'
    }
  }
}

// Codex resolves `config_file` against CODEX_HOME, which is this directory. A
// repo-relative value lands one level too deep, and the role is then dropped
// with a warning on a ZERO exit. The registered value and the projection
// destination both come from `codexAgentFile`, so the two cannot disagree:
// the destination carries the prefix, the registration does not.
export const CODEX_HOME = '.codex'

// The bytes of project AGENTS.md files Codex loads (`project_doc_max_bytes`).
// Past them it truncates; its default is 32 KiB.
export const CODEX_PROJECT_DOC_MAX_BYTES = 65_536
