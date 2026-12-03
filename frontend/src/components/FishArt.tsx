import FishShape from './FishShape'
import { fishArtUrl, tileIdOf } from '../lib/fishArt'
import type { Shape } from '../data/mock'

type Props = {
  shape: Shape
  species?: string
  speciesId?: string
  tileId?: string // use this when you already know the tile (the Itala wizard does)
  size?: 'sm' | 'lg'
  className?: string // sizes the picture or the fallback silhouette
  dim?: boolean // sold, shared or lost catches fade a little
}

export default function FishArt({ shape, species, speciesId, tileId, size = 'lg', className = '', dim = false }: Props) {
  const url = fishArtUrl(tileId ?? tileIdOf(species, speciesId), size)
  if (!url) return <FishShape shape={shape} className={`text-teal ${className}`} />
  return (
    <img
      src={url}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      draggable={false}
      className={`fish-art object-contain ${dim ? 'fish-art-dim' : ''} ${className}`}
    />
  )
}