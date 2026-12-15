/**
 * The mobile tests run without the DOM lib: this is the part of a rendered
 * host element they read.
 */
export interface IHostNode {
  children: ArrayLike<IHostNode>
  firstElementChild: IHostNode | null
  getAttribute: (name: string) => string | null
  parentElement: IHostNode | null
}

export interface IHostText {
  textContent: string | null
}
