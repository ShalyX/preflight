export function getPage(hash: string, query: string): 'home' | 'markets' | 'positions' {
  if (hash === '#markets') return 'markets'
  if (hash === '#positions') return 'positions'
  if (hash === '#home' || hash === '#how-it-works') return 'home'
  return new URLSearchParams(query).has('market') ? 'markets' : 'home'
}
