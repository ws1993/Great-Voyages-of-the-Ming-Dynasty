import type { JSX } from 'react'
import { VOYAGES } from '../data/voyages'

/* ============================================================
   一、顶栏：作品标识 + 进度读数 + 三个入口（图鉴 / 年表 / 音效）
   ============================================================ */

export function TopBar({
  stars,
  starTotal,
  badges,
  badgeTotal,
  animals,
  animalTotal,
  sound,
  onToggleSound,
  onOpenCodex,
  onOpenTimeline,
}: {
  stars: number
  starTotal: number
  badges: number
  badgeTotal: number
  animals: number
  animalTotal: number
  sound: boolean
  onToggleSound: () => void
  onOpenCodex: () => void
  onOpenTimeline: () => void
}): JSX.Element {
  return (
    <header className="hero hero--bar">
      <div className="hero__id">
        <span className="hero__kicker">小小航海家</span>
        <h1>
          郑和下西洋 <span>七次远航</span>
        </h1>
        <p className="hero__meta">1405—1433 · 二十八年 · 七下西洋</p>
      </div>

      <div className="hero__side">
        <ul className="stats">
          <li className="stat">
            <b>{stars}</b>
            <span>/{starTotal}</span>
            <small>星星</small>
          </li>
          <li className="stat">
            <b>{badges}</b>
            <span>/{badgeTotal}</span>
            <small>徽章</small>
          </li>
          <li className="stat">
            <b>{animals}</b>
            <span>/{animalTotal}</span>
            <small>动物</small>
          </li>
        </ul>
        <div className="hero__actions">
          <button type="button" className="btn btn--soft" onClick={onOpenCodex}>
            图鉴
          </button>
          <button type="button" className="btn btn--soft" onClick={onOpenTimeline}>
            年表
          </button>
          <button
            type="button"
            className={'sound-btn' + (sound ? '' : ' off')}
            onClick={onToggleSound}
            aria-pressed={sound}
          >
            {sound ? '♪ 音效开' : '♪ 音效关'}
          </button>
        </div>
      </div>
    </header>
  )
}

/* ============================================================
   二、航次选择条
   ============================================================ */

export function VoyageTabs({
  current,
  onSelect,
  done,
}: {
  current: number
  onSelect: (n: number) => void
  done: Record<number, boolean>
}): JSX.Element {
  return (
    <div className="voyage-bar">
      <h2>选择航次</h2>
      <div className="vbtns">
        {VOYAGES.map((v) => {
          const isOn = v.n === current
          const isDone = !!done[v.n]
          return (
            <button
              key={v.n}
              type="button"
              className={'vbtn' + (isOn ? ' on' : '') + (isDone ? ' done' : '')}
              data-n={v.n}
              aria-current={isOn}
              onClick={() => onSelect(v.n)}
            >
              <span className="vn">第{v.n}次</span>
              <span className="vy">{v.years}</span>
              <span className="badge-dot">★</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ============================================================
   三、页脚：地图与年表的必要说明（史料层面，不是玩法说明）
   ============================================================ */

export function SiteFooter(): JSX.Element {
  return (
    <footer className="site-footer">
      卡通示意地图，不画现代国界，非真实比例；地名用明代称谓，括号内为今地。
      <br />
      个别航次的起讫月份学界有异说，本作采用通行年表。
    </footer>
  )
}