import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Aquarium } from './Aquarium'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Aquarium />
  </StrictMode>,
)
