# Proposal: the catalog pins the shared MCP servers, and `pnpm mcp:shared` prints each client's user-level entries

> **Status:** archived — 2026-12-03

## Why

`docs/mcp.md` § "Optional: one shared copy of the documentation servers" lets a person run one
copy of a documentation server for the whole machine behind a proxy, but nothing in the template
names which servers, at which version, or what each client needs to reach them: the pins live
only on one machine, with no updater and no gate. Certifipago pins them in a per-machine folder
(`@upstash/context7-mcp` 4.7.3 and `@lottiefiles/creator-mcp` 0.2.3, its #1010, `3a8381529`) and
writes the proxy's address into committed client files (its #959, `9fdf247a1`), which the
template's rule against committing a machine's port refuses (`docs/mcp.md`, "Why the shared URL
lives at user level"). The change mcp-sweep-and-measure left both out for the owner, with one
proposal: a `shared` list of npm pins only, the address in a user-level variable, and a command
that prints each client's entries without writing them.

The owner's words:

- 2026-12-03 (translated from Spanish), relayed by the main template session, answering "Do you
  approve the `shared` list of pinned versions, the address in a user-level variable, and the
  command that only prints each client's configuration?": "Yes, I approve it"

The catalog and `scripts/verify-mcp-docs.mjs` are rule files. This approval is the owner's request
to change them for exactly this scope, so the LAW "A rule is not edited to fit the work" lets it
through.

## What changes

- **A `shared` list in the catalog** (harness/mcp). `.agents/contracts/mcp-servers.json` gains
  `shared`, each entry an npm pin and nothing else: `name`, `package`, `version` and `entry`. No
  URL, host or port can be committed there: an entry with any other field is refused. It pins
  `context7` (`@upstash/context7-mcp` 4.7.3, `dist/index.js`) and `lottiefiles-creator`
  (`@lottiefiles/creator-mcp` 0.2.3, `dist/index.mjs`), the versions and bin files of Certifipago's
  #1010, the names it uses. A name or a package is used once across `servers` and `shared`, so
  `react-native-docs`, a project server, is never pinned twice; and a `.mcp.json` server named like
  a shared pin is refused, since a project-scope entry overrides the user-level one of that name.
- **The block and its gate cover the shared pins** (harness/mcp). `pnpm mcp:docs` lists each
  shared pin as a row with the capability `shared`, its `"<package>": "<version>"` line, the
  command a proxy runs it with (`node node_modules/<package>/<entry>`) and its latest release,
  asks the registry for it and reports its bumps as it does a catalog server's; `pnpm
  verify:mcp-docs` refuses a malformed shared pin and holds its row to the catalog like any other.
  `scripts/mcp/shared.mjs` reads the list; the updater's `readSources`, which both commands share,
  calls it.
- **`pnpm mcp:shared`** (harness/mcp). `scripts/mcp/shared.mjs`, run as a command, reads the
  address from the user-level variable `ATL_MCP_SHARED_ORIGIN` (an `http` or `https` origin, such
  as `http://127.0.0.1:3710`), never from a committed file, and prints for each shared pin its URL,
  `<origin>/servers/<name>/mcp`, as Claude Code's `mcpServers` entries of `type: "http"`, Codex's
  `[mcp_servers.<name>]` tables and OpenCode's `mcp` entries of `type: "remote"`. It writes
  nothing; a variable that is unset or not an origin, or a catalog it cannot read, exits 1 with one
  stderr line. Its tests run inside the existing `mcp:launch:test` step.
- **The docs.** `docs/mcp.md` § "Optional: one shared copy of the documentation servers" names the
  list, the variable and the command, and its generated block is rewritten by `pnpm mcp:docs`;
  `docs/harness.md` § 3c's `verify:mcp-docs` row and `docs/maps/global-map.md` name the shared
  pins and the command.

## Out of scope

- **Starting, installing or supervising the proxy.** The template still starts no proxy and
  installs no shared pin; the person runs one, with the pins from the block (`docs/mcp.md`).
  Certifipago's Windows startup scripts stay out.
- **Writing a client's files.** `pnpm mcp:shared` prints; the person pastes, or runs the client's
  own command. No gate reads a machine's user-level files.
- **Wiring Codex and OpenCode to the project servers.** `docs/mcp.md` "Not wired yet: Codex and
  OpenCode" stands: only the shared entries are printed for them.
- **Counting shared servers in `pnpm mcp:measure`.** It groups the catalog servers only; a
  proxy's child of a shared pin is not counted.
- **Whether the address answers.** No gate reaches the proxy or reads the variable on a machine.

## Affected specs

- `openspec/specs/harness/mcp/spec.md`: added MCP-17, MCP-18 and MCP-19.
