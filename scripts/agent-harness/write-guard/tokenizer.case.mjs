// ---------------------------------------------------------------------------
// tokenizer.case — the tokenizer's reader of `case WORD in [(]PATTERN) LIST
// ;; ... esac`, read as a group: the subject's substitutions, every
// pattern's and every arm's commands are judged, since a substitution in a
// pattern runs when its arm is tested.
//
// It reads through the `cursor` tokenizer.mjs hands it: the position `at`,
// the source, and the parser's own readers.
//
// Ported from the case reader of Certifipago's
// .claude/scripts/enforce-agent-writes.mjs.
// ---------------------------------------------------------------------------

import { repeat, unreadable } from './scan.mjs'
import { CASE_ARM_END, CASE_IN, CASE_WORD } from './tokenizer.constant.mjs'
export { CASE_START } from './tokenizer.constant.mjs'

const esac = /esac(?=[\s;&|)]|$)/y

export const createCaseReader = ({ cursor: c }) => {
  const atEsac = () => {
    esac.lastIndex = c.at
    return esac.test(c.source)
  }

  // An arm ends at `;;`, `;&` or `;;&`, which is consumed, or at `esac`,
  // which is left for parseCase.
  const atArmEnd = () =>
    atEsac() || c.sticky({ pattern: CASE_ARM_END }) !== null

  // Blanks, newlines and comments between the arms of a `case`.
  const skipSpace = () => {
    repeat({
      bound: c.source.length,
      step: () => {
        c.skipBlanks()
        if (c.source[c.at] === '\n') {
          c.at += 1
          c.readHeredocs()
          return true
        }
        if (!c.atComment()) return false
        c.skipComment()
        return true
      }
    })
  }

  // `PATTERN | PATTERN )`, the optional `(` already consumed. The words are
  // kept: a substitution in a pattern runs when the arm is tested.
  const parsePatterns = () => {
    const patterns = []
    const pattern = { closed: false }
    repeat({
      bound: c.source.length,
      step: () => {
        c.skipBlanks()
        const before = c.at
        if (c.source[c.at] === ')') {
          c.at += 1
          pattern.closed = true
          return false
        }
        if (c.source[c.at] === '|') c.at += 1
        else patterns.push(c.parseWord())
        return c.at !== before
      }
    })
    if (!pattern.closed) unreadable({ problem: 'a case pattern with no )' })
    return patterns
  }

  const parseCase = () => {
    c.skipBlanks()
    const subject = c.parseWord()
    skipSpace()
    if (!c.sticky({ pattern: CASE_IN })) {
      unreadable({ problem: 'a case with no in' })
    }
    const script = [
      { op: ';', redirects: [], type: 'cmd', words: [CASE_WORD, subject] }
    ]
    const arms = { ended: false }
    repeat({
      bound: c.source.length,
      step: () => {
        skipSpace()
        if (c.at >= c.source.length) return false
        if (c.sticky({ pattern: esac })) {
          arms.ended = true
          return false
        }
        if (c.source[c.at] === '(') c.at += 1
        // Judged like the subject: substitutions only, under `case`.
        script.push({
          op: ';',
          redirects: [],
          type: 'cmd',
          words: [CASE_WORD, ...parsePatterns()]
        })
        script.push(...c.parseList({ closer: 'case' }))
        return true
      }
    })
    if (!arms.ended) unreadable({ problem: 'an unterminated case' })
    return { op: '', redirects: [], script, type: 'group' }
  }

  return { atArmEnd, parseCase }
}
