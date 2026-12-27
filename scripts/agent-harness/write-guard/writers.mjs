// ---------------------------------------------------------------------------
// writers — the file commands, each with the files it writes read from its
// arguments: `fileWriters[name]({ args, state })` returns the expanded
// argument words it writes (`.` for one that writes into the folder it runs
// in). Every actor's targets come from here: a read-only agent is refused
// every one outside scratch, and anyone is asked before one that is a rule
// file. A surface agent is held to its surface only for SURFACE_WRITERS.
//
// A file written into a folder is judged by the name it gets there: cp, mv
// and install into a folder, the members tar and unzip extract, the name
// curl -O and wget give a download. The writers the donor did not know are
// writers.editors.mjs's; git is read by writers.git.mjs, and the package
// managers and JS tools by writers.tools.mjs.
//
// Ported from the file writers of Certifipago's
// .claude/scripts/enforce-agent-writes.mjs.
// ---------------------------------------------------------------------------

import {
  literal,
  mktempTarget,
  operandsOf,
  parseOptions
} from './expansion.mjs'
import { SAFE } from './scan.mjs'
import { editorWriters } from './writers.editors.mjs'
import {
  copyTargets,
  currentFolder,
  isArchiveMove,
  lastSegmentOf,
  transferTargets,
  under
} from './writers.folders.mjs'
import {
  CURL_LONG,
  CURL_SHORT,
  PERL_SWITCH,
  TAR_CREATE,
  TAR_CREATE_LONG,
  TAR_LONG_VALUED,
  TAR_VALUED,
  UNZIP_FOLDER,
  UNZIP_LISTS,
  UNZIP_PASSWORD,
  URL_HEAD,
  URL_TAIL,
  WGET_INDEX,
  WGET_LONG,
  WGET_SHORT
} from './writers.constant.mjs'
export { SURFACE_WRITERS } from './writers.constant.mjs'

// The name a download gets: the last segment of the URL's path, or
// undefined when it has none.
const urlName = ({ url }) => {
  const path = url.text.replace(URL_TAIL, '').replace(URL_HEAD, '')
  const name = lastSegmentOf({ text: path })
  return name === '' ? undefined : name
}

// The files sed edits in place: the operands after the script, when a
// cluster holds `i`. `valued` lists the letters that take a value, and
// `codeLetters` those whose value is the script itself.
const inPlaceTargets = ({ args, codeLetters, valued }) => {
  const walk = { code: false, inPlace: false, skip: -1 }


  const operands = []
  Array.from(args.entries()).forEach(([k, arg]) => {
    if (k <= walk.skip) return
    const text = arg.text
    if (/^--in-place(?:=|$)/.test(text)) walk.inPlace = true
    else if (text === '--expression' || text === '--file') {
      walk.code = true
      walk.skip = k + 1
    } else if (/^--(?:expression|file)=/.test(text)) walk.code = true
    else if (/^-[A-Za-z]/.test(text) && operands.length === 0) {
      const letters = [...text.slice(1)]
      const at = letters.findIndex((letter) =>
        `i${valued}`.includes(letter)
      )
      const letter = letters[at]
      if (letter === 'i') walk.inPlace = true
      else if (letter !== undefined) {
        if (codeLetters.includes(letter)) walk.code = true
        if (at === letters.length - 1) walk.skip = k + 1
      }
    } else operands.push(arg)
  })
  if (!walk.inPlace) return []
  return walk.code ? operands : operands.slice(1)
}

// perl reads switches until the first argument that is not one; after a
// `-e` every operand is a file, without one the first is the script.
const perlTargets = ({ args }) => {
  const walk = { code: false, ended: false, inPlace: false, skip: -1 }



  const operands = []
  Array.from(args.entries()).forEach(([k, arg]) => {
    if (k <= walk.skip) return
    const text = arg.text
    if (walk.ended || text === '-' || !text.startsWith('-')) {
      walk.ended = true
      operands.push(arg)
    } else if (text === '--') walk.ended = true
    else {
      const switches = [...text.slice(1).matchAll(PERL_SWITCH)].map(
        ([one]) => one
      )
      if (switches.some((one) => one.startsWith('i'))) walk.inPlace = true
      if (switches.some((one) => /^[eE]/.test(one))) walk.code = true
      // A bare `-e` or `-I` takes the next argument as its value.
      if (switches.some((one) => ['e', 'E', 'I'].includes(one)))
        walk.skip = k + 1
    }
  })
  if (!walk.inPlace) return []
  return walk.code ? operands : operands.slice(1)
}

