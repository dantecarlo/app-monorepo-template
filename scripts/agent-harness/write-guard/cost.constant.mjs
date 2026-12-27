// What the cost suites of both agent hooks repeat: each shape is a command
// `head`, then `unit` many times, then `tail`. A reader that reads the rest
// of the command once per unit, or copies its whole list at each one, costs
// four times as much for twice the units, and a hook past its timeout lets
// the call through.

export const FORCED = '; git push --force'

export const BASH_SHAPES = [
  { head: '[[ x =~ ', name: 'empty quotes in a regex', tail: ' ]]', unit: '""' },
  { head: '[[ x =~ ', name: 'quotes in a regex', tail: ' ]]', unit: '"a"' },
  { head: '[[ a ', name: 'the operators of a condition', tail: ']]', unit: '&& a ' },
  { head: 'ls !(', name: 'quotes in an extended glob', tail: ')', unit: '""' },
  { head: 'ls !(a', name: 'the choices of an extended glob', tail: ')', unit: '|a' },
  { head: 'echo ', name: 'quotes in one word', tail: '', unit: '"a"' },
  { head: 'echo ', name: 'words', tail: '', unit: 'a ' },
  { head: 'echo ', name: 'escapes', tail: '', unit: '\\a' },
  { head: 'echo ', name: 'continuations', tail: '', unit: 'a\\\n' },
  { head: 'echo "', name: 'substitutions in a string', tail: '"', unit: '$(a)' },
  { head: 'echo ', name: 'substitutions', tail: '', unit: '$(a) ' },
  { head: 'echo "', name: 'backticks in a string', tail: '"', unit: '`a`' },
  { head: 'echo "', name: 'variables in a string', tail: '"', unit: '$a ' },
  { head: 'echo ', name: 'arithmetic', tail: '', unit: '$((1)) ' },
  { head: 'echo $((', name: 'parentheses in arithmetic', tail: '1))', unit: '(1)+' },
  { head: 'echo ', name: 'empty braces', tail: '', unit: '{}' },
  { head: 'echo ', name: 'braces around one word', tail: '', unit: '{a}' },
  { head: 'echo ', name: 'braces that never close', tail: '', unit: '{' },
  { head: 'echo {a', name: 'commas of a brace that never closes', tail: '', unit: ',' },
  { head: 'echo {a', name: 'the items of a brace list', tail: '}', unit: ',a' },
  { head: 'echo {a,b}', name: 'braces after a brace list', tail: '', unit: '{}' },
  { head: '', name: 'a list', tail: 'a', unit: 'a; ' },
  { head: '', name: 'a list of unlike programs', tail: 'a', unit: 'a b && ' },
  { head: '', name: 'a pipeline', tail: 'a', unit: 'a | ' },
  { head: '', name: 'lines', tail: 'a', unit: 'a b\n' },
  { head: '', name: 'subshells', tail: 'a', unit: '(a); ' },
  { head: '', name: 'subshells that open like arithmetic', tail: 'a', unit: '((a); b); ' },
  { head: '', name: 'functions', tail: 'a', unit: 'f() { a; }; ' },
  { head: '', name: 'keywords', tail: 'a', unit: '! ' },
  { head: '', name: 'loops', tail: 'a', unit: 'for i in a b; do c; done; ' },
  { head: 'case x in ', name: 'the arms of a case', tail: 'esac', unit: 'a) b;; ' },
  { head: 'a=(', name: 'the elements of an array', tail: ')', unit: '"x" ' },
  { head: 'echo ', name: 'redirects', tail: '', unit: '>/dev/null ' },
  { head: '', name: 'here-docs', tail: 'a', unit: 'cat <<E\na\nE\n' },
  { head: 'cat <<E\n', name: 'substitutions in a here-doc', tail: 'E\na', unit: '$(a)\n' },
  { head: "apply_patch <<'E'\n", name: 'the headers of a patch', tail: 'E', unit: '*** Add File: a\n' },
  { head: "apply_patch <<< 'a' ", name: 'here-strings', tail: '', unit: "<<< 'a' " },
  { head: 'find . ', name: 'the actions of find', tail: '', unit: '-exec a {} ; ' },
  { head: 'git config ', name: 'the words of git config', tail: '', unit: 'a ' },
  { head: 'unzip a.zip ', name: 'the members unzip extracts', tail: '', unit: 'a ' },
  { head: 'rm ', name: 'the stars of one glob', tail: '', unit: '*a' },
  { head: 'rm ', name: 'brackets that never close', tail: '', unit: '[' }
]

export const POWERSHELL_SHAPES = [
  { head: 'a "', name: 'empty subexpressions in a string', tail: '"', unit: '$()' },
  { head: 'a "', name: 'quotes in the subexpressions of a string', tail: '"', unit: '$("")' },
  { head: 'a ', name: 'strings that hold a subexpression', tail: '', unit: '"$(a)" ' },
  { head: 'a "', name: 'subexpressions that never close', tail: '"', unit: '$(' },
  { head: 'a ', name: 'single-quoted strings', tail: '', unit: "'a'" },
  { head: 'a "', name: 'doubled quotes', tail: '"', unit: '""' },
  { head: 'a ', name: 'words of PowerShell', tail: '', unit: 'b ' },
  { head: '', name: 'a list of PowerShell', tail: 'a', unit: 'a; ' },
  { head: '', name: 'script blocks', tail: 'a', unit: '{a}; ' },
  { head: '', name: 'nested script blocks', tail: 'a', unit: '{' },
  { head: '', name: 'here-strings', tail: 'a', unit: "@'\na\n'@\n" },
  { head: '', name: 'block comments', tail: 'a', unit: '<# a #>' },
  { head: 'Copy-Item ', name: 'the tokens of a copy', tail: '', unit: 'a ' }
]

// The units measured, then doubled. Reading twice as much costs twice as
// much at most, since the fixed part of a verdict does not grow; the mildest
// reader that was quadratic measured 2.15, and a plain one nears four.
export const COST_UNITS = 600

export const MAX_COST_RATIO = 2.05

// The scripts whose calls are counted, the hooks' and their tests', and the
// one that counts, which is not.
export const COUNTED_SOURCES = /\/agent-harness\/(?:no-force|write-guard)\//u

export const UNCOUNTED_SOURCE = /\/cost\.fixtures\.mjs$/u

// What closes a token of either shell: an expression that fails, and would
// match with one of these after the text, read the text to its end.
export const CLOSING_MARKS = [
  "'",
  '"',
  '`',
  ')',
  ']',
  '}',
  '\n',
  ' ',
  ';',
  '=',
  '>',
  '))',
  '*/',
  '#>',
  "\n'@",
  '\n"@'
]

// An object that takes a copy of another and one more key, computed.
export const GROWING_OBJECT = /\{\s*\.\.\.[^{}]*\[[^\]]+\]\s*:/gu
