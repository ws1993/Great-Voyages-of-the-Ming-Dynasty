/**
 * 进度存档 / 音效 / 提示气泡
 *
 * 说明：
 * - 本文件只放状态与副作用钩子（不含 JSX），视图组件统一放在 components/Panels.tsx；
 * - 进度存进 localStorage（key: zhenghe_v1），读坏了就用默认值，写失败（隐私模式）静默忽略；
 * - 音效用 Web Audio 现场合成，不加载任何外部音频文件。
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { VOYAGES } from '../data/voyages'

/* ============================================================
   一、进度存档
   ============================================================ */

/** 一条历史记录：什么时候，做成了什么 */
export interface LogEntry {
  /** 时间戳（毫秒） */
  ts: number
  /** 类型：航次走完 / 任务通关 / 问答答对 / 动物相遇 / 徽章点亮 */
  kind: 'route' | 'task' | 'quiz' | 'animal' | 'badge'
  /** 航次号（动物与徽章也会带） */
  voyage?: number
  /** 动物 id（kind === 'animal' 时有） */
  animal?: string
}

export interface Progress {
  sound: boolean
  /** 上次看到第几程，刷新后回到同一程 */
  voyage: number
  /** 航次号 → 历史足迹的站点 id 列表（只增不减，决定星星与徽章） */
  visited: Record<number, string[]>
  /** 航次号 → 本轮探索的站点 id 列表（「重新开始」会把它清空） */
  run: Record<number, string[]>
  taskDone: Record<number, boolean>
  quizDone: Record<number, boolean>
  /** 已解锁的动物 id */
  animals: string[]
  /** 历史记录（新的在前，最多保留 200 条） */
  log: LogEntry[]
}

const STORAGE_KEY = 'zhenghe_v1'

/** 历史记录上限，避免 localStorage 无限膨胀 */
const LOG_LIMIT = 200

function defaultProgress(): Progress {
  return {
    sound: true,
    voyage: 1,
    visited: {},
    run: {},
    taskDone: {},
    quizDone: {},
    animals: [],
    log: [],
  }
}

/**
 * 按「第 1 站…最远到过的第 i 站」补齐中间站。
 *
 * 船位由「当前站在本程里的序号」决定，进度条看站点列表：两者必须同源，
 * 否则「跳着点了靠后的站」会让闪动的下一站落在船后方，宝船倒着开回去。
 * 所以凡是到过第 i 站，就把沿途 1..i 站一并算走过。
 */
