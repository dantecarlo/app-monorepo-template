type OmitUndefinedType<TValue> = TValue extends undefined ? never : TValue

// The props of a tv config's function, as the kit's own VariantProps reads
// them; this file names no type of the kit, which only variants.helper.ts may
// import.
type VariantPropsType<TVariants extends (...args: never[]) => unknown> =
  Omit<OmitUndefinedType<Parameters<TVariants>[0]>, 'class' | 'className'>

// The variants a block built with tv takes: each variant's name, required, to
// the union of its option names, an option `true` read as a boolean. A block's
// props never name it, nor any type of the kit: they use the unions its
// *.constant.ts declares, and the block's constant test compares those with
// this type, so typecheck fails when the unions and the config disagree.
export type VariantUnionsType<
  TVariants extends (...args: never[]) => unknown
> = {
  [TName in keyof VariantPropsType<TVariants>]-?: Exclude<
    VariantPropsType<TVariants>[TName],
    undefined
  >
}
