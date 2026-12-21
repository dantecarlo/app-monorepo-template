export const drain = ({ queue }) => {
  while (queue.length > 0) queue.pop()
  return queue
}
