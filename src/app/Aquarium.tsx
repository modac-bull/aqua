import { useMemo, useState } from 'react'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import type { AquariumSession } from '../application/session'
import { TestScene, type EditorActions, type EditTool } from '../scene/TestScene'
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
  selectedId?: string
  terrain: AquariumSession['terrain']
  tool?: EditTool
}

export function Aquarium({ session }: { session: AquariumSession }) {
  const [view] = useState(() => createStore<ViewState>(() => ({
    quality: presets[1], editing: session.editing, terrain: session.terrain,
  })))
  const { quality, editing, selectedId, terrain, tool } = useStore(view)
  const selected = selectedId ? session.placements.find(item => item.id === selectedId) : undefined
  const editor = useMemo<EditorActions>(() => {
    function select(id: string | null) {
      view.setState({ selectedId: id ?? undefined, tool: undefined })
    }
    return {
      select,
      selectFish(id) { view.setState({ tool: { tool: 'fish', id }, selectedId: undefined }) },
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

  function replay(direction: 'undo' | 'redo') {
    if (session[direction]()) view.setState({ terrain: session.terrain })
  }

  function edit(action: 'begin' | 'apply' | 'cancel') {
    if (action === 'begin') session.beginEdit()
    else if (action === 'cancel') session.cancelEdit()
    else if (!session.applyEdit()) return
    view.setState({ editing: session.editing, terrain: session.terrain, selectedId: undefined, tool: undefined })
  }

  return (
    <TestScene
      terrain={terrain} placements={session.placements} catalog={session.catalog} swim={session.swim} tool={tool}
      quality={quality} editor={editing ? editor : undefined} selectedId={selected?.id}
    >
      {editing && <PlacementTools session={session} selected={selected} select={editor.select} tool={tool} replay={replay}
        setTool={tool => view.setState({ tool, selectedId: undefined })} />}
      <ViewControls editing={editing} tool={tool} onToggleEdit={() => edit(editing ? 'cancel' : 'begin')}>
        <select
          aria-label="화면 품질"
          title="화면 품질"
          value={quality.name}
          onChange={event => view.setState({ quality: presets[event.currentTarget.selectedIndex] })}
        >
          {presets.map(preset => <option key={preset.name}>{preset.name}</option>)}
        </select>
        {editing && (
          <button className="apply-edit" disabled={!session.layoutCheck?.ok} onClick={() => edit('apply')}>적용</button>
        )}
      </ViewControls>
    </TestScene>
  )
}
