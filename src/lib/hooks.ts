/**
 * 进度存档 / 音效 / 提示气泡
 *
 * 说明：
 * - 本文件是 .ts 而不是 .tsx，所以 Toast 用 createElement 生成，不写 JSX 语法；
 * - 进度存进 localStorage（key: zhenghe_v1），读坏了就用默认值，写失败（隐私模式）静默忽略；
 * - 音效用 Web Audio 现场合成，不加载任何外部音频文件。
 */

import { useCallback, useEffect, useRef, useState } from 'react'

/* ============================================================
   一、进度存档
   ============================================================ */

export interface Progress {
  sound: boolean
  /** 航次号 → 已探索到的站点 id 列表 */
  visited: Record<number, string[]>
  taskDone: Record<number, boolean>
  quizDone: Record<number, boolean>
  /** 已解锁的动物 id */
  animals: string[]
}

const STORAGE_KEY = 'zhenghe_v1'

function defaultProgress(): Progress {
  return { sound: true, visited: {}, taskDone: {}, quizDone: {}, animals: [] }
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

    if (isRecord(data.visited)) {
      for (const [key, value] of Object.entries(data.visited)) {
        const n = Number(key)
        if (!Number.isFinite(n) || !Array.isArray(value)) continue
        base.visited[n] = value.filter((item): item is string => typeof item === 'string')
      }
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

export function useProgress(): {
  progress: Progress
  setSound(on: boolean): void
  visitStop(voyageN: number, stopId: string): void
  completeTask(voyageN: number): void
  completeQuiz(voyageN: number): void
  unlockAnimals(ids: string[]): void
  reset(): void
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

  const visitStop = useCallback((voyageN: number, stopId: string) => {
    setProgress((prev) => {
      const list = prev.visited[voyageN] ?? []
      if (list.includes(stopId)) return prev
      return { ...prev, visited: { ...prev.visited, [voyageN]: [...list, stopId] } }
    })
  }, [])

  const completeTask = useCallback((voyageN: number) => {
    setProgress((prev) =>
      prev.taskDone[voyageN] ? prev : { ...prev, taskDone: { ...prev.taskDone, [voyageN]: true } },
    )
  }, [])

  const completeQuiz = useCallback((voyageN: number) => {
    setProgress((prev) =>
      prev.quizDone[voyageN] ? prev : { ...prev, quizDone: { ...prev.quizDone, [voyageN]: true } },
    )
  }, [])

  const unlockAnimals = useCallback((ids: string[]) => {
    setProgress((prev) => {
      const merged = [...prev.animals]
      let changed = false
      for (const id of ids) {
        if (merged.includes(id)) continue
        merged.push(id)
        changed = true
      }
      return changed ? { ...prev, animals: merged } : prev
    })
  }, [])

  const reset = useCallback(() => {
    const fresh = defaultProgress()
    setProgress(fresh)
    saveProgress(fresh)
  }, [])

  return { progress, setSound, visitStop, completeTask, completeQuiz, unlockAnimals, reset }
}

/* ============================================================
   二、音效（Web Audio 现场合成）
   ============================================================ */

export type SoundKind = 'ok' | 'bad' | 'gem' | 'win'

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
        } else {
          // 四音上行琶音
          blip(ctx, 523.25, t0, 0.1, 'sine')
          blip(ctx, 659.25, t0 + 0.09, 0.1, 'sine')
          blip(ctx, 783.99, t0 + 0.18, 0.1, 'sine')
          blip(ctx, 1046.5, t0 + 0.27, 0.26, 'sine')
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