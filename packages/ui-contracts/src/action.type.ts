// An action a screen hands a template or a data state: what it reads and
// what it does, never the element that draws it.
export interface IUiAction {
  label: string
  onPress: () => void
}