// tar's options, the old bundled form included (`tar xzf a.tgz`, each
// value letter taking the next argument in order), and its operands: the
// members it extracts, or the files it archives.
const tarParse = ({ args }) => {
  const first = args[0]?.text ?? ''
  const bundled = first !== '' && !first.startsWith('-')
  const letters = bundled ? [...first] : []
  const bundledValues = {}
  const bundle = { next: 1 }
  letters
    .filter((letter) => TAR_VALUED.includes(letter))
    .forEach((letter) => {
      bundledValues[letter] = args[bundle.next]
      bundle.next += 1
    })
  const parsed = parseOptions({
    args: bundled ? args.slice(bundle.next) : args,
    long: TAR_LONG_VALUED,
    short: TAR_VALUED
  })
  const all = [...letters, ...parsed.letters.map(({ letter }) => letter)]
  return {
    has: ({ letters: wanted, long }) =>
      wanted.some((letter) => all.includes(letter)) ||
      parsed.has({ long }),
    operands: parsed.operands,
    valueOf: ({ letter, long }) =>
      parsed.value({ long, short: letter }) ?? bundledValues[letter]
  }
}

const tarTargets = ({ args }) => {
  const tar = tarParse({ args })
  if (tar.has({ letters: ['x'], long: ['--extract', '--get'] })) {
    const dir = tar.valueOf({ letter: 'C', long: '--directory' }) ?? currentFolder
    return tar.operands.length === 0
      ? [dir]
      : tar.operands.map((member) => under({ dir, name: member.text }))
  }
  const create = tar.has({ letters: TAR_CREATE, long: TAR_CREATE_LONG })
  const file = tar.valueOf({ letter: 'f', long: '--file' })
  return create && file && file.text !== '-' ? [file] : []
}

const curlTargets = ({ args }) => {
  const parsed = parseOptions({ args, long: CURL_LONG, short: CURL_SHORT })
  const outputs = parsed.values({
    long: ['--output', '--dump-header', '--cookie-jar'],
    short: ['o', 'D', 'c']
  })
  const dir = parsed.value({ long: '--output-dir' }) ?? currentFolder
  const remote = parsed.has({
    long: ['--remote-name', '--remote-name-all'],
    short: ['O']
  })
  const headerName = parsed.has({
    long: ['--remote-header-name'],
    short: ['J']
  })
  const named = !remote
    ? []
    : parsed.operands.length === 0
      ? [dir]
      : parsed.operands.map((url) => {
          const name = headerName ? SAFE : urlName({ url })
          return name === undefined ? dir : under({ dir, name })
        })
  return [...outputs, ...named].filter((target) => target.text !== '-')
}

const wgetTargets = ({ args }) => {
  const parsed = parseOptions({ args, long: WGET_LONG, short: WGET_SHORT })
  if (parsed.has({ long: ['--spider'] })) return []
  const document = parsed.value({ long: '--output-document', short: 'O' })
  const logs = parsed.values({
    long: ['--output-file', '--append-output'],
    short: ['o', 'a']
  })
  const dir =
    parsed.value({ long: '--directory-prefix', short: 'P' }) ?? currentFolder
  const body = document
    ? [document]
    : parsed.operands.length === 0
      ? [dir]
      : parsed.operands.map((url) =>
          under({ dir, name: urlName({ url }) ?? WGET_INDEX })
        )
  return [...logs, ...body].filter((target) => target.text !== '-')
}

