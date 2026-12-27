export const empty = ({ items }) => {
  while (items.length > 0) items.pop()
  return items
}
