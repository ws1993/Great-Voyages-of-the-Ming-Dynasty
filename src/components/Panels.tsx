/**
 * 面板层组件：右侧航海档案、趣事卡、动物乘客、动物详情、我的图鉴、年表、地点小知识、提示气泡。
 *
 * 这些组件只负责"把数据摆出来"，进度状态由上层（App）统一保存后传进来，
 * 所以这里全部是纯展示组件，不读 localStorage、不做副作用。
 */

import { ANIMALS, ANIMAL_MAP, VOYAGES, ANIMAL_FIRST_VOYAGE } from '../data/voyages'
import type { Animal, Voyage } from '../data/voyages'
import { port } from '../data/ports'
import { Art, BadgeArt } from '../lib/art'
import type { Progress } from '../lib/hooks'

/* ============================================================
   一、航海档案（右侧主卡）
   ============================================================ */

export function Dossier({
  voyage,
  visited,
  focus,
  onSelectStop,
}: {
  voyage: Voyage
  /** 本次航行已经点开过的港口 id */
  visited: string[]
  /** 当前在地图上选中的港口，列表里会高亮 */
  focus: string | null
  onSelectStop: (id: string) => void
}): JSX.Element {
  return (
    <section className="card">
      <h3>
        <span className="ico">✦</span>这一程的航海档案
      </h3>

      <div className="dossier__top">
        <div className="dossier__num">{voyage.n}</div>
        <div>
          <div className="dossier__title">{voyage.title}</div>
          <div className="dossier__sub">
            {voyage.era} · {voyage.years}
          </div>
        </div>
      </div>

      {/* 出发年份单独拉出来放大，孩子最容易记住的就是这个数 */}
      <div className="dossier__depart">
        <div className="k">出发年份</div>
        <div className="v">{voyage.depart}</div>
        <div className="u">
          {voyage.era}
          <br />
          {voyage.scale}
        </div>
      </div>

      <div className="chips">
        <span className="chip">{voyage.range}</span>
        <span className="chip chip--soft">{voyage.scale}</span>
      </div>

      {/* 站点列表：点一下就飞到地图对应的港口 */}
      <div className="stops">
        {voyage.stops.map((id, i) => {
          const p = port(id)
          const seen = visited.includes(id)
          const cls =
            'stop' + (seen ? ' is-visited' : '') + (focus === id ? ' is-here' : '')
          return (
            <button key={id} type="button" className={cls} onClick={() => onSelectStop(id)}>
              <span className="stop__dot">{seen ? '✓' : i + 1}</span>
              <span className="stop__name">{p.name}</span>
              {focus === id && <span className="stop__now">现在在这里</span>}
              <span className="stop__tag">{p.modern}</span>
            </button>
          )
        })}
      </div>

      <div className="events">
        {voyage.events.map((e, i) => (
          <div className="event" key={i}>
            <b>{i + 1}</b>
            <span>{e}</span>
          </div>
        ))}
      </div>

      <details className="fact">
        <summary>史实档案</summary>
        <p>{voyage.fact}</p>
      </details>
    </section>
  )
}

/* ============================================================
   二、趣事卡
   ============================================================ */

export function StoryCard({ voyage }: { voyage: Voyage }): JSX.Element {
  return (
    <section className="card story">
      <div className="story__head">
        <div className="story__badge">✿</div>
        <div>
          <div className="story__label">趣事时间</div>
          <div className="story__title">{voyage.story.title}</div>
        </div>
      </div>

      {/* 占位插图：正式插画就绪后只换这里的 spec.id */}
      <div className="story__art">
        <Art spec={{ id: 'scene.voyage' + voyage.n, label: '故事图' }} size={72} />
      </div>

      <div className="story__body">{voyage.story.text}</div>
    </section>
  )
}

/* ============================================================
   四、动物详情弹层
   ============================================================ */

export function AnimalSheet({
  animal,
  onClose,
}: {
  animal: Animal | null
  onClose: () => void
}): JSX.Element | null {
  if (!animal) return null

  return (
    <div className="animal-sheet" onClick={onClose} role="presentation">
      <div
        className="animal-sheet__card"
        role="dialog"
        aria-modal="true"
        aria-label={animal.name + ' 的图鉴'}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="animal-sheet__close" aria-label="关闭" onClick={onClose}>
          ✕
        </button>

        <div className="animal-sheet__art">
          <Art
            spec={{
              id: 'animal.' + animal.id,
              figure: animal.figure,
              tone: animal.tone,
              accent: animal.accent,
              label: animal.name.slice(0, 2),
            }}
            size={120}
          />
        </div>

        <div className="animal-sheet__name">
          {animal.name}
          {animal.alias && <span className="animal-sheet__alias">明朝叫它「{animal.alias}」</span>}
        </div>

        <div className="animal-sheet__row">
          <b>长什么样：</b>
          {animal.look}
        </div>
        <div className="animal-sheet__row">
          <b>小知识：</b>
          {animal.story}
        </div>
        <div className="animal-sheet__row">
          <b>从哪儿来：</b>
          {animal.from.join('、')}
        </div>

        <div className="animal-sheet__source">史料依据：{animal.source}</div>
      </div>
    </div>
  )
}

