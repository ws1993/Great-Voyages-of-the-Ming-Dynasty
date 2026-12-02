/**
 * 游戏层组件：航海任务（装船 / 季风罗盘 / 配配对 / 找一找 / 抢收）+ 知识小问答。
 *
 * 状态约定：
 * - 已通关与否由上层传入的 done 决定（进度保存在上层），组件内部只保存「这一次点了几件」之类的临时状态；
 * - 每个小游戏都用 key=<航次-玩法> 挂载，切换航次时整体重新挂载，内部状态自然清空，
 *   不会把上一程的进度串到下一程（CollectGame 里另外用 useEffect 兜了一层并负责清定时器）；
 * - onDone() 每个小游戏只触发一次（fired ref 守门），避免重复加星。
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { JSX } from 'react'
import { ANIMAL_MAP } from '../data/voyages'
import type { Voyage } from '../data/voyages'
import { Art, CargoArt, GemArt, IconArt, assetUrl } from '../lib/art'
import type { CargoKind, NauticalIconKind } from '../lib/art'

/** 音效回调：ok 答对 / bad 答错 / gem 捡到小东西 / win 通关 */
export type SoundFn = (kind: 'ok' | 'bad' | 'gem' | 'win') => void

/** 五个小游戏共用的入参 */
interface GameProps {
  voyage: Voyage
  done: boolean
  sound: SoundFn
  notify: (msg: string) => void
  onDone: () => void
}

/* ============================================================
   任务卡外壳
   ============================================================ */

export function TaskCard({
  voyage,
  done,
  seekDone,
  sound,
  notify,
  onDone,
}: {
  voyage: Voyage
  done: boolean
  seekDone: boolean
  sound: SoundFn
  notify: (msg: string) => void
  onDone: () => void
}): JSX.Element {
  const task = voyage.task

  return (
    <section className="card">
      <h3>
        <span className="ico">✦</span>航海任务
      </h3>

      <div className="task-head">
        <div className="task-title">{task.title}</div>
        <div className={'task-state' + (done ? ' ok' : '')}>{done ? '已通关' : '待完成'}</div>
      </div>

      <p className="task-desc">{task.desc}</p>

      <GameBody
        voyage={voyage}
        done={done}
        seekDone={seekDone}
        sound={sound}
        notify={notify}
        onDone={onDone}
      />

      {done && <div className="reward-strip">★ {task.praise}</div>}
    </section>
  )
}

/** 按 task.kind 分发小游戏；key 保证换航次就重挂载 */
function GameBody({
  voyage,
  done,
  seekDone,
  sound,
  notify,
  onDone,
}: GameProps & { seekDone: boolean }): JSX.Element {
  const k = voyage.n + '-' + voyage.task.kind

  switch (voyage.task.kind) {
    case 'cargo':
      return <CargoGame key={k} voyage={voyage} done={done} sound={sound} notify={notify} onDone={onDone} />
    case 'compass':
      return <CompassGame key={k} voyage={voyage} done={done} sound={sound} notify={notify} onDone={onDone} />
    case 'match':
      return <MatchGame key={k} voyage={voyage} done={done} sound={sound} notify={notify} onDone={onDone} />
    case 'collect':
      return <CollectGame key={k} voyage={voyage} done={done} sound={sound} notify={notify} onDone={onDone} />
    case 'seek':
      return <SeekGame seekDone={seekDone} />
    default:
      return <SeekGame seekDone={seekDone} />
  }
}

/* ============================================================
   一、装船大挑战
   ============================================================ */

interface CargoItem {
  kind: CargoKind
  name: string
  ok: boolean
}

/** 正确 4 件（明代船队真会带的）+ 干扰 4 件（穿越来的） */
const CARGO_ITEMS: CargoItem[] = [
  { kind: 'porcelain', name: '青花瓷', ok: true },
  { kind: 'silk', name: '丝绸', ok: true },
  { kind: 'tea', name: '茶叶', ok: true },
  { kind: 'iron', name: '铁器', ok: true },
  { kind: 'phone', name: '手机', ok: false },
  { kind: 'burger', name: '汉堡', ok: false },
  { kind: 'car', name: '汽车', ok: false },
  { kind: 'plane', name: '飞机', ok: false },
]

const CARGO_TARGET = CARGO_ITEMS.filter((it) => it.ok).length

