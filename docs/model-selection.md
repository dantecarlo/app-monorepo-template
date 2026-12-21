# Model selection — which model, effort and lifetime each piece of work gets

> **Governs:** `.agents/agents`, `scripts/agent-harness/adapters.mjs`, `scripts/agent-harness/adapters.constant.mjs`, `.claude/skills/ticket-flow/SKILL.md`
> **Verified against the code:** 2026-12-19 at `74bde380`

Most of an agent's cost is reading, not writing. In the first derived project, the week of
2026-11-25 reached 99% of the weekly plan: 61% of the cost was re-reading long contexts (480k
tokens per call on average), 58% of the turns were woken by another session's message, and
writing (output plus thinking) was under 10%. The owner adopted these rules there on
2026-12-01, and asked on 2026-12-02 for the template to carry them (translated from Spanish: "I
want you to implement Certifipago's token optimization first, before anything else").

## Agents — the tier each task family takes

<!-- region e2e-playwright -->

| Task family | Agent | Model tier | Why |
| --- | --- | --- | --- |
| Read-only exploration, mapping, evidence gathering | `Explore`, general-purpose | **haiku**; **sonnet** when the read must judge | a structural read, no architectural judgment |
| The reuse-or-create sweep before a new block (`docs/code-standards.md` §0) | `codegraph-explorer` | **haiku** | a structural read; measured below |
| Mechanical text work: mirrors, registry, copy and close | any | **haiku** | copy and transform, no judgment |
| A whole SDD change, or one sync | `sdd-steward` | **sonnet** | rules to follow, not a design to invent |
| One end-to-end spec, written or repaired | `e2e-author` | **sonnet** | a spec shaped by `docs/e2e.md` |
| One skill, created or improved | `skill-author` | **sonnet** | follows `new-skill` or `improve-skill` |
| Adversarial validation and audits, one group per run | `validator` | **fable** | adversarial judgment across the binding docs; measured below |
| Architecture, proposals, design decisions | the session | the session's model | judgment-heavy, a one-shot cost |

<!-- endregion e2e-playwright -->

`pnpm verify:agent-context` fails an agent of `.agents/agents/` that this table does not name,
or whose definition declares another model than its row's first bold tier.

Every delegation names its model; a general-purpose agent never inherits the session's model
silently. Measured in the derived project on 2026-12-02, one blind run per model on questions
with a known answer: the `validator` found 4 of 4 known defects on fable, 3 on sonnet and 2 on
opus, so it stays on fable; `codegraph-explorer` answered 5 of 5 on haiku, the same as on
sonnet, so it runs on haiku. A tier changes only on a measurement like those.

1. **Default down, escalate on evidence.** Start at the table's tier, and go up one tier only
   when the agent fails with correct inputs. Record that failure as a gap in the skill it ran.
2. **The model must not change the output.** A skill that a cheaper model runs wrongly is
   missing a step; fix the skill, then keep the cheaper model.

## Sessions — model, effort and lifetime per role

The roles are those of the ticket flow (`.claude/skills/ticket-flow/SKILL.md` § Roles).

| Role | Model | Effort | Lifetime |
| --- | --- | --- | --- |
| Architect | Opus | high | one long-lived lead session |
| PO | Opus | medium | one long-lived lead session |
| Marketing | Opus | medium | one long-lived lead session, when the project has one |
| Dev | **Sonnet** | medium; high for a bug fix | one new session per ticket, archived by the architect when the ticket closes |
| QA | **Sonnet** | high | one new session per ticket or release, archived by the architect when it closes |
| CI/CD | **Sonnet** | medium | one new session per release, archived by the architect when it closes |
| A worker of the PO or the Marketing lead | **Sonnet** | medium | one new session per research, client request or piece, archived by its lead when it closes |

The PO, the architect and the Marketing lead are the leads of `ticket-flow` § Roles: each starts
and archives only its own workers. The Marketing lead and the two leads' workers take the PO's
and the dev row's defaults; no project has measured them yet.

**Compaction is automatic.** No session is told when to compact, and none asks: it compacts by
its own window, 400k tokens by default and 1M for a lead. The owner, on 2026-12-21 (translated
from Spanish): "in general they should be limited to 400k by default, but the large ones to 1M".
In Claude Code the window is a setting of the machine, in the user's `~/.claude/settings.json`,
not of the repository: `autoCompactWindow: 400000` is the default, and `/autocompact 1M` in a
lead's session raises it for that session's model, kept under `modelSettings`. The value belongs
to the model, so a worker on Sonnet keeps the default.

1. **A session never changes model.** Work that needs another model goes to a new session or a
   subagent on that model: a model switch throws away the session's prompt cache.
2. **Step up on a checkable signal**, never on feel: the change touches security, auth or
   row-level security, money or persisted data, or a migration; the cause is still unclear after
   one failed attempt; the same gate fails twice. Stepping up is a new session or subagent on
   Opus at high effort (Fable for a security review), never a model switch inside the session.
3. **Brief by reference.** A new session receives the ticket id, its role's skill and the branch,
   never a copy of another conversation: the ticket holds the requirement.
4. **Every message costs a full re-read.** A message to an idle session sends its whole context
   again, so sessions exchange only the one-line state changes of `ticket-flow` § Messages:
   no acknowledgement, thanks or "going idle" message, and no "are you done?": the completion
   note says it (`ticket-flow` rule 8).
5. **Measure the change.** Weekly: the plan's usage, the usage per closed ticket, and the QA
   rounds per ticket. When rework rises on a Sonnet role, that role steps back to Opus. QA steps
   up on the same signals as dev, and also when a ticket comes back from QA once with its cause
   still unclear. The code itself is measured by the [code quality loop](code-quality-loop.md).

A project records its own model per role in its process layer (docs/process/ticket-flow.md
§ Roles); this table is the default `process-intake` starts from.

## Session, subagent or neither

A subagent starts by loading 50k to 100k tokens of instructions, keeps its prompt cache 5
minutes and returns its whole report to the caller. A linked session keeps its cache an hour,
the owner can watch and steer it, and its note to the caller carries 400 characters.

| The work | Where it runs |
| --- | --- |
| A whole ticket or release | a new session (§ Sessions) |
| A bounded piece that would read more than about 30k to 50k tokens (logs, test output, many files) and comes back as a short answer | a subagent on the cheapest tier of § Agents |
| Anything smaller | the session itself |

A subagent's brief names the question, the shape of the answer (paths and lines, findings, a
verdict) and what it must not read; its answer is a summary, never the files it read.

