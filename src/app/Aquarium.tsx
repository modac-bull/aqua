import { useMemo, useState } from 'react'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import type { AquariumSession } from '../application/session'
import type { Placement } from '../domain/tank/placement'
import type { TerrainBrush } from '../domain/tank/terrainBrush'
import { modelCatalog, neonTetraUrl } from '../presets/quietForestModels'
import { TestScene, type EditorActions } from '../scene/TestScene'
import { PlacementTools } from './PlacementTools'
import { ViewControls } from './ViewControls'
import './style.css'

const presets = [
  { name: 'Ambient', fps: 20, dpr: 0.75 },
  { name: 'Balanced', fps: 30, dpr: 1 },
  { name: 'High', fps: 60, dpr: 1.25 },
] as const

type ViewState = {
  quality: (typeof presets)[number]
  editing: boolean
  selected?: Placement
  terrain: AquariumSession['terrain']
  brush?: TerrainBrush
}

export function Aquarium({ session }: { session: AquariumSession }) {
  const [view] = useState(() => createStore<ViewState>(() => ({
    quality: presets[1], editing: session.editing, terrain: session.terrain,
  })))
  const { quality, editing, selected, terrain, brush } = useStore(view)
  const editor = useMemo<EditorActions>(() => {
    function select(id: string | null) {
      view.setState({ selected: session.placements.find(item => item.id === id), brush: undefined })
    }
    return {
      select,
      move(id, parentId, position) {
        if (!session.movePlacement(id, parentId, position)) return false
        select(id)
        return true
      },
      beginTerrainStroke: session.beginTerrainStroke,
      paintTerrain(patch) {
        if (!session.paintTerrain(patch)) return false
        view.setState({ terrain: session.terrain })
        return true
      },
    }
  }, [session, view])

  function toggleEdit() {
    if (session.editing) session.cancelEdit()
    else session.beginEdit()
    view.setState({ editing: session.editing, terrain: session.terrain, selected: undefined, brush: undefined })
  }

  return (
    <TestScene
      terrain={terrain} placements={session.placements} catalog={modelCatalog} swim={session.swim} brush={brush}
      fishUrl={neonTetraUrl} quality={quality} editor={editing ? editor : undefined} selectedId={selected?.id}
    >
      {editing && <PlacementTools session={session} selected={selected} select={editor.select} brush={brush}
        setBrush={brush => view.setState({ brush, selected: undefined })} />}
      <ViewControls editing={editing} brushing={!!brush} onToggleEdit={toggleEdit}>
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