function fillPassedStops(list: string[], voyageN: number): string[] {
  const stops = VOYAGES[voyageN - 1]?.stops
  if (!stops) return list
  let far = -1
  for (const id of list) {
    const i = stops.indexOf(id)
    if (i > far) far = i
  }
  if (far <= 0) return list
  const filled = [...list]
  for (let i = 0; i <= far; i++) {
    if (!filled.includes(stops[i])) filled.push(stops[i])
  }
  return filled
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 从 localStorage 读进度：任何一项形状不对就退回默认值，绝不抛错 */
function readProgress(): Progress {
  const base = defaultProgress()
  try {
    if (typeof window === 'undefined') return base
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return base
    const data: unknown = JSON.parse(raw)
    if (!isRecord(data)) return base

    if (typeof data.sound === 'boolean') base.sound = data.sound

    // 上次看到第几程：只接受 1..7 的整数，脏数据忽略
    if (typeof data.voyage === 'number' && Number.isInteger(data.voyage) && data.voyage >= 1) {
      base.voyage = data.voyage
    }

    if (isRecord(data.visited)) {
      for (const [key, value] of Object.entries(data.visited)) {
        const n = Number(key)
        if (!Number.isFinite(n) || !Array.isArray(value)) continue
        base.visited[n] = fillPassedStops(
          value.filter((item): item is string => typeof item === 'string'),
          n,
        )
      }
    }

    // 本轮探索：老存档没有这一项，就按「已探索到的站点」补齐，升级后进度不会凭空归零
    if (isRecord(data.run)) {
      for (const [key, value] of Object.entries(data.run)) {
        const n = Number(key)
        if (!Number.isFinite(n) || !Array.isArray(value)) continue
        base.run[n] = fillPassedStops(
          value.filter((item): item is string => typeof item === 'string'),
          n,
        )
      }
    }
    for (const [key, value] of Object.entries(base.visited)) {
      const n = Number(key)
      if (!(n in base.run)) base.run[n] = [...value]
    }

    if (isRecord(data.taskDone)) {
      for (const [key, value] of Object.entries(data.taskDone)) {
        const n = Number(key)
        if (!Number.isFinite(n) || typeof value !== 'boolean') continue
        base.taskDone[n] = value
      }
    }

    if (isRecord(data.quizDone)) {
      for (const [key, value] of Object.entries(data.quizDone)) {
        const n = Number(key)
        if (!Number.isFinite(n) || typeof value !== 'boolean') continue
        base.quizDone[n] = value
      }
    }

    if (Array.isArray(data.animals)) {
      const seen = new Set<string>()
      for (const item of data.animals) {
        if (typeof item !== 'string' || seen.has(item)) continue
        seen.add(item)
        base.animals.push(item)
      }
    }

    // 历史记录：逐条校验后保留，脏数据直接丢弃
    if (Array.isArray(data.log)) {
      const kinds = ['route', 'task', 'quiz', 'animal', 'badge']
      for (const item of data.log) {
        if (!isRecord(item)) continue
        if (typeof item.ts !== 'number' || !Number.isFinite(item.ts)) continue
        if (typeof item.kind !== 'string' || !kinds.includes(item.kind)) continue
        const entry: LogEntry = { ts: item.ts, kind: item.kind as LogEntry['kind'] }
        if (typeof item.voyage === 'number' && Number.isInteger(item.voyage)) entry.voyage = item.voyage
        if (typeof item.animal === 'string') entry.animal = item.animal
        base.log.push(entry)
      }
      base.log = base.log.slice(0, LOG_LIMIT)
    }
  } catch {
    return defaultProgress()
  }
  return base
}

/** 写入失败（隐私模式、配额满）一律忽略，游戏照常玩 */
function saveProgress(progress: Progress): void {
  try {
    if (typeof window === 'undefined') return
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    /* 忽略：存不下也不影响这一局 */
  }
}

/** 往历史记录里追加一条（新的在前，超上限就截断） */
function withLog(prev: Progress, entry: LogEntry): LogEntry[] {
  return [entry, ...prev.log].slice(0, LOG_LIMIT)
}

export function useProgress(): {
  progress: Progress
  setSound(on: boolean): void
  setVoyage(voyageN: number): void
  /** 一次记下若干站：点到第 i 站时，沿途第 1..i 站一并算走过（船位与进度同源） */
  visitStops(voyageN: number, stopIds: string[]): void
  /** 「上一站」退一步：把本轮探索收敛成 keepIds（历史足迹不动，星星与徽章不受影响） */
  trimRun(voyageN: number, keepIds: string[]): void
  completeTask(voyageN: number): void
  completeQuiz(voyageN: number): void
  unlockAnimals(ids: string[], voyageN?: number): void
  addLog(entry: LogEntry): void
  /** 补齐缺失的「点亮徽章」记录：只写日志里还没有的那几程（同一枚不会重复记） */
  logBadges(voyageNs: number[]): void
  /** 整体重置：星星、徽章、图鉴、日志、航次全部回到初始值，音效偏好保留 */
  reset(): void
  /** 只把本程的探索进度清零（船回到起点），已得的星星与徽章保留 */
  resetVoyage(voyageN: number): void
} {
  const [progress, setProgress] = useState<Progress>(() => readProgress())
  const mounted = useRef(false)

  // 首次渲染不写盘，避免把「读出来的存档」又原样写一遍
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    saveProgress(progress)
  }, [progress])

  const setSound = useCallback((on: boolean) => {
    setProgress((prev) => (prev.sound === on ? prev : { ...prev, sound: on }))
  }, [])

  /** 记住「看到第几程」，刷新后回到同一程 */
  const setVoyage = useCallback((voyageN: number) => {
    setProgress((prev) => (prev.voyage === voyageN ? prev : { ...prev, voyage: voyageN }))
  }, [])

  const visitStops = useCallback((voyageN: number, stopIds: string[]) => {
    setProgress((prev) => {
      const runList = prev.run[voyageN] ?? []
      const allList = prev.visited[voyageN] ?? []
      const freshRun = stopIds.filter((id) => !runList.includes(id))
      const freshAll = stopIds.filter((id) => !allList.includes(id))
      if (freshRun.length === 0 && freshAll.length === 0) return prev
      return {
        ...prev,
        // 本轮探索：会被「重新开始」清零，地图与进度条只看它
        run: freshRun.length === 0 ? prev.run : { ...prev.run, [voyageN]: [...runList, ...freshRun] },
        // 历史足迹：只增不减，星星与徽章只看它
        visited:
          freshAll.length === 0 ? prev.visited : { ...prev.visited, [voyageN]: [...allList, ...freshAll] },
      }
    })
  }, [])

  /**
   * 「上一站」退一步：把本轮探索**收敛**到 keepIds。
   *
   * 只动 run（地图上的船与进度条看它），历史足迹 visited 一律不动，
   * 所以退一步不会回收已经拿到的星星、徽章与图鉴——与「重新开始」是同一条边界。
   * 用过滤而不是截断：run 记的是「点站的先后」，不是站点顺序，按 id 收敛才不会错位。
   */
  const trimRun = useCallback((voyageN: number, keepIds: string[]) => {
    setProgress((prev) => {
      const runList = prev.run[voyageN] ?? []
      if (runList.length === 0) return prev
      const keep = new Set(keepIds)
      const next = runList.filter((id) => keep.has(id))
      if (next.length === runList.length) return prev
      return { ...prev, run: { ...prev.run, [voyageN]: next } }
    })
  }, [])

  const completeTask = useCallback((voyageN: number) => {
    setProgress((prev) => {
      if (prev.taskDone[voyageN]) return prev
      return {
        ...prev,
        taskDone: { ...prev.taskDone, [voyageN]: true },
        log: withLog(prev, { ts: Date.now(), kind: 'task', voyage: voyageN }),
      }
    })
  }, [])

  const completeQuiz = useCallback((voyageN: number) => {
    setProgress((prev) => {
      if (prev.quizDone[voyageN]) return prev
      return {
        ...prev,
        quizDone: { ...prev.quizDone, [voyageN]: true },
        log: withLog(prev, { ts: Date.now(), kind: 'quiz', voyage: voyageN }),
      }
    })
  }, [])

  /** 手动补一条记录（走完航线、点亮徽章由 App 判断后调用） */
  const addLog = useCallback((entry: LogEntry) => {
    setProgress((prev) => ({ ...prev, log: withLog(prev, entry) }))
  }, [])

  /**
   * 补齐「点亮徽章」的史册记录：只补日志里还没有的那几程，一次写进去。
   *
   * 为什么不用 addLog 在 effect 里循环补：effect 里读到的 `progress.log` 是这一轮渲染的
   * 旧快照；StrictMode 下挂载期 effect 会跑两遍，两遍都看到「还没有记录」，于是同一枚徽章
   * 被写进两条日志（实测出现过相隔 1ms 的两条）。去重必须交给状态更新函数，`prev` 才是权威。
   */
  const logBadges = useCallback((voyageNs: number[]) => {
    setProgress((prev) => {
      const missing = voyageNs.filter(
        (n) => !prev.log.some((e) => e.kind === 'badge' && e.voyage === n),
      )
      if (missing.length === 0) return prev
      const now = Date.now()
      const fresh: LogEntry[] = missing.map((n) => ({ ts: now, kind: 'badge', voyage: n }))
      return { ...prev, log: [...fresh, ...prev.log].slice(0, LOG_LIMIT) }
    })
  }, [])

  const unlockAnimals = useCallback((ids: string[], voyageN?: number) => {
    setProgress((prev) => {
      const merged = [...prev.animals]
      const fresh: string[] = []
      for (const id of ids) {
        if (merged.includes(id)) continue
        merged.push(id)
        fresh.push(id)
      }
      if (fresh.length === 0) return prev
      // 每只新相遇的动物各记一条
      let log = prev.log
      for (const id of fresh) {
        log = [{ ts: Date.now(), kind: 'animal', animal: id, voyage: voyageN }, ...log]
      }
      return { ...prev, animals: merged, log: log.slice(0, LOG_LIMIT) }
    })
  }, [])

  /**
   * 整体重置：回到第一次远航的全新状态，可以重新玩一遍。
   *
   * 音效开关是这台设备的偏好、不算「进度」，所以重置时保留——
   * 别把家长调好的静音悄悄打开。写盘交给上面那个「progress 一变就存」的副作用，
   * 这里不再单独 saveProgress，避免两处 owner 抢着写同一个 key。
   */
  const reset = useCallback(() => {
    setProgress((prev) => ({ ...defaultProgress(), sound: prev.sound }))
  }, [])

  /**
   * 「重新开始」：只把这一程的**本轮探索**清零，船与进度条一起回到起点。
   * 历史足迹（visited）不动，所以已经拿到的星星、徽章、图鉴都不会被回收。
   */
  const resetVoyage = useCallback((voyageN: number) => {
    setProgress((prev) => {
      if ((prev.run[voyageN] ?? []).length === 0) return prev
      return { ...prev, run: { ...prev.run, [voyageN]: [] } }
    })
  }, [])

  return {
    progress,
    setSound,
    setVoyage,
    visitStops,
    trimRun,
    completeTask,
    completeQuiz,
    unlockAnimals,
    addLog,
    logBadges,
    reset,
    resetVoyage,
  }
}

