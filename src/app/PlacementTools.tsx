import { useState } from 'react'
import type { AquariumSession } from '../application/session'
import type { ModelId, Placement } from '../domain/tank/placement'

const names: Record<ModelId, string> = {
  'wood-a': '유목', 'rock-a': '돌', 'anubias-a': '활착 수초', 'carpet-a': '전경 수초', 'stem-a': '줄기 수초',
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

export function PlacementTools({ session, selected, select }: Props) {
  const counts = new Map<ModelId, number>()
  const labels = new Map<string, string>()
  for (const { id, assetId } of session.placements) {
    const number = (counts.get(assetId) ?? 0) + 1
    counts.set(assetId, number)
    labels.set(id, `${names[assetId]} ${number}`)
  }
  return (
    <div className="placement-tools">
      <select aria-label="배치 선택" value={selected?.id ?? ''} onChange={e => select(e.target.value || null)}>
        <option value="">{labels.size ? '배치 선택' : '배치 없음'}</option>
        {Array.from(labels, ([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
      {selected && <Properties key={selected.id} session={session} item={selected} labels={labels} select={select} />}
    </div>
  )
}

function Properties({ session, item, labels, select }: Omit<Props, 'selected'> & {
  item: Placement, labels: Map<string, string>
}) {
  const [confirming, setConfirming] = useState(false)
  const [limit, setLimit] = useState(false)
  const { id, pose, parentId } = item
  const children = session.placements.filter(child => child.parentId === id)
  const degrees = Math.round(pose.rotationXYZRad[1] * 180 / Math.PI)

  function rotate(direction: number) {
    if (session.rotatePlacement(id, direction * Math.PI / 12)) select(id)
  }
  function scale(delta: number) {
    const value = Math.min(4, Math.max(0.1, (pose.scale * 100 + delta) / 100))
    if (session.scalePlacement(id, value)) select(id)
  }
  function duplicate() {
    const copy = session.duplicatePlacement(id)
    if (copy) select(copy)
    else setLimit(true)
  }
  function remove() {
    if (children.length && !confirming) setConfirming(true)
    else if (session.deletePlacement(id)) select(null)
  }

  return (
    <aside className="placement-panel" aria-label="오브젝트 속성">
      <header>
        <strong>{labels.get(id)}</strong>
        <button type="button" aria-label="선택 해제" onClick={() => select(null)}>×</button>
      </header>
      {confirming ? (
        <>
          <p role="alert">함께 삭제할 수초 {children.length}포기<br />
            {children.map(child => <span key={child.id}>{labels.get(child.id)}</span>)}
          </p>
          <div className="placement-actions">
            <button autoFocus onClick={() => setConfirming(false)}>돌아가기</button>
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
            <button aria-label="배율 감소" disabled={pose.scale <= 0.1} onClick={() => scale(-10)}>−</button>
            <span>{Math.round(pose.scale * 100)}%</span>
            <button aria-label="배율 증가" disabled={pose.scale >= 4} onClick={() => scale(10)}>+</button>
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
