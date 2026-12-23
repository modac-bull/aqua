import { useState } from 'react'
import type { AquariumSession } from '../application/session'

type Props = { session: AquariumSession, id?: string, select(id: string): void, close(): void }

export function FishPanel({ session, id, select, close }: Props) {
  const { catalog, fish } = session
  const species = [...catalog.values()].filter(model => model.kind === 'fish' && model.url !== null)
  const [speciesId, setSpeciesId] = useState(species[0]?.id)
  const [quantity, setQuantity] = useState('1')
  const count = Number(quantity)
  const remaining = session.swim.capacity - fish.length
  const valid = Number.isInteger(count) && count > 0 && count <= remaining
  const current = fish.find(item => item.id === id)

  function add() {
    if (session.addFish(speciesId, count)) {
      select(session.fish[fish.length].id)
      setQuantity('1')
    }
  }

  return (
    <aside className="placement-panel fish-panel" aria-label="물고기 편집">
      <header>
        <strong aria-live="polite">물고기 {fish.length}마리</strong>
        <button aria-label="물고기 편집 닫기" onClick={close}>×</button>
      </header>
      <label>어종
        <select value={speciesId} onChange={e => setSpeciesId(species[e.target.selectedIndex].id)}>
          {species.map(model => <option key={model.id} value={model.id}>{model.name}</option>)}
        </select>
      </label>
      <div className="fish-quantity">
        <label>추가 수량
          <input type="number" min={1} max={remaining} value={quantity} disabled={!remaining}
            onChange={e => setQuantity(e.target.value)} />
        </label>
        <button disabled={!valid || !session.layoutCheck?.ok || !speciesId} onClick={add}>추가</button>
      </div>
      {!valid && <p role="status">{remaining ? `1~${remaining} 사이의 정수를 입력하세요.` : '추가 한도에 도달했습니다.'}</p>}
      {fish.length > 0 && (
        <label className="fish-choice">개체 선택
          <select value={current?.id ?? ''} onChange={e => select(e.target.value)}>
            {!current && <option disabled value="">선택하세요</option>}
            {fish.map(item => (
              <option key={item.id} value={item.id}>
                {species.find(model => model.id === item.speciesId)?.name} · {item.id}
              </option>
            ))}
          </select>
        </label>
      )}
      {current && (
        <>
          <dl>
            <div><dt>나이</dt><dd>{Math.floor(current.ageSec / 86400)}일</dd></div>
            <div><dt>포만감</dt><dd>{Math.round(current.satiety * 100)}%</dd></div>
            <div><dt>스트레스</dt><dd>{Math.round(current.stress * 100)}%</dd></div>
          </dl>
          <button className="remove" onClick={() => {
            if (session.deleteFish(current.id)) select(current.id)
          }}>개체 삭제</button>
        </>
      )}
    </aside>
  )
}