## Subagents per role

Each role delegates only these, each on the tier of its agent definition; anything else it does
in its own session.

| Role | Subagent | When |
| --- | --- | --- |
| Architect | `sdd-steward` (sonnet) | a ticket that changes a living spec: `propose`, then `apply` or `sync` |
| Architect, Dev | `codegraph-explorer` (haiku) | before creating any service, adapter, hook, component, store or screen (`docs/code-standards.md` §0) |
| Architect, Dev | `Explore` (haiku) | any other read above the § Session, subagent or neither bound |
| Dev | `validator` (fable) | the change's Risk line names a high-risk item, once, after its own checks |
| QA | `e2e-author` (sonnet) | a ticket that adds or changes a screen no spec covers, or a spec to repair |
| Architect | `skill-author` (sonnet) | a ticket that creates or improves a skill |
| Any | `validator` (fable) | the weekly score of the [code quality loop](code-quality-loop.md) |

## Other runtimes

Codex CLI and OpenCode take the same tiers. `MODEL_MAP` in `scripts/agent-harness/adapters.constant.mjs`
is the one source: `pnpm agent-harness:generate` renders it into `.codex/agents/*.toml` (`model`,
`model_reasoning_effort`), and into `.opencode/agents/*.md` and `opencode.json` (`model`,
`variant`) ([harness.md](harness.md) § 3e). Copilot has no entry, so its agents run on the model
of the session that starts them.

| Claude alias | Codex id | OpenCode id | Effort (OpenCode `variant`) |
| --- | --- | --- | --- |
| `haiku` | `gpt-5.6-luna` | `openai/gpt-5.6-luna` | low |
| `sonnet` | `gpt-5.6-terra` | `openai/gpt-5.6-terra` | medium |
| `opus` | `gpt-5.6-sol` | `openai/gpt-5.6-sol` | high |
| `fable` | `gpt-6.1-sol` | `openai/gpt-6.1-sol` | high |

**Verified by a run in the first derived project on 2026-12-02**, with codex-cli 0.160.0 and
OpenCode 1.18.16, on the owner's ChatGPT account:

- Each Codex id answered `codex exec -m <id> -c model_reasoning_effort=<effort>` at the effort of
  its row, and each OpenCode id answered `opencode run -m <id> --variant <effort>`.
- Codex applies an agent TOML's own model and effort: a `gpt-5.6-terra` session at high effort
  spawned an agent whose TOML named `gpt-5.6-luna` at low, and the agent ran on `gpt-5.6-luna`
  at low.
- OpenCode reads an agent file's `model` and `variant`: `opencode debug agent` reported both.
- That account's Codex refused `gpt-6.2-sol`, so no row names it.

An id enters the map only after such a run, and its date is recorded here.

### One session per ticket

§ Sessions holds in every runtime. A session takes its role's model, translated through the table
above, and its role's effort from § Sessions, in the ticket's worktree, briefed by reference. For
a Dev session:

| Runtime | Start |
| --- | --- |
| Claude Code | `claude --model sonnet --effort medium "<ticket id> ready for dev"` |
| Codex CLI | `codex exec -m gpt-5.6-terra -c model_reasoning_effort=medium -s workspace-write -C <worktree> "<ticket id> ready for dev"` |
| OpenCode | `opencode run -m openai/gpt-5.6-terra --variant medium --dir <worktree> "<ticket id> ready for dev"` |

## Not covered

- The ids of § Other runtimes were not run again from the template: the run is the derived
  project's, on the owner's account. A project on another account checks them before relying on
  them.
- No ticket has been built end to end in Codex or OpenCode, so what their sandbox and permission
  settings allow a session to do (network, push, the hooks) is unverified.
- The measurements are the derived project's, not the template's: the template runs no ticket
  flow of its own to measure.
