import type { JSX } from 'react'
import { VOYAGES } from '../data/voyages'
import { IconArt, assetUrl } from '../lib/art'

/* ============================================================
   一、顶栏：作品标识 + 页头横幅/宝船 HUD + 进度读数 + 四个入口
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
  onOpenLog,
  motion,
  systemReducedMotion,
  onToggleMotion,
}: {
  stars: number
  starTotal: number
  badges: number
  badgeTotal: number
  animals: number
  animalTotal: number
  sound: boolean
  /** 站内动效是否开启 */
  motion: boolean
  /** 系统是否要求减少动效（决定按钮上要不要给一句解释） */
  systemReducedMotion: boolean
  onToggleMotion: () => void
  onToggleSound: () => void
  onOpenCodex: () => void
  onOpenTimeline: () => void
  onOpenLog: () => void
}): JSX.Element {
  const bannerUrl = assetUrl('hero.banner')

  return (
    <header className="hero hero--bar">
      {bannerUrl && (
        <img
          className="hero__banner"
          src={bannerUrl}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      )}

      <div className="hero__brand">
        <span className="hero__ship" aria-hidden="true">
          <IconArt kind="ship" size={42} decorative />
        </span>
        <div className="hero__id">
          <div className="hero__head">
            <span className="hero__kicker">小小航海家</span>
            <h1>郑和下西洋 <span>七次远航</span></h1>
          </div>
          <p className="hero__meta">1405—1433 · 二十八年 · 七下西洋</p>
        </div>
      </div>

      <div className="hero__side">
        <ul className="stats">
          {/* key 变化 = 重新挂载 = 数值弹跳动画重播一次，让「拿到了」看得见 */}
          <li className="stat">
            <b key={`s${stars}`} className="bump">
              {stars}
            </b>
            <span>/{starTotal}</span>
            <small>星星</small>
          </li>
          <li className="stat">
            <b key={`b${badges}`} className="bump">
              {badges}
            </b>
            <span>/{badgeTotal}</span>
            <small>徽章</small>
          </li>
          <li className="stat">
            <b key={`a${animals}`} className="bump">
              {animals}
            </b>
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
          <button type="button" className="btn btn--soft" onClick={onOpenLog}>
            日志
          </button>
          <button
            type="button"
            className={'sound-btn' + (sound ? '' : ' off')}
            onClick={onToggleSound}
            aria-pressed={sound}
          >
            {sound ? '♪ 音效开' : '♪ 音效关'}
          </button>
          <button
            type="button"
            className={'sound-btn' + (motion ? '' : ' off')}
            onClick={onToggleMotion}
            aria-pressed={motion}
            title={
              systemReducedMotion && !motion
                ? '你的系统开了「减少动效」，所以海浪和动物默认静止。点这里让它们动起来。'
                : motion
                  ? '海浪与海洋动物正在动'
                  : '海浪与海洋动物已静止'
            }
          >
            {motion ? '〜 动效开' : '〜 动效关'}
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