function CargoGame({ done, sound, notify, onDone }: GameProps): JSX.Element {
  const [picked, setPicked] = useState<string[]>([])
  const [bad, setBad] = useState<string | null>(null)
  const fired = useRef(false)
  const timers = useRef<number[]>([])

  // 卸载时清掉「错误高亮」的延时器，避免对已卸载组件 setState
  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t))
      timers.current = []
    },
    [],
  )

  const pick = (item: CargoItem) => {
    if (done || picked.includes(item.kind)) return

    if (!item.ok) {
      setBad(item.kind)
      sound('bad')
      notify('这个东西这个年代还没有哦，再想想')
      const t = window.setTimeout(() => {
        setBad((cur) => (cur === item.kind ? null : cur))
      }, 300)
      timers.current.push(t)
      return
    }

    const next = [...picked, item.kind]
    setPicked(next)
    sound('gem')
    if (next.length >= CARGO_TARGET && !fired.current) {
      fired.current = true
      sound('win')
      onDone()
    }
  }

  return (
    <div className="cargo-grid">
      {CARGO_ITEMS.map((item) => {
        const good = item.ok && (done || picked.includes(item.kind))
        const cls =
          'cargo' + (good ? ' good' : '') + (bad === item.kind ? ' bad' : '') + (done ? ' done' : '')
        return (
          <button
            key={item.kind}
            type="button"
            className={cls}
            disabled={done}
            onClick={() => pick(item)}
            aria-label={item.name}
          >
            <CargoArt kind={item.kind} size={46} />
            <span className="cn">{item.name}</span>
          </button>
        )
      })}
    </div>
  )
}

/* ============================================================
   二、季风罗盘（中心盘优先采用 icon.compass）
   ============================================================ */

const DIRS: { name: string; deg: number }[] = [
  { name: '北', deg: 0 },
  { name: '东北', deg: 45 },
  { name: '东', deg: 90 },
  { name: '东南', deg: 135 },
  { name: '南', deg: 180 },
  { name: '西南', deg: 225 },
  { name: '西', deg: 270 },
  { name: '西北', deg: 315 },
]

/** 冬天吹东北季风，正好把船送向西南的西洋 */
const COMPASS_ANSWER = '东北'

