import { useState } from 'react'
import FishArt from '../FishArt'
import { fishPhotoUrl } from '../../lib/fishPhoto'
import { TILES } from '../../lib/species'

type Props = { species: string; className?: string; photo?: boolean; size?: 'sm' | 'lg' }

export default function FishPhoto({ species, className = '', photo = false, size = 'lg' }: Props) {
  const [broken, setBroken] = useState(false)
  const key = species.trim().toLowerCase()
  const shape = TILES.find((x) => x.name.toLowerCase() === key || x.english.toLowerCase() === key)?.shape ?? 'scad'

  if (photo && !broken) {
    return <img src={fishPhotoUrl(species)} alt={species} loading="lazy" onError={() => setBroken(true)} className={`object-cover ${className}`} />
  }
  return (
    <div className={`fish-panel grid place-items-center border border-line ${className}`} role="img" aria-label={species}>
      <FishArt shape={shape} species={species} size={size} className="h-auto w-4/5 max-w-56" />
    </div>
  )
}