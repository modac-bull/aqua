import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { TestScene } from '../scene/TestScene'
import './style.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TestScene />
  </StrictMode>,
)
