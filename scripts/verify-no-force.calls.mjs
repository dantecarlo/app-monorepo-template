// ---------------------------------------------------------------------------
// verify-no-force.calls — what a call of JavaScript or TypeScript forces or
// skips, for verify-no-force.detect: the command line of a process call, a
// `force: true` in its options, a hook its environment switches off, and a
// skipped test.
//
// A value is read wherever it is kept. A name is followed to the constant it
// stands for, in the file or in another of the repository, a spread to what it
// adds, and a condition to both its sides, so moving a value into a constant
// hides nothing. The finding stays at the call. What only the run knows, such
// as a parameter or what a function returns, is read as a plain word.
//
// `at` is where an expression is written: `{ appDir, file, readText }`.
// ---------------------------------------------------------------------------

import ts from 'typescript'

import { valueOf, withoutWrapper } from './app-source.mjs'
import {
  DYNAMIC_WORD,
  ENV_KEY,
  FORCE_KEY,
  HUSKY_OFF,
  PLAIN_WORD,
  PROCESS_CALLS,
  SKIP_MEMBERS,
  SKIP_OPTIONS,
  SKIPPED_TEST_NAMES,
  TEST_FUNCTIONS
} from './verify-no-force.constant.mjs'

const isName = ({ node }) =>
  ts.isIdentifier(node) || ts.isPropertyAccessExpression(node)

const isLogical = ({ node }) =>
  ts.isBinaryExpression(node) &&
  [
    ts.SyntaxKind.AmpersandAmpersandToken,
    ts.SyntaxKind.BarBarToken,
    ts.SyntaxKind.QuestionQuestionToken
  ].includes(node.operatorToken.kind)

const isConcatenation = ({ node }) =>
  ts.isBinaryExpression(node) &&
  node.operatorToken.kind === ts.SyntaxKind.PlusToken

// What a name stands for, with where it is written; null for a name no reader
// can follow. `trail` holds the places a value came through, so a constant
// that names itself inside a condition ends as one of those.
const followed = ({ at, node }) => {
  const found = isName({ node }) ? valueOf({ ...at, node }) : null
  if (found === null) return null
  const place = `${found.file.fileName}@${found.node.pos}`
  const { trail = [] } = at
  return trail.includes(place)
    ? null
    : {
        at: { ...at, file: found.file, trail: [...trail, place] },
        node: found.node
      }
}

// Every value an expression may take, each with where it is written: both
// sides of a condition, what a name stands for, or the expression itself.
const alternativesOf = ({ at, node }) => {
  const bare = withoutWrapper({ node })
  if (ts.isConditionalExpression(bare)) {
    return [bare.whenTrue, bare.whenFalse].flatMap((side) =>
      alternativesOf({ at, node: side })
    )
  }
  if (isLogical({ node: bare })) {
    return [bare.left, bare.right].flatMap((side) =>
      alternativesOf({ at, node: side })
    )
  }
  const found = followed({ at, node: bare })
  return found === null ? [{ at, node: bare }] : alternativesOf(found)
}

// The text of a string: a literal, a template or a concatenation, with a
// plain word for each part no reader can follow. Null for anything that holds
// no text, such as a call.
const textOf = ({ at, node }) => {
  const bare = withoutWrapper({ node })
  if (ts.isStringLiteralLike(bare) || ts.isNumericLiteral(bare)) {
    return bare.text
  }
  if (ts.isTemplateExpression(bare)) {
    return [
      bare.head.text,
      ...bare.templateSpans.flatMap(({ expression, literal }) => [
        textOf({ at, node: expression }) ?? DYNAMIC_WORD,
        literal.text
      ])
    ].join('')
  }
  if (isConcatenation({ node: bare })) {
    // Each side is read once: a chain of n terms is n readings.
    const texts = [bare.left, bare.right].map((part) =>
      textOf({ at, node: part })
    )
    return texts.every((text) => text === null)
      ? null
      : texts.map((text) => text ?? DYNAMIC_WORD).join('')
  }
  const found = followed({ at, node: bare })
  return found === null ? null : textOf(found)
}

const asWord = ({ text }) => {
  if (text === null) return DYNAMIC_WORD
  return PLAIN_WORD.test(text) ? text : `'${text.replaceAll("'", '')}'`
}

// The words of an argument list, every value a condition may add included.
const wordsOf = ({ at, node }) =>
  alternativesOf({ at, node }).flatMap((list) =>
    ts.isArrayLiteralExpression(list.node)
      ? list.node.elements.flatMap((element) =>
          ts.isSpreadElement(element)
            ? wordsOf({ at: list.at, node: element.expression })
            : alternativesOf({ at: list.at, node: element }).map((value) =>
                asWord({ text: textOf(value) })
              )
        )
      : [DYNAMIC_WORD]
  )

const isList = ({ at, node }) =>
  alternativesOf({ at, node }).some((value) =>
    ts.isArrayLiteralExpression(value.node)
  )

