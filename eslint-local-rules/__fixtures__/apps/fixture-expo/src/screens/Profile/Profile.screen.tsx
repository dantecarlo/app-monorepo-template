export const Profile = ({
  alt,
  imageKey
}: {
  alt: string
  imageKey: string
}) => {
  const source = process.env[imageKey]
  return <img alt={alt} src={source} />
}
