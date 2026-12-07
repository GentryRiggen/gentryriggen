const markers = (name) => [`<!-- ${name}:start -->`, `<!-- ${name}:end -->`];

function locate(doc, name) {
  const [open, close] = markers(name);
  const a = doc.indexOf(open);
  const b = a === -1 ? -1 : doc.indexOf(close, a + open.length);
  return a === -1 || b === -1 ? null : { from: a + open.length, to: b };
}

/** Replaces the text between `<!-- name:start -->` and `<!-- name:end -->`. */
export function injectSlot(doc, name, content) {
  const at = locate(doc, name);
  if (!at) throw new Error(`slot "${name}" markers not found`);
  return `${doc.slice(0, at.from)}\n${content}\n${doc.slice(at.to)}`;
}

/** The current content of a slot (trimmed), or null when the markers are absent. */
export function readSlot(doc, name) {
  const at = locate(doc, name);
  return at ? doc.slice(at.from, at.to).trim() : null;
}
