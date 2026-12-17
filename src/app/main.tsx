import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { tankBounds } from '../domain/tank/dimensions'
import { createTerrain } from '../domain/tank/terrain'
import { quietForestSeed, quietForestTank, quietForestTerrain } from '../presets/quietForest'
import { modelCatalog, quietForestPlacements } from '../presets/quietForestModels'
import { TestScene } from '../scene/TestScene'
import './style.css'

const tank = tankBounds(quietForestTank)
const terrain = createTerrain(quietForestTerrain(quietForestSeed), tank)
const placements = quietForestPlacements(terrain, quietForestSeed)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TestScene terrain={terrain} placements={placements} catalog={modelCatalog} />
  </StrictMode>,
)