function CompassGame({ done, sound, notify, onDone }: GameProps): JSX.Element {
  const [ok, setOk] = useState(false)
  const fired = useRef(false)
  const compassUrl = assetUrl('icon.compass')

  const choose = (name: string) => {
    if (done || ok) return
    if (name === COMPASS_ANSWER) {
      setOk(true)
      sound('ok')
      if (!fired.current) {
        fired.current = true
        onDone()
      }
      return
    }
    sound('bad')
    notify('再想想：船要往南边、西边走，风得从哪边吹来？')
  }

  const solved = done || ok

  return (
    <div className="compass-wrap">
      <svg className="compass-game" viewBox="0 0 220 220" role="group" aria-label="季风罗盘">
        {/* 外圈纸色 + 内圈浅海蓝 */}
        <circle cx="110" cy="110" r="103" fill="#FFF6E2" stroke="#5A402C" strokeWidth="5" />
        <circle cx="110" cy="110" r="84" fill="#A6EBF5" stroke="#5A402C" strokeWidth="3" />

        {compassUrl ? (
          <image
            href={compassUrl}
            x="48"
            y="48"
            width="124"
            height="124"
            preserveAspectRatio="xMidYMid meet"
          />
        ) : (
          <g>
            <path
              d="M110 34 L118 102 L186 110 L118 118 L110 186 L102 118 L34 110 L102 102 Z"
              fill="#FFC93C"
              stroke="#5A402C"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M110 34 L118 102 L110 110 L102 102 Z" fill="#FF7457" stroke="#5A402C" strokeWidth="2" />
            <path d="M110 186 L118 118 L110 110 L102 118 Z" fill="#FFFDF6" stroke="#5A402C" strokeWidth="2" />
            <circle cx="110" cy="110" r="9" fill="#5A402C" />
          </g>
        )}

        {/* 八个方位按钮（围绕中心罗盘外圈摆放，键盘也能操作） */}
        {DIRS.map((d) => {
          const rad = ((d.deg - 90) * Math.PI) / 180
          const x = 110 + 78 * Math.cos(rad)
          const y = 110 + 78 * Math.sin(rad)
          const cls = 'cw' + (solved && d.name === COMPASS_ANSWER ? ' ok' : '')
          return (
            <g
              key={d.name}
              className={cls}
              data-d={d.name}
              role="button"
              tabIndex={0}
              aria-label={d.name}
              onClick={() => choose(d.name)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  choose(d.name)
                }
              }}
            >
              <circle cx={x} cy={y} r="16" fill="#FFFDF6" stroke="#5A402C" strokeWidth="2.5" />
              <text x={x} y={y + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#5A402C">
                {d.name}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/* ============================================================
   三、港口 / 贡品配配对（匹配对应的航海物件或动物立绘）
   ============================================================ */

/** 根据配对文案匹配关联的小插图，帮助低龄儿童识图配对 */
function MatchVisual({ text }: { text: string }): JSX.Element | null {
  let nautical: NauticalIconKind | null = null
  if (text.includes('官厂')) nautical = 'depot'
  else if (text.includes('佛寺')) nautical = 'temple'
  else if (text.includes('立碑')) nautical = 'stele'

  if (nautical) {
    return (
      <span className="mitem__vis" aria-hidden="true">
        <IconArt kind={nautical} size={30} decorative />
      </span>
    )
  }

  const animalIds: string[] = []
  if (text.includes('狮子')) animalIds.push('lion')
  if (text.includes('金钱豹')) animalIds.push('leopard')
  if (text.includes('鸵鸟') || text.includes('鸵鸡')) animalIds.push('ostrich')
  if (text.includes('长颈鹿') || text.includes('麒麟')) animalIds.push('giraffe')
  if (text.includes('斑马') || text.includes('花福鹿')) animalIds.push('zebra')
  if (text.includes('骆驼')) animalIds.push('camel')

  if (animalIds.length === 0) return null

  return (
    <span className="mitem__vis" aria-hidden="true">
      {animalIds.map((id) => {
        const a = ANIMAL_MAP[id]
        if (!a) return null
        return (
          <Art
            key={id}
            spec={{
              id: 'animal.' + a.id,
              figure: a.figure,
              tone: a.tone,
              accent: a.accent,
              label: a.name.slice(0, 2),
            }}
            size={30}
          />
        )
      })}
    </span>
  )
}

/** 一条连接线：d 是 SVG 路径，坐标用 CSS 像素、相对 .match-row */
interface MatchLine {
  i: number
  d: string
}

function MatchGame({ voyage, done, sound, notify, onDone }: GameProps): JSX.Element {
  const pairs = voyage.task.pairs ?? []
  const [sel, setSel] = useState<number | null>(null)
  const [matched, setMatched] = useState<number[]>([])
  const fired = useRef(false)

  // 右列固定错开一位：[1,2,0]，让左右两列在视觉上不是一一对齐
  const order = pairs.length > 1 ? pairs.map((_, i) => (i + 1) % pairs.length) : pairs.map((_, i) => i)
  // 存档通关的航次没有本次点击痕迹：done 时整副牌都算「已连上」，重新打开也能看到连接线
  const solved = done ? pairs.map((_, i) => i) : matched
  const solvedKey = solved.join(',')

  const rowRef = useRef<HTMLDivElement | null>(null)
  const leftRefs = useRef<(HTMLButtonElement | null)[]>([])
  const rightRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [lines, setLines] = useState<MatchLine[]>([])

  /**
   * 连接线贴着卡片的真实位置画，所以量 DOM 而不是算布局：
   * 配对变化、容器尺寸变化（窗口缩放、文字换行）都重新量一遍。
   * 弹层入场是 transform: scale()，getBoundingClientRect 拿到的是缩放后的值，
   * 用 offsetWidth（布局值）除一下，才换得回 SVG 里的 CSS 像素坐标。
   */
  useLayoutEffect(() => {
    const row = rowRef.current
    if (!row) return
    const measure = () => {
      const base = row.getBoundingClientRect()
      const scale = base.width > 0 && row.offsetWidth > 0 ? base.width / row.offsetWidth : 1
      const next: MatchLine[] = []
      for (const raw of solvedKey ? solvedKey.split(',') : []) {
        const i = Number(raw)
        const l = leftRefs.current[i]
        const r = rightRefs.current[i]
        if (!l || !r) continue
        const lb = l.getBoundingClientRect()
        const rb = r.getBoundingClientRect()
        const x1 = (lb.right - base.left) / scale
        const y1 = (lb.top + lb.height / 2 - base.top) / scale
        const x2 = (rb.left - base.left) / scale
        const y2 = (rb.top + rb.height / 2 - base.top) / scale
        const mx = x1 + (x2 - x1) / 2
        next.push({ i, d: `M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}` })
      }
      setLines(next)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(row)
    // 容器盒子观察不到「列宽变了、总宽没变」的情况（改线廊宽度、文字换行、媒体查询），
    // 所以把卡片本身也观察上：卡片尺寸一变就重量，线才不会停在旧坐标上
    for (const el of [...leftRefs.current, ...rightRefs.current]) if (el) ro.observe(el)
    return () => ro.disconnect()
  }, [solvedKey])

  const chooseLeft = (i: number) => {
    if (done || matched.includes(i)) return
    setSel(i)
    sound('gem')
  }

  const chooseRight = (i: number) => {
    if (done || matched.includes(i)) return
    if (sel === null) {
      notify('先点左边的地方选一个')
      return
    }
    if (sel === i) {
      const next = [...matched, i]
      setMatched(next)
      setSel(null)
      sound('ok')
      if (next.length >= pairs.length && !fired.current) {
        fired.current = true
        onDone()
      }
      return
    }
    sound('bad')
    notify('不是这一对，再试试')
  }

  // 左右两列放在同一组网格行里：同一行的两张卡等高，上下边自然对齐；
  // 中间那列（第 2 列）是空出来的「线廊」，连接线从这里穿过去。
  return (
    <div className="match-row" ref={rowRef}>
      {/* 线画在卡片下层：只在中间线廊露出来，两端藏进卡片边框里 */}
      <svg className="match-lines" aria-hidden="true">
        {lines.map((l) => (
          <path key={l.i} className="match-lines__path" pathLength={1} d={l.d} />
        ))}
      </svg>

      {pairs.map((p, i) => {
        const cls = 'mitem' + (sel === i ? ' sel' : '') + (solved.includes(i) ? ' ok' : '')
        return (
          <button
            key={'l-' + i}
            ref={(el) => {
              leftRefs.current[i] = el
            }}
            type="button"
            className={cls}
            style={{ gridColumn: 1, gridRow: i + 1 }}
            onClick={() => chooseLeft(i)}
          >
            <span>{p[0]}</span>
            <small>点我</small>
          </button>
        )
      })}

      {order.map((idx, row) => {
        const cls = 'mitem mitem--right' + (solved.includes(idx) ? ' ok' : '')
        return (
          <button
            key={'r-' + idx}
            ref={(el) => {
              rightRefs.current[idx] = el
            }}
            type="button"
            className={cls}
            style={{ gridColumn: 3, gridRow: row + 1 }}
            onClick={() => chooseRight(idx)}
          >
            <MatchVisual text={pairs[idx][1]} />
            <span>{pairs[idx][1]}</span>
            <small>点我配对</small>
          </button>
        )
      })}
    </div>
  )
}

/* ============================================================
   四、找一找（目标画在地图上，卡片里只放提示）
   ============================================================ */

function SeekGame({ seekDone }: { seekDone: boolean }): JSX.Element {
  if (seekDone) {
    return (
      <div className="seek-hint">
        <b>找到啦！</b>
        <br />
        去下面答题吧
      </div>
    )
  }
  return (
    <div className="seek-hint">
      <b>看地图！</b>
      <br />
      金色虚线光环圈住的就是目标，点它一下
    </div>
  )
}

/* ============================================================
   五、抢收宝物（6 色着色 icon.gem + 船舱 icon.treasure）
   ============================================================ */

/** 6 件宝物的落点（百分比错落摆放，不叠在一起） */
const GEM_SPOTS: { left: string; top: string }[] = [
  { left: '8%', top: '18%' },
  { left: '23%', top: '44%' },
  { left: '38%', top: '68%' },
  { left: '53%', top: '18%' },
  { left: '68%', top: '44%' },
  { left: '83%', top: '66%' },
]

/** 10 秒 = 50 次 × 200ms，每次掉 2% */
const TICK_MS = 200
const TICK_PERCENT = 2

function CollectGame({ voyage, done, sound, notify, onDone }: GameProps): JSX.Element {
  const [playing, setPlaying] = useState(false)
  const [got, setGot] = useState<number[]>([])
  const [left, setLeft] = useState(100)
  const timer = useRef<number | null>(null)
  const fired = useRef(false)

  const stop = () => {
    if (timer.current !== null) {
      window.clearInterval(timer.current)
      timer.current = null
    }
  }

  // 卸载时必须停表，否则 interval 会在后台一直跑（泄漏）
  useEffect(() => stop, [])

  // 切换航次：停表 + 清空本游戏状态
  useEffect(() => {
    stop()
    setPlaying(false)
    setGot([])
    setLeft(100)
  }, [voyage.n])

  const start = () => {
    if (timer.current !== null || done) return
    setPlaying(true)
    setGot([])
    setLeft(100)

    let remain = 100
    timer.current = window.setInterval(() => {
      remain -= TICK_PERCENT
      if (remain <= 0) {
        stop()
        setLeft(0)
        setPlaying(false)
        sound('bad')
        notify('浪头过去了，再来一次吧')
        return
      }
      setLeft(remain)
    }, TICK_MS)
  }

  const grab = (i: number) => {
    if (!playing || got.includes(i)) return
    const next = [...got, i]
    setGot(next)
    sound('gem')
    if (next.length >= GEM_SPOTS.length) {
      stop()
      setPlaying(false)
      setLeft(100)
      if (!fired.current) {
        fired.current = true
        sound('win')
        onDone()
      }
    }
  }

  const cleared = done || got.length >= GEM_SPOTS.length

  return (
    <>
      <div className="collect-zone">
        <div className="wave" />
        {!cleared && !playing && (
          <div className="collect-zone__idle">
            <IconArt kind="treasure" size={56} decorative />
            <span>点击下方按钮，把海面漂来的 6 颗宝石收进宝箱</span>
          </div>
        )}
        {playing && (
          <div className="collect-zone__chest" aria-hidden="true">
            <IconArt kind="treasure" size={30} decorative />
            <span>{got.length}/{GEM_SPOTS.length}</span>
          </div>
        )}
        {playing &&
          GEM_SPOTS.map((spot, i) =>
            got.includes(i) ? null : (
              <button
                key={i}
                type="button"
                className="gem"
                aria-label={'第 ' + (i + 1) + ' 件宝物'}
                style={{
                  left: spot.left,
                  top: spot.top,
                  background: 'none',
                  border: 0,
                  padding: 0,
                  animationDelay: i * 0.25 + 's',
                }}
                onClick={() => grab(i)}
              >
                <GemArt index={i} size={44} />
              </button>
            ),
          )}
        {cleared && (
          <div className="collect-zone__done">
            <IconArt kind="treasure" size={54} decorative />
            <span>宝物全部收进船舱！</span>
          </div>
        )}
      </div>

      <div className="timer">
        <i style={{ width: left + '%' }} />
      </div>

      {!cleared && (
        <button
          type="button"
          className="btn btn--go btn--block"
          style={{ marginTop: 10 }}
          disabled={playing}
          onClick={start}
        >
          {playing ? '收集中…' : '开始抢收（10 秒）'}
        </button>
      )}
    </>
  )
}

/* ============================================================
   六、知识小问答
   ============================================================ */

const LETTERS = ['A', 'B', 'C', 'D']

export function QuizCard({
  voyage,
  done,
  onDone,
  sound,
  notify,
}: {
  voyage: Voyage
  done: boolean
  onDone: () => void
  sound: SoundFn
  notify: (msg: string) => void
}): JSX.Element {
  const quiz = voyage.quiz
  const [solved, setSolved] = useState(false)
  const [bad, setBad] = useState<number | null>(null)
  const fired = useRef(false)
  const timers = useRef<number[]>([])

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t))
      timers.current = []
    },
    [],
  )

  // 切到别的航次：清掉上一题的作答痕迹
  useEffect(() => {
    setSolved(false)
    setBad(null)
    fired.current = false
  }, [voyage.n])

  const answer = (i: number) => {
    if (done || solved) return

    if (i === quiz.ans) {
      setSolved(true)
      setBad(null)
      sound('ok')
      if (!fired.current) {
        fired.current = true
        onDone()
      }
      return
    }

    setBad(i)
    sound('bad')
    notify('再想想，答案就在上面的航海档案里')
    const t = window.setTimeout(() => {
      setBad((cur) => (cur === i ? null : cur))
    }, 600)
    timers.current.push(t)
  }

  const showExplain = solved || done

  return (
    <section className="card">
      <h3>
        <span className="ico">✦</span>知识小问答
      </h3>

      <div className="quiz-q">{quiz.q}</div>

      <div className="opts">
        {quiz.opts.map((opt, i) => {
          const right = showExplain && i === quiz.ans
          const cls = 'opt' + (right ? ' right' : '') + (bad === i ? ' wrong' : '')
          return (
            <button key={i} type="button" className={cls} disabled={showExplain} onClick={() => answer(i)}>
              {LETTERS[i] ?? '?'}. {opt}
            </button>
          )
        })}
      </div>

      {showExplain && (
        <div className="explain show">
          <b>{solved ? '答对啦！' : '已答对！'}</b>
          {quiz.explain}
        </div>
      )}
    </section>
  )
}
