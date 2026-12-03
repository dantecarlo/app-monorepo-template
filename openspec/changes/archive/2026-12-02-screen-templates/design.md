# Design: screen-templates

The decision outlives this change, so ADR `docs/decisions/0004-screens-are-templates.md` records
it at apply time. This file holds the options weighed.

## Decision

Templates are a layer of their own, `src/components/templates/`, between the screens and `ui/`:
a screen imports only templates, and a template imports only `ui/`. The base `ScreenTemplate` is
core, and the preset templates are an optional capability, on by default.

## Options considered

| Option | For | Against |
| --- | --- | --- |
| Templates in `ui/` | `verify:structure` already scans `ui/` | A template there may style, so a kit swap rewrites every template. `ui/` already holds 34 blocks, and the screen skeletons would sit beside the primitives an agent searches first. |
| Templates in `src/components/templates/` (chosen) | The positions-only lint (`eslint-local-rules/style-positioning.detect.mjs`) and the kit boundary (`eslint-local-rules/ui-kit.detect.mjs`) already hold every file outside `ui/`, so a template cannot carry a look or a kit. A kit swap rewrites only `ui/`. | `verify:structure` skips lowercase folders, so it and the folder-casing rule must learn the new folder, and the `ui/` LAW must name it. The look a template needs must exist as `ui/` blocks first. |
| Flat `src/components/<Name>Template/` | No gate changes | Templates mix with the containers (`AuthProvider`), and the layer has no folder a rule can name. |
| One component with flat props per template | One import, one call | A slot needs a prop per variant, so the booleans multiply. Qik's flat presets read their own state. |
| Compound parts, named exports (chosen) | A screen composes only the parts it needs. Each part has a small typed contract. Named exports render from a server route. | A screen writes a few more lines of JSX. |
| Data state on the page `Root` | One prop per screen | The demo dashboard holds loading and error per card, and a page-level `empty` would hide the search box that produced it. |
| Data state per `Section` (chosen) | It matches how screens load, and it is how Qik passes loading. | Each section takes its own `state`. |
| Presets off by default, added on yes | The smallest default | The add verbs of `/init` read a folder that does not exist yet (`docs/manifest.md`), and an unshipped preset is not tested by the template's CI. |
| Presets on by default, pruned on no (chosen) | It is the manifest's model, a superset pruned, and the owner's call. | The prune must never leave a kept file importing a preset. A prune suite holds that invariant. |
| The whole layer optional | A project that says no has no templates | The demo screens would import a pruned template, and the prune only deletes, it never rewrites a file. The base stays core, which matches "always a stable base". |

## Why this one

Two existing rules already hold the layer: positions-only and the kit boundary. The cost is in
four places:

- the gate and casing rule that learn the folder;
- the `ui/` LAW wording, which the owner asked for;
- the safe-area seam in the dependency registry;
- the two new import rules.

Each is named in the proposal, and none is a rule bent to fit the work.
