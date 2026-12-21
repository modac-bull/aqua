import { useState } from 'react'
import type { AquariumSession } from '../application/session'
import { modelCatalog, neonTetraUrl } from '../presets/quietForestModels'
import { TestScene } from '../scene/TestScene'
import { ViewControls } from './ViewControls'
import './style.css'

const presets = [
  { name: 'Ambient', fps: 20, dpr: 0.75 },
  { name: 'Balanced', fps: 30, dpr: 1 },
  { name: 'High', fps: 60, dpr: 1.25 },
] as const

export function Aquarium({ session }: { session: AquariumSession }) {
  const [quality, setQuality] = useState<(typeof presets)[number]>(presets[1])
  return (
    <TestScene
      terrain={session.terrain} placements={session.placements} catalog={modelCatalog} swim={session.swim}
      fishUrl={neonTetraUrl} quality={quality}
    >
      <ViewControls>
        <select
          aria-label="화면 품질"
          title="화면 품질"
          value={quality.name}
          onChange={event => setQuality(presets[event.currentTarget.selectedIndex])}
        >
          {presets.map(preset => <option key={preset.name}>{preset.name}</option>)}
        </select>
      </ViewControls>
    </TestScene>
  )
}
