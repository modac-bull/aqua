import { Component } from 'react'
import type { WebGLRenderer } from 'three'
import { watchPageVisibility } from './pageVisibility'
import { createRenderWindow } from './renderWindow'

export class RenderStats extends Component {
  private samples = createRenderWindow(performance.now())
  private last = { total: 0, calls: 0, triangles: 0, textures: 0, geometries: 0 }
  private timer?: number
  private unwatch?: () => void
  state = { ...this.last, ...this.samples.sample(performance.now()) }

  record(renderer: WebGLRenderer) {
    this.samples.record(performance.now())
    const { render, memory } = renderer.info
    this.last.total = render.frame
    this.last.calls = render.calls
    this.last.triangles = render.triangles
    this.last.textures = memory.textures
    this.last.geometries = memory.geometries
  }

  componentDidMount() {
    const refresh = () => this.setState({ ...this.last, ...this.samples.sample(performance.now()) })
    this.unwatch = watchPageVisibility(visible => {
      this.samples.setVisible(visible, performance.now())
      window.clearInterval(this.timer)
      refresh()
      if (visible) this.timer = window.setInterval(refresh, 1000)
    })
  }

  componentWillUnmount() {
    window.clearInterval(this.timer)
    this.unwatch?.()
  }

  render() {
    const { total, frames, hiddenFrames, activeMs, hiddenMs, p95Ms, calls, triangles, textures, geometries } = this.state
    return (
      <aside className="render-stats" aria-label="렌더 통계">
        <header>누적 렌더 <span><output aria-live="off">{total}</output>회</span></header>
        <h2>최근 {((activeMs + hiddenMs) / 1000).toFixed(1)}초</h2>
        <dl>
          <dt>활성 {(activeMs / 1000).toFixed(1)}초</dt><dd>{frames}회</dd>
          <dt>숨김 {(hiddenMs / 1000).toFixed(1)}초</dt><dd>{hiddenFrames}회</dd>
          <dt>활성 평균</dt><dd>{activeMs > 0 ? (frames * 1000 / activeMs).toFixed(1) : '—'} FPS</dd>
          <dt>간격 p95</dt><dd>{p95Ms?.toFixed(1) ?? '—'} ms</dd>
        </dl>
        <h2>마지막 렌더</h2>
        <dl>
          <dt>그리기 호출</dt><dd>{calls}회</dd>
          <dt>삼각형</dt><dd>{triangles.toLocaleString('ko-KR')}개</dd>
          <dt>텍스처</dt><dd>{textures}개</dd>
          <dt>지오메트리</dt><dd>{geometries}개</dd>
        </dl>
      </aside>
    )
  }
}
