export const Panel = ({ label, ...rest }: { label: string }) => (
  <section aria-label={label} {...rest} />
)
