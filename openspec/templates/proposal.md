# Proposal: <what the change does, in a few words>

> **Status:** open

## Why

<The problem, in two to four sentences, with the evidence that it exists.>

The owner's words, verbatim:

- <YYYY-MM-DD>: "<the request exactly as it was written, in English>"

## What changes

- <One line per outcome, naming the unit it lands in.>

## Out of scope

- <What a reader might expect this change to do and it does not, with the reason.>

## Rule files

- `<exact path or narrow glob of a rule file the change writes>`

<!--
Keep this section only when the change writes a rule file, a path a glob of
.agents/contracts/write-guard.json matches. List each as an exact path or a glob whose first
segment has no wildcard (eslint-local-rules/**, not **/*.mjs). On the owner's yes, the sdd skill
copies the list into approval.json and the write guard stops asking about these files while the
change is open. A file of the guard itself never takes an approval: list it anyway, and it asks.
-->

## Affected specs

- `<openspec/specs path>`: <added, modified or removed requirement IDs>

<!--
Status is one of: open; archived — <date>; discarded — <date>, <reason>.
A discarded change moves to openspec/changes/archive/ with no delta merged.
A quote is in English. A request written in another language is translated faithfully and
completely, and the date is marked with the language it came from:
- 2026-01-01 (translated from Spanish): "<the whole request, in English>"
-->
