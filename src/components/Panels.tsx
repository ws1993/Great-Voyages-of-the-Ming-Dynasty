/**
 * 面板层组件：右侧航海档案、趣事卡、动物详情、我的图鉴、年表、航海日志、地点小知识、提示气泡。
 *
 * 这些组件只负责「把数据摆出来」，进度状态由上层（App）统一保存后传进来，
 * 所以这里全部是纯展示组件，不读 localStorage、不做副作用。
 */

import { useState } from 'react'
import type { JSX } from 'react'
import { ANIMALS, ANIMAL_MAP, VOYAGES, ANIMAL_FIRST_VOYAGE } from '../data/voyages'
import type { Animal, Voyage } from '../data/voyages'
import { port } from '../data/ports'
import { Art, BadgeArt, IconArt, SceneArt } from '../lib/art'
import { badgeState, countBadges, nextCondition } from '../lib/badges'
import type { BadgeState } from '../lib/badges'
import type { LogEntry, Progress } from '../lib/hooks'

/* ============================================================
   一、航海档案（右侧主卡）
   ============================================================ */

export function Dossier({
  voyage,
  visited,
  focus,
  unlockedAnimals,
  onSelectStop,
  onSelectAnimal,
}: {
  voyage: Voyage
  /** 本次航行已经点开过的港口 id */
  visited: string[]
  /** 当前在地图上选中的港口，列表里会高亮 */
  focus: string | null
  /** 已解锁图鉴的动物 id 列表 */
  unlockedAnimals: string[]
  onSelectStop: (id: string) => void
  onSelectAnimal: (id: string, unlocked: boolean) => void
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

      {/* 本程动物与史料证据强度（如实区分史载本程 vs 同期来华） */}
      {voyage.animals.length > 0 && (
        <div className="dossier-animals" aria-label="本程动物与史料记载">
          <div className="dossier-animals__head">
            <b>远道动物</b>
            <span>点完航线可收入图鉴</span>
          </div>
          <div className="dossier-animals__list">
            {voyage.animals.map((va) => {
              const info = ANIMAL_MAP[va.id]
              if (!info) return null
              const open = unlockedAnimals.includes(va.id)
              const isRecord = va.confidence === 'record'
              return (
                <button
                  key={va.id}
                  type="button"
                  className={'da-item' + (open ? ' is-unlocked' : ' is-locked')}
                  onClick={() => onSelectAnimal(va.id, open)}
                  aria-label={`${info.name}${info.alias ? `（明代称${info.alias}）` : ''}，${isRecord ? '史书明确记本程进贡' : '该时期来华方物'}：${va.note}`}
                >
                  <span className="da-item__art">
                    <Art
                      spec={{
                        id: 'animal.' + info.id,
                        figure: info.figure,
                        tone: info.tone,
                        accent: info.accent,
                        label: info.name.slice(0, 2),
                      }}
                      size={38}
                    />
                  </span>
                  <span className="da-item__body">
                    <span className="da-item__top">
                      <b>{info.name}</b>
                      {info.alias && <em>「{info.alias}」</em>}
                      <i className={'conf-tag ' + (isRecord ? 'conf-tag--record' : 'conf-tag--period')}>
                        {isRecord ? '史载本程' : '同期来华'}
                      </i>
                    </span>
                    <small className="da-item__note">{va.note}</small>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <details className="fact">
        <summary>史实档案</summary>
        <p>{voyage.fact}</p>
      </details>
    </section>
  )
}

/* ============================================================
   二、趣事卡（顶部 3:2 宽幅场景插画）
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

      <div className="story__art">
        <SceneArt voyageN={voyage.n} title={voyage.story.title} className="story__img" />
      </div>

      <div className="story__body">{voyage.story.text}</div>
    </section>
  )
}

/* ============================================================
   三、动物详情弹层
   ============================================================ */

function SoundWaveIcon({ playing }: { playing: boolean }): JSX.Element {
  if (playing) {
    return (
      <span className="sound-wave" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    )
  }
  return (
    <svg className="sound-ico" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
      <path
        d="M3 7.5h3.2L10.5 4v12l-4.3-3.5H3z"
        fill="currentColor"
      />
      <path
        d="M13.3 7.2a4 4 0 0 1 0 5.6M15.6 5a7 7 0 0 1 0 10"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function AnimalSheet({
  animal,
  voyageNote,
  playingId,
  onToggleSound,
  onClose,
}: {
  animal: Animal | null
  voyageNote?: string | null
  playingId: string | null
  onToggleSound: (id: string) => void
  onClose: () => void
}): JSX.Element | null {
  if (!animal) return null
  const isPlaying = playingId === animal.id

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

        <button
          type="button"
          className={'animal-sheet__art' + (isPlaying ? ' is-playing' : '')}
          onClick={() => onToggleSound(animal.id)}
          aria-label={isPlaying ? `停止播放${animal.name}的叫声` : `播放${animal.name}的叫声`}
          aria-pressed={isPlaying}
        >
          <Art
            spec={{
              id: 'animal.' + animal.id,
              figure: animal.figure,
              tone: animal.tone,
              accent: animal.accent,
              label: animal.name.slice(0, 2),
            }}
            size={132}
          />
        </button>

        <div className="animal-sheet__header">
          <div className="animal-sheet__name">
            {animal.name}
            {animal.alias && <span className="animal-sheet__alias">明朝叫它「{animal.alias}」</span>}
          </div>
          <button
            type="button"
            className={'animal-sound-btn' + (isPlaying ? ' is-playing' : '')}
            onClick={() => onToggleSound(animal.id)}
            aria-pressed={isPlaying}
          >
            <SoundWaveIcon playing={isPlaying} />
            <span>{isPlaying ? '正在叫… 点一下停' : '听听叫声'}</span>
          </button>
        </div>

        {voyageNote && (
          <div className="animal-sheet__row">
            <b>本程见闻：</b>
            {voyageNote}
          </div>
        )}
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
   四之一、徽章详情弹层
   —— 点图鉴里的徽章卡片就打开这里：亮没亮、哪一步还差、下一步去哪儿，
      以及「拿到手的时间」，一次说清。跟动物详情用同一套弹层骨架。
   ============================================================ */

export function BadgeSheet({
  state,
  onClose,
  onGo,
}: {
  state: BadgeState | null
  onClose: () => void
  /** 没点亮时给一个出口：按缺的那一步，直接去做（走航线 / 玩任务 / 答题） */
  onGo: (kind: 'route' | 'task' | 'quiz') => void
}): JSX.Element | null {
  if (!state) return null
  const { voyage, earned, conditions, earnedAt } = state
  const next = nextCondition(state)
  const routeDone = conditions.find((c) => c.key === 'route')?.done ?? false

  return (
    <div className="animal-sheet badge-sheet" onClick={onClose} role="presentation">
      <div
        className="animal-sheet__card"
        role="dialog"
        aria-modal="true"
        aria-label={`第 ${voyage.n} 次远航徽章 · ${voyage.badge.name}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="animal-sheet__close" aria-label="关闭" onClick={onClose}>
          ✕
        </button>

        <div className={'badge-sheet__art' + (earned ? ' is-lit' : ' is-dark')}>
          <BadgeArt icon={voyage.badge.icon} size={116} />
        </div>

        <div className="animal-sheet__header">
          <div className="animal-sheet__name">
            {voyage.badge.name}
            <span className={'badge-sheet__state' + (earned ? ' is-lit' : '')}>
              {earned ? '✓ 已点亮' : '未点亮'}
            </span>
          </div>
        </div>

        <div className="animal-sheet__row">
          <b>属于：</b>第 {voyage.n} 次远航 · {voyage.title}
          <br />
          {voyage.era}（{voyage.years}）
        </div>
        <div className="animal-sheet__row">
          <b>章面：</b>
          {voyage.badge.desc}
        </div>
        <div className="animal-sheet__row">
          <b>航线：</b>
          {voyage.range} · 共 {voyage.stops.length} 站
        </div>

        <ol className="badge-sheet__conds">
          {conditions.map((c) => (
            <li key={c.key} className={'badge-cond' + (c.done ? ' is-done' : '')}>
              <span className="badge-cond__mark" aria-hidden="true">
                {c.done ? '✓' : '○'}
              </span>
              <span className="badge-cond__body">
                <b>{c.label}</b>
                <small>{c.hint}</small>
              </span>
            </li>
          ))}
        </ol>

        <div className="animal-sheet__source">
          {earned
            ? earnedAt
              ? `点亮时间：${formatTime(earnedAt)}`
              : '已经点亮（这枚是早先拿到的，那时还没有记时间）'
            : next
              ? `还没点亮：先完成「${next.label}」`
              : '三项条件都齐了，马上就会点亮'}
        </div>

        <div className="badge-sheet__foot">
          {earned ? (
            <button type="button" className="btn btn--go btn--block" onClick={onClose}>
              收好啦
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn--go btn--block"
                onClick={() => onGo(next ? next.key : 'route')}
              >
                {next && next.key === 'route'
                  ? routeDone
                    ? '回航海图看看'
                    : '去地图上走航线'
                  : next && next.key === 'task'
                    ? `去玩「${voyage.task.title}」`
                    : '去答题'}
              </button>
              <button type="button" className="btn btn--ghost btn--block" onClick={onClose}>
                先看看别的
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ============================================================
   四、我的航海图鉴（徽章 + 动物）
   ============================================================ */

export function Collection({
  progress,
  playingAnimalId,
  onOpenAnimal,
  onToggleAnimalSound,
  onOpenBadge,
  onResetAll,
}: {
  progress: Progress
  playingAnimalId: string | null
  onOpenAnimal: (id: string) => void
  onToggleAnimalSound: (id: string) => void
  /** 点徽章卡片 → 打开这枚徽章的详情（未点亮时告诉玩家还差什么） */
  onOpenBadge: (voyageN: number) => void
  /** 清空全部进度与图鉴（App 里连带把船位、弹层、动物详情一起复位） */
  onResetAll: () => void
}): JSX.Element {
  /** 重置走两段式：先点「重置全部进度」，再点「确定清空」，孩子误触一下不会直接没了 */
  const [confirmReset, setConfirmReset] = useState(false)
  // 徽章是否点亮只认 lib/badges.ts 一份判定：顶栏、图鉴、详情、日志补记口径一致
  const badgeCount = countBadges(progress)

  const animalCount = ANIMALS.filter((a) => progress.animals.includes(a.id)).length
  /** 一点进度都没有就把按钮置灰：不给出「点了也没变化」的假动作 */
  const hasProgress =
    badgeCount > 0 ||
    animalCount > 0 ||
    progress.log.length > 0 ||
    Object.keys(progress.visited).some((k) => (progress.visited[Number(k)] ?? []).length > 0)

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
            const state = badgeState(v, progress)
            const open = state.earned
            return (
              <button
                key={v.n}
                type="button"
                className={'ccard ' + (open ? 'is-unlocked' : 'is-locked')}
                onClick={() => onOpenBadge(v.n)}
                aria-label={
                  open
                    ? `第 ${v.n} 次远航徽章 · ${v.badge.name}：已点亮，点开看详情`
                    : `第 ${v.n} 次远航徽章 · ${v.badge.name}：还没点亮，点开看还差什么`
                }
              >
                <span className="ccard__art">
                  <BadgeArt icon={v.badge.icon} size={50} />
                  {/* 点亮标记：光靠灰度和金边，孩子不容易看出「这枚拿到了」，再加一枚角标 */}
                  {open && (
                    <span className="ccard__lit" aria-hidden="true">
                      ✓
                    </span>
                  )}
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
          {animalCount > 0 && <span className="collection__hint">点喇叭听叫声</span>}
        </div>
        <div className="badges">
          {ANIMALS.map((a) => {
            const open = progress.animals.includes(a.id)
            const isPlaying = playingAnimalId === a.id
            return (
              <div key={a.id} className="ccard-wrap">
                <button
                  type="button"
                  className={
                    'ccard ' + (open ? 'is-unlocked' : 'is-locked') + (isPlaying ? ' is-playing' : '')
                  }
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
                      size={48}
                    />
                  </span>
                  <span className="ccard__name">{open ? a.name : '？？？'}</span>
                  <span className="ccard__desc">
                    {open ? '已收进图鉴' : `第 ${ANIMAL_FIRST_VOYAGE[a.id] ?? 1} 次航行才能遇到`}
                  </span>
                </button>
                {open && (
                  <button
                    type="button"
                    className={'ccard__sound' + (isPlaying ? ' is-playing' : '')}
                    onClick={() => onToggleAnimalSound(a.id)}
                    aria-label={isPlaying ? `停止播放${a.name}的叫声` : `听${a.name}的叫声`}
                    aria-pressed={isPlaying}
                    title={isPlaying ? '点一下停止' : '听叫声（约 5 秒）'}
                  >
                    <SoundWaveIcon playing={isPlaying} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* 重置进度：放在图鉴最底部，两段式确认，默认只有一枚虚线按钮 */}
      <div className="collection__reset">
        <div className="collection__resettext">
          <b>重新开始</b>
          <span>
            {hasProgress
              ? `会清空七次远航的星星、徽章（${badgeCount}/${VOYAGES.length}）、动物图鉴（${animalCount}/${ANIMALS.length}）和航海日志，回到第 1 次远航。音效设置保留。`
              : '还没有可以清空的进度，先去航海图上点开闪动的港口吧。'}
          </span>
        </div>
        {confirmReset && hasProgress ? (
          <div className="collection__resetbtns">
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => {
                setConfirmReset(false)
                onResetAll()
              }}
            >
              确定清空
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmReset(false)}>
              先不清
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn--ghost"
            disabled={!hasProgress}
            onClick={() => setConfirmReset(true)}
          >
            重置全部进度
          </button>
        )}
      </div>
    </section>
  )
}

/* ============================================================
   五、七次远航年表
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
              <th>相关动物记载</th>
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
                    {v.animals.map((a) => {
                      const isRecord = a.confidence === 'record'
                      return (
                        <span
                          className={'table-animal' + (isRecord ? ' is-record' : ' is-period')}
                          key={a.id}
                          title={isRecord ? '史书明确记载本程进贡或带回' : '史书载该时期来华，未单列航次'}
                        >
                          {ANIMAL_MAP[a.id].name}
                        </span>
                      )
                    })}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="timeline__note">
        注：实线黄底标签为史书明确记载该次进贡/带回；虚线白底标签为永乐、宣德年间来华方物（未单列航次）。
      </p>
    </section>
  )
}

/* ============================================================
   六、地点小知识条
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
   七、提示气泡
   ============================================================ */

export function Toast({ message }: { message: string | null }): JSX.Element {
  return (
    <div className={'toast' + (message ? ' show' : '')} role="status" aria-live="polite">
      {message}
    </div>
  )
}

/* ============================================================
   八、航海日志：本地存下来的历史记录
   ============================================================ */

/** 把时间戳格式化成「6月1日 15:04」，给孩子看的短格式 */
function formatTime(ts: number): string {
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 一条记录翻译成孩子能读懂的一句话 */
function describe(entry: LogEntry): { icon: string; text: string } {
  const n = entry.voyage
  const cn = n ? ['一', '二', '三', '四', '五', '六', '七'][n - 1] ?? String(n) : ''
  switch (entry.kind) {
    case 'route':
      return { icon: '⛵', text: `第${cn}次航行 · 航线走完` }
    case 'task':
      return { icon: '🎯', text: `第${cn}次航行 · 任务通关` }
    case 'quiz':
      return { icon: '❓', text: `第${cn}次航行 · 问答答对` }
    case 'badge':
      return { icon: '🏅', text: `第${cn}次航行 · 点亮徽章` }
    case 'animal': {
      const animal = entry.animal ? ANIMAL_MAP[entry.animal] : undefined
      return { icon: '🐾', text: `${animal ? animal.name : '动物'} 加入图鉴` }
    }
    default:
      return { icon: '·', text: '记录' }
  }
}

export function LogList({ log }: { log: LogEntry[] }): JSX.Element {
  if (log.length === 0) {
    return (
      <section className="section logbook">
        <div className="section__head">
          <h2>航海日志</h2>
        </div>
        <p className="logbook__empty">还没有记录。走完一段航线、通关一个任务，这里就会留下脚印。</p>
      </section>
    )
  }

  return (
    <section className="section logbook">
      <div className="section__head">
        <h2>航海日志</h2>
        <span className="collection__count">共 {log.length} 条</span>
      </div>
      <ol className="loglist">
        {log.map((entry, i) => {
          const d = describe(entry)
          return (
            <li className="logitem" key={`${entry.ts}-${entry.kind}-${i}`}>
              <span className="logitem__icon" aria-hidden="true">
                {d.icon}
              </span>
              <span className="logitem__text">{d.text}</span>
              <time className="logitem__time" dateTime={new Date(entry.ts).toISOString()}>
                {formatTime(entry.ts)}
              </time>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
/* ============================================================
   九、关于本站：原来铺在页脚的两行史料说明 + 玩法与存档说明
   —— 页脚常驻两行会一直吃掉版面高度，改成点开才看的弹层。
   ============================================================ */

export function AboutSheet(): JSX.Element {
  return (
    <section className="section about">
      <div className="section__head">
        <h2>关于这个作品</h2>
      </div>

      <p className="about__intro">
        这是一个给 5–9 岁孩子看的互动历史小游戏：跟着郑和爷爷出海七次，在卡通航海图上点开航线、
        玩小游戏、收集航海徽章，认识长颈鹿（麒麟）、狮子、斑马这些远道而来的动物朋友。
      </p>

      <div className="about__block">
        <h3>
          <span className="ico" aria-hidden="true">
            <IconArt kind="compass" size={16} decorative />
          </span>
          地图与年表
        </h3>
        <ul className="about__list">
          <li>卡通示意地图，不画现代国界，非真实比例；地名用明代称谓，括号内为今地。</li>
          <li>个别航次的起讫月份学界有异说，本作采用通行年表。</li>
          <li>地图上的位置为可读性做过调整，用于讲「大致往哪走」，不能当历史地图引用。</li>
        </ul>
      </div>

      <div className="about__block">
        <h3>
          <span className="ico" aria-hidden="true">
            <IconArt kind="ship" size={16} decorative />
          </span>
          怎么玩
        </h3>
        <ul className="about__list">
          <li>先在航海图上点闪动的港口，把这一程的站点一一点过。</li>
          <li>航线走完再做本程任务与知识小问答，三星齐即点亮一枚徽章。</li>
          <li>航次随时可换：点顶栏「航次」按钮，或按键盘 <kbd>V</kbd> 呼出航次选择。</li>
        </ul>
      </div>

      <div className="about__block">
        <h3>
          <span className="ico" aria-hidden="true">
            <IconArt kind="depot" size={16} decorative />
          </span>
          记录与存档
        </h3>
        <ul className="about__list">
          <li>进度只存在孩子这台设备的浏览器里，不上传、不需要登录、没有服务器。</li>
          <li>换设备、换浏览器或清浏览器数据都会从零开始——这是不做账号体系的直接代价。</li>
          <li>顶栏「日志」可查看走过的每一步；「年表」可对照七次远航的史实。</li>
          <li>
            想从头再玩一遍：打开顶栏「图鉴」，拉到最下面点「重置全部进度」，
            星星、徽章、动物图鉴与日志会一起清空（音效开关保留）。
          </li>
        </ul>
      </div>
    </section>
  )
}
