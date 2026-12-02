/**
 * 航海徽章的判定与展示数据（单一来源）
 *
 * 为什么单独成文件：
 * 之前「一枚徽章是否点亮」的算法散在三处（顶栏统计、图鉴卡片、App 的记日志 effect），
 * 三处只要有一处口径不同，就会出现「顶栏说 3 枚、图鉴只点亮 2 枚」这类对不上的结果。
 * 现在统一从这里取，顶栏、图鉴、详情弹层、日志补记全部走同一份判定。
 *
 * 判定口径（三个条件缺一不可）：
 * 1) 航线：这一程的**每一站**都走过 —— 按集合覆盖判定，不看已访问列表的长度。
 *    历史上用 `visited.length >= stops.length` 计数判定：存档里只要混进重复 id
 *    或别的航次的站点 id，长度就够了，徽章会被白送出去；而真正走遍每一站的存档
 *    反而可能因为数据改版而凑不满长度。改成集合覆盖后，判定与玩家的实际足迹一致。
 * 2) 任务通关；3) 知识小问答答对。
 *
 * 徽章的「获得时间」不单独存字段，而是取自航海日志里那条 `kind === 'badge'` 记录：
 * 日志本来就是这件事的唯一历史，多存一份时间就会出现两份真相。
 */

import { VOYAGES } from '../data/voyages'
import type { Voyage } from '../data/voyages'
import type { LogEntry, Progress } from './hooks'

/** 一枚徽章的三项条件 */
export interface BadgeCondition {
  key: 'route' | 'task' | 'quiz'
  /** 条件名（给孩子看的两三个字） */
  label: string
  /** 是否已完成 */
  done: boolean
  /** 没完成时该去哪儿做（详情弹层里直接给出口） */
  hint: string
}

export interface BadgeState {
  voyage: Voyage
  /** 三项齐备 = 这枚徽章已点亮 */
  earned: boolean
  conditions: BadgeCondition[]
  /** 首次点亮的时间戳（毫秒）；没有日志记录时为 null（老存档、日志被截断） */
  earnedAt: number | null
}

/**
 * 航线是否走完。两条都算：
 * 1) 当前站点表里的**每一站**都走过（集合覆盖，口径最准）；
 * 2) 旧口径兼容：已访问列表去重后条数 ≥ 站点数。
 *
 * 为什么必须保留第 2 条：老版本就是按「条数够就算走完」判定并发徽章的，那些存档里的 id
 * 和今天的站点表未必一一对应（站点表改过、早期数据、跨航次的 id 混进同一程）。
 * 只认第 1 条会把玩家**已经拿到的进度判成没做**——实测「第 7 程 visited 有 13 条、
 * 其中一条不属于本程」的老存档会从「已点亮」掉回「已点亮 0/7」，正是这种回归。
 *
 * 代价是有极少数脏存档会被算作走完；相比之下，把玩家做过的进度收回去是更严重的问题。
 */
export function routeComplete(v: Voyage, progress: Progress): boolean {
  if (v.stops.length === 0) return false
  const seen = new Set(progress.visited[v.n] ?? [])
  if (v.stops.every((id) => seen.has(id))) return true
  return seen.size >= v.stops.length
}

/** 已经走过几站（只数本程的站，重复与异程 id 都不算） */
export function routeSeenCount(v: Voyage, progress: Progress): number {
  const seen = new Set(progress.visited[v.n] ?? [])
  return v.stops.filter((id) => seen.has(id)).length
}

/** 从航海日志里取某枚徽章的首次点亮时间 */
export function badgeEarnedAt(voyageN: number, log: LogEntry[]): number | null {
  let first: number | null = null
  for (const entry of log) {
    if (entry.kind !== 'badge' || entry.voyage !== voyageN) continue
    if (first === null || entry.ts < first) first = entry.ts
  }
  return first
}

/** 一枚徽章的完整状态：条件逐项 + 是否点亮 + 点亮时间 */
export function badgeState(v: Voyage, progress: Progress): BadgeState {
  const seen = routeSeenCount(v, progress)
  const total = v.stops.length
  const routeDone = routeComplete(v, progress)
  const taskDone = progress.taskDone[v.n] === true
  const quizDone = progress.quizDone[v.n] === true
  const earnedAt = badgeEarnedAt(v.n, progress.log)
  // 粘性：史册里已经记过「点亮徽章」就不再收回。
  // 徽章是玩家已经得到的奖励，不能因为后来站点表调整、存档字段变动就消失。
  const conditionsMet = routeDone && taskDone && quizDone

  return {
    voyage: v,
    earned: conditionsMet || earnedAt !== null,
    earnedAt,
    conditions: [
      {
        key: 'route',
        label: '走完航线',
        done: routeDone,
        hint: routeDone ? `已走完 ${total} 站` : `还差 ${total - seen} 站，去航海图上点闪动的港口`,
      },
      {
        key: 'task',
        label: '任务通关',
        done: taskDone,
        hint: taskDone ? '已通关' : `去玩「${v.task.title}」`,
      },
      {
        key: 'quiz',
        label: '问答答对',
        done: quizDone,
        hint: quizDone ? '已答对' : '去答这一程的小问答',
      },
    ],
  }
}

/** 已点亮的徽章数（顶栏与图鉴共用） */
export function countBadges(progress: Progress): number {
  return VOYAGES.reduce((n, v) => (badgeState(v, progress).earned ? n + 1 : n), 0)
}

/** 已点亮的航次号列表（按航次升序） */
export function earnedVoyages(progress: Progress): number[] {
  return VOYAGES.filter((v) => badgeState(v, progress).earned).map((v) => v.n)
}

/** 该先去做哪一项：返回第一个没完成的条件；三项都完成时返回 null */
export function nextCondition(state: BadgeState): BadgeCondition | null {
  return state.conditions.find((c) => !c.done) ?? null
}