/* ============================================================
   五、我的航海图鉴（徽章 + 动物）
   ============================================================ */

/** 一枚徽章的三个条件：任务完成、问答答对、这一程的站点全部点过 */
function badgeUnlocked(v: Voyage, progress: Progress): boolean {
  const vis = progress.visited[v.n]?.length ?? 0
  return Boolean(progress.taskDone[v.n]) && Boolean(progress.quizDone[v.n]) && vis >= v.stops.length
}

export function Collection({
  progress,
  onOpenAnimal,
}: {
  progress: Progress
  onOpenAnimal: (id: string) => void
}): JSX.Element {
  const badgeCount = VOYAGES.filter((v) => badgeUnlocked(v, progress)).length
  const animalCount = ANIMALS.filter((a) => progress.animals.includes(a.id)).length

  return (
    <section className="section collection">
      <div className="section__head">
        <h2>我的航海图鉴</h2>
      </div>

      <div className="collection__group">
        <div className="collection__grouphead">
          航海徽章
          <span className="collection__count">
            已点亮 {badgeCount}/{VOYAGES.length}
          </span>
        </div>
        <div className="badges">
          {VOYAGES.map((v) => {
            const open = badgeUnlocked(v, progress)
            return (
              <button
                key={v.n}
                type="button"
                className={'ccard ' + (open ? 'is-unlocked' : 'is-locked')}
                aria-label={`第 ${v.n} 次远航徽章 · ${v.badge.name}：${v.badge.desc}`}
              >
                <span className="ccard__art">
                  <BadgeArt icon={v.badge.icon} size={48} />
                </span>
                <span className="ccard__name">{v.badge.name}</span>
                <span className="ccard__desc">{v.badge.desc}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="collection__group">
        <div className="collection__grouphead">
          动物图鉴
          <span className="collection__count">
            已收集 {animalCount}/{ANIMALS.length}
          </span>
        </div>
        <div className="badges">
          {ANIMALS.map((a) => {
            const open = progress.animals.includes(a.id)
            return (
              <button
                key={a.id}
                type="button"
                className={'ccard ' + (open ? 'is-unlocked' : 'is-locked')}
                onClick={() => open && onOpenAnimal(a.id)}
                aria-label={open ? `打开${a.name}的图鉴` : `${a.name}还没收集到`}
              >
                <span className="ccard__art">
                  <Art
                    spec={{
                      id: 'animal.' + a.id,
                      figure: a.figure,
                      tone: a.tone,
                      accent: a.accent,
                      label: a.name.slice(0, 2),
                    }}
                    size={44}
                  />
                </span>
                <span className="ccard__name">{open ? a.name : '？？？'}</span>
                <span className="ccard__desc">
                  {open ? '已收进图鉴' : `第 ${ANIMAL_FIRST_VOYAGE[a.id] ?? 1} 次航行才能遇到`}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ============================================================
   六、七次远航年表
   ============================================================ */

/** 长句截断，表格里只放最前面一小段 */
function brief(text: string, max = 30): string {
  return text.length > max ? text.slice(0, max) + '…' : text
}

export function Timeline({ current }: { current: number }): JSX.Element {
  return (
    <section className="section timeline">
      <div className="section__head">
        <h2>七次远航年表 · 史实对照</h2>
      </div>

      <div className="table-wrap">
        <table className="timeline-table">
          <thead>
            <tr>
              <th>航次</th>
              <th>年号 · 公元</th>
              <th>主要到达地区</th>
              <th>关键事件</th>
              <th>带回的动物</th>
            </tr>
          </thead>
          <tbody>
            {VOYAGES.map((v) => (
              <tr key={v.n} className={v.n === current ? 'is-current' : undefined}>
                <td>
                  <b>第 {v.n} 次</b>
                </td>
                <td>
                  {v.era}
                  <br />
                  {v.years}
                </td>
                <td>{v.range}</td>
                <td>{brief(v.events[0] ?? '')}</td>
                <td>
                  <span className="table-animals">
                    {v.animals.map((a) => (
                      <span className="table-animal" key={a.id}>
                        {ANIMAL_MAP[a.id].name}
                      </span>
                    ))}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/* ============================================================
   七、地点小知识条
   ============================================================ */

export function PortNote({ text }: { text: string }): JSX.Element {
  return (
    <div className="port-note">
      <div className="pn-ico">✦</div>
      <div>
        <b>地点小知识：</b>
        <span>{text}</span>
      </div>
    </div>
  )
}

/* ============================================================
   八、提示气泡
   ============================================================ */

export function Toast({ message }: { message: string | null }): JSX.Element {
  return (
    <div className={'toast' + (message ? ' show' : '')} role="status" aria-live="polite">
      {message}
    </div>
  )
}