/* ============================================================
   二、音效（Web Audio 现场合成）
   ============================================================ */

export type SoundKind =
  | 'ok'
  | 'bad'
  | 'gem'
  | 'win'
  | 'egg-whale'
  | 'egg-dolphin'
  | 'egg-jelly'
  | 'egg-gull'
  | 'egg-star'
  | 'egg-coral'
  | 'egg-treasure'
  | 'egg-compass'
  | 'egg-depot'
  | 'egg-palm'
  | 'egg-sun'

/**
 * 一个短音：从 start 开始、持续 dur 秒。
 * 传入 endFreq 时会从 freq 滑到 endFreq（bad 的下滑音用它）。
 */
function blip(
  ctx: AudioContext,
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType,
  peak = 0.15,
  endFreq?: number,
): void {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + dur)
  }
  // 快速起音 + 指数衰减，听起来像「叮」而不是嗡嗡声
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start)
  osc.stop(start + dur + 0.03)
}

export function useSound(enabled: boolean): { play: (kind: SoundKind) => void } {
  const ctxRef = useRef<AudioContext | null>(null)

  /** AudioContext 懒创建并复用；创建不了就返回 null，调用方安静跳过 */
  const getCtx = useCallback((): AudioContext | null => {
    try {
      if (!ctxRef.current) {
        const w = window as unknown as {
          AudioContext?: typeof AudioContext
          webkitAudioContext?: typeof AudioContext
        }
        const Ctor = w.AudioContext ?? w.webkitAudioContext
        if (!Ctor) return null
        ctxRef.current = new Ctor()
      }
      if (ctxRef.current.state === 'suspended') void ctxRef.current.resume()
      return ctxRef.current
    } catch {
      return null
    }
  }, [])

  const play = useCallback(
    (kind: SoundKind) => {
      if (!enabled) return
      try {
        const ctx = getCtx()
        if (!ctx) return
        const t0 = ctx.currentTime + 0.02
        if (kind === 'ok') {
          // 两个上行正弦音
          blip(ctx, 523.25, t0, 0.12, 'sine')
          blip(ctx, 783.99, t0 + 0.1, 0.16, 'sine')
        } else if (kind === 'bad') {
          // 低音锯齿波，往下滑
          blip(ctx, 180, t0, 0.3, 'sawtooth', 0.11, 90)
        } else if (kind === 'gem') {
          // 高音两连
          blip(ctx, 1046.5, t0, 0.08, 'triangle', 0.1)
          blip(ctx, 1568, t0 + 0.07, 0.1, 'triangle', 0.09)
        } else if (kind === 'win') {
          // 四音上行琶音
          blip(ctx, 523.25, t0, 0.1, 'sine')
          blip(ctx, 659.25, t0 + 0.09, 0.1, 'sine')
          blip(ctx, 783.99, t0 + 0.18, 0.1, 'sine')
          blip(ctx, 1046.5, t0 + 0.27, 0.26, 'sine')
        } else if (kind === 'egg-whale') {
          // 鲸歌：深沉滑音 + 柔和回响
          blip(ctx, 150, t0, 0.26, 'sine', 0.13, 220)
          blip(ctx, 215, t0 + 0.22, 0.32, 'sine', 0.11, 125)
        } else if (kind === 'egg-dolphin') {
          // 海豚：欢快高音两连唧唧
          blip(ctx, 980, t0, 0.09, 'sine', 0.1, 1720)
          blip(ctx, 1240, t0 + 0.11, 0.11, 'sine', 0.1, 1980)
        } else if (kind === 'egg-jelly') {
          // 水母：软绵绵水下「啵」
          blip(ctx, 320, t0, 0.14, 'sine', 0.12, 640)
        } else if (kind === 'egg-gull') {
          // 海鸥：高音滑落再扬起
          blip(ctx, 1380, t0, 0.14, 'triangle', 0.08, 920)
          blip(ctx, 1220, t0 + 0.16, 0.12, 'triangle', 0.07, 1520)
        } else if (kind === 'egg-star') {
          // 海星：清脆小星芒三连
          blip(ctx, 880, t0, 0.08, 'triangle', 0.09)
          blip(ctx, 1174.66, t0 + 0.07, 0.08, 'triangle', 0.09)
          blip(ctx, 1760, t0 + 0.14, 0.14, 'triangle', 0.08)
        } else if (kind === 'egg-coral') {
          // 珊瑚：一串冒泡啵啵啵
          blip(ctx, 380, t0, 0.07, 'sine', 0.1, 560)
          blip(ctx, 490, t0 + 0.08, 0.07, 'sine', 0.1, 720)
          blip(ctx, 640, t0 + 0.16, 0.09, 'sine', 0.1, 960)
        } else if (kind === 'egg-treasure') {
          // 宝箱：金光叮当四音
          blip(ctx, 783.99, t0, 0.08, 'triangle', 0.1)
          blip(ctx, 987.77, t0 + 0.06, 0.08, 'triangle', 0.1)
          blip(ctx, 1174.66, t0 + 0.12, 0.1, 'triangle', 0.1)
          blip(ctx, 1567.98, t0 + 0.18, 0.2, 'sine', 0.11)
        } else if (kind === 'egg-compass') {
          // 罗盘：咔嗒转针 + 落定叮声
          blip(ctx, 640, t0, 0.04, 'square', 0.05)
          blip(ctx, 820, t0 + 0.05, 0.04, 'square', 0.05)
          blip(ctx, 1046.5, t0 + 0.11, 0.16, 'sine', 0.1)
        } else if (kind === 'egg-depot') {
          // 宝船厂：木槌两声轻敲
          blip(ctx, 260, t0, 0.07, 'triangle', 0.12, 180)
          blip(ctx, 330, t0 + 0.11, 0.09, 'triangle', 0.12, 220)
        } else if (kind === 'egg-palm') {
          // 椰树：椰子落地咚-弹一下
          blip(ctx, 210, t0, 0.11, 'sine', 0.13, 105)
          blip(ctx, 360, t0 + 0.13, 0.08, 'sine', 0.09, 460)
        } else {
          // 太阳：暖洋洋和弦
          blip(ctx, 523.25, t0, 0.2, 'sine', 0.09)
          blip(ctx, 659.25, t0 + 0.04, 0.2, 'sine', 0.09)
          blip(ctx, 783.99, t0 + 0.08, 0.24, 'sine', 0.09)
        }
      } catch {
        /* 没有声音也绝对不能影响游戏 */
      }
    },
    [enabled, getCtx],
  )

  // 卸载时释放音频设备
  useEffect(
    () => () => {
      try {
        void ctxRef.current?.close()
      } catch {
        /* 忽略 */
      }
      ctxRef.current = null
    },
    [],
  )

  return { play }
}