// The command lines a process call may run: a shell string, or a program and
// its argument list, one line for each program it may name.
const commandsOf = ({ at, call }) => {
  const [first, second] = call.arguments
  if (first === undefined) return []
  const words =
    second !== undefined && isList({ at, node: second })
      ? wordsOf({ at, node: second })
      : []
  const programs = alternativesOf({ at, node: first }).map(
    (program) => textOf(program) ?? DYNAMIC_WORD
  )
  return [...new Set(programs)].map((program) => [program, ...words].join(' '))
}

const objectsOf = ({ at, nodes }) =>
  nodes
    .flatMap((node) => alternativesOf({ at, node }))
    .filter(({ node }) => ts.isObjectLiteralExpression(node))

const nameOfProperty = ({ property }) =>
  property.name !== undefined &&
  (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))
    ? property.name.text
    : null

// The values an object may give `name`, the last writing of it: its own
// property, or one of an object spread into it.
const valuesNamed = ({ name, object }) =>
  object.node.properties.reduceRight((found, property) => {
    if (found.length > 0) return found
    if (ts.isSpreadAssignment(property)) {
      return objectsOf({ at: object.at, nodes: [property.expression] }).flatMap(
        (spread) => valuesNamed({ name, object: spread })
      )
    }
    if (nameOfProperty({ property }) !== name) return found
    if (ts.isShorthandPropertyAssignment(property)) {
      return alternativesOf({ at: object.at, node: property.name })
    }
    return ts.isPropertyAssignment(property)
      ? alternativesOf({ at: object.at, node: property.initializer })
      : found
  }, [])

const isForced = ({ at, call }) =>
  objectsOf({ at, nodes: [...(call.arguments ?? [])] })
    .flatMap((object) => valuesNamed({ name: FORCE_KEY, object }))
    .some(({ node }) => node.kind === ts.SyntaxKind.TrueKeyword)

const isHuskyOff = ({ at, call }) =>
  objectsOf({ at, nodes: [...call.arguments] })
    .flatMap((object) => valuesNamed({ name: ENV_KEY, object }))
    .filter(({ node }) => ts.isObjectLiteralExpression(node))
    .flatMap((env) => valuesNamed({ name: HUSKY_OFF.key, object: env }))
    .some((value) => textOf(value) === HUSKY_OFF.value)

const calleeName = ({ expression }) => {
  if (ts.isIdentifier(expression)) return expression.text
  return ts.isPropertyAccessExpression(expression) ? expression.name.text : null
}

const rootName = ({ expression }) => {
  if (ts.isIdentifier(expression)) return expression.text
  if (
    ts.isPropertyAccessExpression(expression) ||
    ts.isCallExpression(expression)
  ) {
    return rootName({ expression: expression.expression })
  }
  return ts.isTaggedTemplateExpression(expression)
    ? rootName({ expression: expression.tag })
    : null
}

// The chain a call is made through, back to the call before it, as its names:
// `test`, `skip` and `each` of `test.skip.each(rows)`. A table written as a
// tagged template is part of the chain, since nothing calls its tag.
const chainOf = ({ expression }) => {
  if (ts.isIdentifier(expression)) return [expression.text]
  if (ts.isPropertyAccessExpression(expression)) {
    return [
      ...chainOf({ expression: expression.expression }),
      expression.name.text
    ]
  }
  return ts.isTaggedTemplateExpression(expression)
    ? chainOf({ expression: expression.tag })
    : []
}

// The options of a test call: any argument of a bare `test(…)`, and one after
// the title of a chained call, whose first argument may be a fixture or a
// table.
const testOptions = ({ at, call }) =>
  objectsOf({
    at,
    nodes: call.arguments.slice(ts.isIdentifier(call.expression) ? 0 : 1)
  })

// A test is skipped by its own name (`xit`), by a member of the chain its
// call is made through, at any place in it, or by an option set to anything
// but false.
const isSkippedTest = ({ at, call }) => {
  const { expression } = call
  const chain = chainOf({ expression })
  if (chain.some((name) => SKIPPED_TEST_NAMES.has(name))) return true
  return (
    TEST_FUNCTIONS.has(rootName({ expression })) &&
    (chain.some((name) => SKIP_MEMBERS.has(name)) ||
      testOptions({ at, call })
        .flatMap((object) =>
          [...SKIP_OPTIONS].flatMap((name) => valuesNamed({ name, object }))
        )
        .some(({ node }) => node.kind !== ts.SyntaxKind.FalseKeyword))
  )
}

/**
 * What one call forces or skips: `{ commands, isForced, isHuskyOff,
 * isSkippedTest }`, `commands` being the command lines a process call may run
 * and empty for any other call.
 */
export const readCall = ({ at, call }) => {
  const isCall = ts.isCallExpression(call)
  const isProcess =
    isCall && PROCESS_CALLS.has(calleeName({ expression: call.expression }))
  return {
    commands: isProcess ? commandsOf({ at, call }) : [],
    isForced: isForced({ at, call }),
    isHuskyOff: isProcess && isHuskyOff({ at, call }),
    isSkippedTest: isCall && isSkippedTest({ at, call })
  }
}
