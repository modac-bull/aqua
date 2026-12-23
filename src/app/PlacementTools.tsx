import { useState } from 'react'
import type { AquariumSession } from '../application/session'
import { placementModel } from '../domain/tank/catalog'
import type { ModelId, Placement } from '../domain/tank/placement'
import type { TerrainBrush } from '../domain/tank/terrainBrush'
import type { EditTool } from '../scene/TestScene'
import { FishPanel } from './FishPanel'

const sides = {
  left: '왼쪽 유리 밖', right: '오른쪽 유리 밖', back: '뒤 유리 밖', front: '앞 유리 밖',
  bottom: '수조 바닥 아래', top: '수조 위로 돌출',
}

type Props = { session: AquariumSession, selected?: Placement, select(id: string | null): void }

function RotateIcon({ right = false }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path transform={right ? 'translate(24 0) scale(-1 1)' : undefined} d="M3 10a9 9 0 1 1 2 8M3 4v6h6" />
    </svg>
  )
}

export function PlacementTools({ session, selected, select, tool, setTool, replay }: Props & {
  tool?: EditTool
  setTool(tool?: EditTool): void
  replay(direction: 'undo' | 'redo'): void
}) {
  const brush = tool?.tool === 'fish' ? undefined : tool
  const check = session.layoutCheck
  const counts = new Map<ModelId, number>()
  const labels = new Map<string, string>()
  for (const { id, assetId } of session.placements) {
    const number = (counts.get(assetId) ?? 0) + 1
    counts.set(assetId, number)
    labels.set(id, `${placementModel(session.catalog, assetId).name} ${number}`)
  }
  return (
    <div className="placement-tools">
      <div className="edit-tools">
        <select aria-label="배치 선택" value={selected?.id ?? ''} onChange={e => select(e.target.value || null)}>
          <option value="">{labels.size ? '배치 선택' : '배치 없음'}</option>
          {Array.from(labels, ([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <button aria-pressed={!!brush} onClick={() => setTool(brush ? undefined : { tool: 'raise', radiusMm: 30 })}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 17c4-1 5-9 10-9s5 8 10 9M3 20h18M5 8c2-2 4-4 7-4s5 2 7 4" />
          </svg>
          지형 브러시
        </button>
        <button aria-pressed={tool?.tool === 'fish'}
          onClick={() => setTool(tool?.tool === 'fish' ? undefined : { tool: 'fish', id: session.fish[0]?.id })}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 12c5-8 11-7 15 0-4 7-10 8-15 0L2 7v10l5-5Z" />
            <circle cx="17" cy="11" r="1" fill="currentColor" stroke="none" />
          </svg>
          물고기
        </button>
        <div className="edit-history" role="group" aria-label="편집 이력">
          {(['undo', 'redo'] as const).map(direction => {
            const undo = direction === 'undo'
            const label = undo ? '실행 취소' : '다시 실행'
            return (
              <button key={direction} aria-label={label} title={label} onClick={() => replay(direction)}
                disabled={undo ? !session.canUndo : !session.canRedo}>
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path transform={undo ? undefined : 'translate(24 0) scale(-1 1)'} d="M9 4 3 10l6 6M3 10h11a7 7 0 0 1 7 7v2" />
                </svg>
              </button>
            )
          })}
        </div>
        {check && !check.ok && (
          <div className="layout-warning" role="status" aria-label="배치 검사">
            <strong>배치 적용 불가</strong>
            {check.reason === 'bounds' && (
              <>
                <span>{labels.get(check.id)} · {sides[check.side]}</span>
                {check.side === 'bottom' ? '바닥재를 높여 다시 놓거나 크기를 줄이세요.' : '안쪽으로 옮기거나 크기를 줄이세요.'}
              </>
            )}
            {check.reason === 'volume' && '남은 물 용량이 없습니다. 바닥재를 낮추거나 돌과 유목을 줄이세요.'}
            {check.reason === 'swim' && '물고기가 헤엄칠 공간이 없습니다. 바닥재를 낮추거나 통로를 넓히세요.'}
          </div>
        )}
      </div>
      {brush && <BrushPanel brush={brush} setBrush={setTool} />}
      {tool?.tool === 'fish' && <FishPanel session={session} id={tool.id}
        select={id => setTool({ tool: 'fish', id })} close={() => setTool()} />}
      {selected && <Properties key={selected.id} session={session} item={selected} labels={labels} select={select} />}
    </div>
  )
}

function BrushPanel({ brush, setBrush }: { brush: TerrainBrush, setBrush(brush?: TerrainBrush): void }) {
  const { tool, radiusMm } = brush
  return (
    <aside className="placement-panel brush-panel" aria-label="지형 브러시 설정">
      <header>
        <strong>지형 브러시</strong>
        <button aria-label="브러시 닫기" onClick={() => setBrush()}>×</button>
      </header>
      <p>높이 · 한 획에 최대 10mm</p>
      <div className="placement-actions">
        <button aria-pressed={tool === 'raise'} onClick={() => setBrush({ tool: 'raise', radiusMm })}>높이기</button>
        <button aria-pressed={tool === 'lower'} onClick={() => setBrush({ tool: 'lower', radiusMm })}>낮추기</button>
      </div>
      <p>바닥재</p>
      <div className="placement-actions">
        {([['sand', '모래'], ['soil', '소일'], ['gravel', '자갈']] as const).map(([id, name]) => (
          <button key={id} aria-pressed={tool === id} onClick={() => setBrush({ tool: id, radiusMm })}>
            <span className={id} />{name}
          </button>
        ))}
      </div>
      <label>
        <span>반경</span><span>{radiusMm}mm</span>
        <input type="range" aria-label="브러시 반경" aria-valuetext={radiusMm + 'mm'}
          min={10} max={60} step={5} value={radiusMm}
          onChange={event => setBrush({ tool, radiusMm: event.currentTarget.valueAsNumber })} />
      </label>
    </aside>
  )
}

function Properties({ session, item, labels, select }: Omit<Props, 'selected'> & {
  item: Placement, labels: Map<string, string>
}) {
  const [confirming, setConfirming] = useState<readonly Placement[]>()
  const [limit, setLimit] = useState(false)
  const { id, pose, parentId } = item
  const { min, max } = placementModel(session.catalog, item.assetId).scale
  const children = session.placements.filter(child => child.parentId === id)
  const degrees = Math.round(pose.rotationXYZRad[1] * 180 / Math.PI)

  function rotate(direction: number) {
    if (session.rotatePlacement(id, direction * Math.PI / 12)) select(id)
  }
  function scale(delta: number) {
    const value = Math.min(max, Math.max(min, (pose.scale * 100 + delta) / 100))
    if (session.scalePlacement(id, value)) select(id)
  }
  function duplicate() {
    const copy = session.duplicatePlacement(id)
    if (copy) select(copy)
    else setLimit(true)
  }
  function remove() {
    if (children.length && confirming !== session.placements) setConfirming(session.placements)
    // 삭제를 되돌리면 같은 대상을 다시 선택할 수 있게 ID만 남긴다.
    else if (session.deletePlacement(id)) select(id)
  }

  return (
    <aside className="placement-panel" aria-label="오브젝트 속성">
      <header>
        <strong>{labels.get(id)}</strong>
        <button type="button" aria-label="선택 해제" onClick={() => select(null)}>×</button>
      </header>
      {confirming === session.placements ? (
        <>
          <p role="alert">함께 삭제할 수초 {children.length}포기<br />
            {children.map(child => <span key={child.id}>{labels.get(child.id)}</span>)}
          </p>
          <div className="placement-actions">
            <button autoFocus onClick={() => setConfirming(undefined)}>돌아가기</button>
            <button className="remove" onClick={remove}>함께 삭제</button>
          </div>
        </>
      ) : (
        <>
          <p>{parentId ? `${labels.get(parentId)} 표면에 부착` : '지면에 배치'}
            {children.length > 0 && ` · 수초 ${children.length}포기 부착`}
          </p>
          <div className="placement-step">
            <span>회전</span>
            <button aria-label="왼쪽 회전" title="왼쪽으로 15° 회전" onClick={() => rotate(-1)}><RotateIcon /></button>
            <span>{(degrees + 360) % 360}°</span>
            <button aria-label="오른쪽 회전" title="오른쪽으로 15° 회전" onClick={() => rotate(1)}><RotateIcon right /></button>
          </div>
          <div className="placement-step">
            <span>배율</span>
            <button aria-label="배율 감소" disabled={pose.scale <= min} onClick={() => scale(-10)}>−</button>
            <span>{Math.round(pose.scale * 100)}%</span>
            <button aria-label="배율 증가" disabled={pose.scale >= max} onClick={() => scale(10)}>+</button>
          </div>
          <div className="placement-actions">
            <button onClick={duplicate}>복제</button>
            <button className="remove" onClick={remove}>삭제</button>
          </div>
          {limit && <p role="alert">배치 수 한도에 도달해 복제할 수 없습니다.</p>}
        </>
      )}
    </aside>
  )
}
