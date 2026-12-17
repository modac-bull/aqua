import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { tankBounds } from '../domain/tank/dimensions'
import { quietForestTank } from '../presets/quietForest'
import { TestScene } from '../scene/TestScene'
import './style.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TestScene tank={tankBounds(quietForestTank)} />
  </StrictMode>,
)
