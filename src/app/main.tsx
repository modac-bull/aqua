import { StrictMode } from 'react'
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TestScene terrain={terrain} placements={placements} catalog={modelCatalog} swim={swim} fishUrl={neonTetraUrl}>
      <AmbientSound />
    </TestScene>
  </StrictMode>,
)