// `unzip [-opts] file [members] [-x excluded] [-d folder]`.
const unzipTargets = ({ args }) => {
  if (args.some(({ text }) => UNZIP_LISTS.test(text))) return []
  // The folder `-d` names, and the operands outside an `-x` list; a word an
  // option takes as its value is skipped.
  const operands = []
  const walk = { dir: undefined, excluding: false, skip: -1 }
  args.forEach((arg, at) => {
    if (at <= walk.skip) return
    const { text } = arg
    if (text === '-x') walk.excluding = true
    else if (text.startsWith('-') && text.length > 1) {
      walk.excluding = false
      const d = text.indexOf(UNZIP_FOLDER)
      if (d > 0) {
        const rest = text.slice(d + 1)
        walk.dir = rest === '' ? args[at + 1] : { ...arg, text: rest }
        if (rest === '') walk.skip = at + 1
      } else if (text.endsWith(UNZIP_PASSWORD)) walk.skip = at + 1
    } else if (!walk.excluding) operands.push(arg)
  })
  const folder = walk.dir ?? currentFolder
  const members = operands.slice(1)
  return members.length === 0
    ? [folder]
    : members.map((member) => under({ dir: folder, name: member.text }))
}

const compressorTargets = ({ args }) =>
  args.some(
    ({ text }) =>
      /^-[a-zA-Z]*[ctl]/.test(text) ||
      /^--(?:stdout|test|list)$/.test(text)
  )
    ? []
    : operandsOf({ args, valued: ['-S', '--suffix'] })

// Every command that names the files it writes.
export const fileWriters = {
  bunzip2: compressorTargets,
  bzip2: compressorTargets,
  chgrp: ({ args }) => operandsOf({ args }).slice(1),
  chmod: ({ args }) => operandsOf({ args }).slice(1),
  chown: ({ args }) => operandsOf({ args }).slice(1),
  cp: ({ args, state }) =>
    copyTargets({ args, move: false, short: 'St', state }),
  curl: curlTargets,
  dd: ({ args }) =>
    args
      .filter(({ text }) => text.startsWith('of='))
      .map((arg) => ({ ...arg, text: arg.text.slice('of='.length) })),
  gunzip: compressorTargets,
  gzip: compressorTargets,
  install: ({ args, state }) =>
    args.some(({ text }) => text === '-d')
      ? operandsOf({ args, valued: ['-m', '-o', '-g'] })
      : copyTargets({ args, move: false, short: 'gmoSt', state }),
  ln: ({ args, state }) =>
    copyTargets({ args, move: false, short: 'St', single: true, state }),
  // An empty folder: a write the guard still holds a read-only or surface
  // agent to, but that writes no rule file.
  mkdir: ({ args }) =>
    operandsOf({ args, valued: ['-m', '--mode'] }).map((target) => ({
      ...target,
      emptyFolder: true
    })),
  mkfifo: ({ args }) => operandsOf({ args, valued: ['-m'] }),
  mktemp: ({ args, state }) => [
    literal({ text: mktempTarget({ args, state }) })
  ],
  mv: ({ args, state }) =>
    isArchiveMove({ args, state })
      ? []
      : copyTargets({ args, move: true, short: 'St', state }),
  perl: perlTargets,
  rm: ({ args }) => operandsOf({ args }),
  rmdir: ({ args }) => operandsOf({ args }),
  rsync: ({ args, state }) =>
    transferTargets({
      operands: operandsOf({ args, valued: ['-e', '--rsh'] }),
      state
    }),
  sd: ({ args }) =>
    args.some(({ text }) => text === '-p' || text === '--preview')
      ? []
      : operandsOf({ args, valued: ['-f', '--flags', '-n'] }).slice(2),
  sed: ({ args }) =>
    inPlaceTargets({ args, codeLetters: 'ef', valued: 'efl' }),
  shred: ({ args }) => operandsOf({ args, valued: ['-n', '-s'] }),
  sort: ({ args }) => {
    const out = parseOptions({
      args,
      long: [
        '--buffer-size',
        '--key',
        '--output',
        '--temporary-directory'
      ],
      short: 'kostST'
    }).value({ long: '--output', short: 'o' })
    return out ? [out] : []
  },
  tar: tarTargets,
  tee: ({ args }) => operandsOf({ args }),
  touch: ({ args }) =>
    operandsOf({
      args,
      valued: ['-d', '-t', '-r', '--date', '--reference']
    }),
  truncate: ({ args }) =>
    operandsOf({ args, valued: ['-s', '-r', '--size', '--reference'] }),
  uniq: ({ args }) =>
    operandsOf({ args, valued: ['-f', '-s', '-w'] }).slice(1, 2),
  unlink: ({ args }) => operandsOf({ args }),
  unxz: compressorTargets,
  unzip: unzipTargets,
  wget: wgetTargets,
  xz: compressorTargets,
  ...editorWriters
}
