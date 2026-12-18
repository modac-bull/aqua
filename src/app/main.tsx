import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createSwimPreview } from '../application/swimPreview'
import { tankBounds } from '../domain/tank/dimensions'
import { createTerrain } from '../domain/tank/terrain'
import { quietForestSeed, quietForestTank, quietForestTerrain } from '../presets/quietForest'
import { modelCatalog, neonTetraUrl, quietForestObstacles, quietForestPlacements } from '../presets/quietForestModels'
import { TestScene } from '../scene/TestScene'
import { AmbientSound } from './AmbientSound'
import './style.css'

const tank = tankBounds(quietForestTank)
const terrain = createTerrain(quietForestTerrain(quietForestSeed), tank)
const placements = quietForestPlacements(terrain, quietForestSeed)
const swim = createSwimPreview(quietForestSeed, terrain, quietForestObstacles(placements))

const presets = [
  { name: 'Ambient', fps: 20, dpr: 0.75 },
  { name: 'Balanced', fps: 30, dpr: 1 },
  { name: 'High', fps: 60, dpr: 1.25 },
] as const

function Aquarium() {
  const [quality, setQuality] = useState<(typeof presets)[number]>(presets[1])
  return (
    <TestScene
      terrain={terrain} placements={placements} catalog={modelCatalog} swim={swim}
      fishUrl={neonTetraUrl} quality={quality}
    >
      <div className="view-controls">
        <select
          aria-label="화면 품질"
          title="화면 품질"
          value={quality.name}
          onChange={event => setQuality(presets[event.currentTarget.selectedIndex])}
        >
          {presets.map(preset => <option key={preset.name}>{preset.name}</option>)}
        </select>
        <AmbientSound />
      </div>
    </TestScene>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Aquarium />
  </StrictMode>,
)
