/**
 * The compiler's messages for each snippet, keyed as `snippets` is, each one
 * compiled as a file under `packageDir/src` with `packageDir/tsconfig.json`
 * and the TypeScript `packageDir` resolves. A snippet that compiles has none.
 */
export declare const typeErrorsOf: (params: {
  packageDir: string
  snippets: Readonly<Record<string, string>>
}) => Record<string, string[]>
