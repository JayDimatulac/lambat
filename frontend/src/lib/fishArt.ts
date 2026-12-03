import { TILES } from './species'

// Pictures that exist in /public/fish. A tile without a picture yet (tulingang, hiwas)
// falls back to the flat silhouette. To add one later: drop the two files in, then add its id here.
const HAS_PICTURE = new Set(['galunggong', 'matambaka', 'tamban', 'alumahan', 'tambakol', 'gulyasan', 'tulingang', 'hiwas'])

/** Finds the tile id of a catch from its species id (e.g. "roughear") or its display name (e.g. "Galunggong"). */
export function tileIdOf(species?: string, speciesId?: string): string | null {
  if (speciesId) {
    const byMember = TILES.find((t) => t.members.includes(speciesId))
    if (byMember) return byMember.id
  }
  if (species) {
    const key = species.trim().toLowerCase()
    const byName = TILES.find(
      (t) => t.name.toLowerCase() === key || t.english.toLowerCase() === key || t.aliases.some((a) => a.toLowerCase() === key),
    )
    if (byName) return byName.id
  }
  return null
}

export const fishArtUrl = (tileId: string | null, size: 'sm' | 'lg' = 'lg'): string | null =>
  tileId && HAS_PICTURE.has(tileId) ? `/fish/${tileId}${size === 'sm' ? '-sm' : ''}.webp` : null