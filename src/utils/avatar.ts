export function initials(pseudo: string): string {
  const words = pseudo.trim().split(/[\s\-_.]+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return [...words[0]!].slice(0, 2).join('').toUpperCase()
  return ([...words[0]!][0]! + [...words[words.length - 1]!][0]!).toUpperCase()
}

/** Teinte stable dérivée du pseudo, pour colorer l'avatar. */
export function hue(pseudo: string): number {
  let h = 0
  for (const ch of pseudo) h = (h * 31 + ch.codePointAt(0)!) % 360
  return h
}
