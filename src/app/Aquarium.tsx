import { useState } from 'react'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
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

type ViewState = { quality: (typeof presets)[number], editing: boolean }

export function Aquarium({ session }: { session: AquariumSession }) {
  const [view] = useState(() => createStore<ViewState>(() => ({ quality: presets[1], editing: session.editing })))
  const quality = useStore(view, state => state.quality)
  const editing = useStore(view, state => state.editing)

  function toggleEdit() {
    if (session.editing) session.cancelEdit()
    else session.beginEdit()
    view.setState({ editing: session.editing })
  }

  return (
    <TestScene
      terrain={session.terrain} placements={session.placements} catalog={modelCatalog} swim={session.swim}
      fishUrl={neonTetraUrl} quality={quality} editing={editing}
    >
      <ViewControls editing={editing} onToggleEdit={toggleEdit}>
        <select
          aria-label="화면 품질"
          title="화면 품질"
          value={quality.name}
          onChange={event => view.setState({ quality: presets[event.currentTarget.selectedIndex] })}
        >
          {presets.map(preset => <option key={preset.name}>{preset.name}</option>)}
        </select>
      </ViewControls>
    </TestScene>
  )
}
