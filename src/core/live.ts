/** Screens that hold their own data ask to hear when the office changes something. */
type Listener = () => void;
const listeners = new Set<Listener>();

export function onLiveChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function emitLiveChange() {
  listeners.forEach((listener) => listener());
}
