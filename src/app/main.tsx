import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createSession } from '../application/session'
import { quietForest } from '../presets/quietForest'
import { Aquarium } from './Aquarium'

const session = createSession(quietForest)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Aquarium session={session} />
  </StrictMode>,
)