/* ============================================================
   二之二、动物叫声播放（静态 MP3，单轨互斥）
   ============================================================ */

/** 获取某只动物的叫声音频地址（兼容 base: './' 与任意子目录部署） */
export function animalSoundUrl(id: string): string {
  return `${import.meta.env.BASE_URL}sounds/animals/${id}.mp3`
}

export function useAnimalSound(
  enabled: boolean,
  onMuted?: () => void,
): {
  playingId: string | null
  toggle: (animalId: string) => void
  stop: () => void
} {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playingId, setPlayingId] = useState<string | null>(null)

  const stop = useCallback(() => {
    const el = audioRef.current
    if (el) {
      el.pause()
      el.currentTime = 0
      el.onended = null
      el.onerror = null
    }
    setPlayingId(null)
  }, [])

  // 全局静音切关时，正在播放的动物叫声也立刻停下
  useEffect(() => {
    if (!enabled) stop()
  }, [enabled, stop])

  const toggle = useCallback(
    (animalId: string) => {
      if (!enabled) {
        onMuted?.()
        return
      }
      if (playingId === animalId) {
        stop()
        return
      }
      stop()
      try {
        const audio = new Audio(animalSoundUrl(animalId))
        audioRef.current = audio
        audio.onended = () => {
          if (audioRef.current === audio) setPlayingId(null)
        }
        audio.onerror = () => {
          if (audioRef.current === audio) setPlayingId(null)
        }
        setPlayingId(animalId)
        const p = audio.play()
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            if (audioRef.current === audio) setPlayingId(null)
          })
        }
      } catch {
        setPlayingId(null)
      }
    },
    [enabled, onMuted, playingId, stop],
  )

  useEffect(() => stop, [stop])

  return { playingId, toggle, stop }
}

/* ============================================================
   三、提示气泡
   ============================================================ */

export function useToast(): { message: string | null; notify: (msg: string) => void } {
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<number | null>(null)

  const notify = useCallback((msg: string) => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    setMessage(msg)
    timer.current = window.setTimeout(() => {
      setMessage(null)
      timer.current = null
    }, 2200)
  }, [])

  // 组件卸载时清掉未触发的计时器
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  return { message, notify }
}