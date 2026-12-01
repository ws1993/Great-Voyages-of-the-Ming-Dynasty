import type { JSX } from 'react'
import type { Voyage } from '../data/voyages'

/**
 * 「本程目标」—— 一个页面只给一个「下一步」。
 *
 * 之前这里是一列五个同等权重的入口（继续 / 开始 / 答题 / 看图鉴 / 听趣事），
 * 玩家要看五遍才知道该点哪个。现在改成两层：
 *   1) 顶部唯一的主动作（lead-cta）：按进度自动指向「最该做的那一件事」；
 *   2) 下方四个次级入口（mini）：随时可点，但不再抢主按钮的注意力。
 */

export type NextStepKind = 'explore' | 'task' | 'quiz' | 'done'

/** 由 App 推导出的「下一步」：文案、语气、动作全部一次给全，组件只管画 */
export interface NextStep {
  kind: NextStepKind
  kicker: string
  label: string
  hint: string
  onGo: () => void
}

export function GoalsCard({
  voyage,
  next,
  explored,
  routeDone,
  taskDone,
  quizDone,
  animalUnlocked,
  animalTotal,
  onTask,
  onQuiz,
  onCodex,
  onStory,
}: {
  voyage: Voyage
  next: NextStep
  explored: number
  /** 航线是否已经完整走过 —— 看历史足迹，重走期间星星不被回收 */
  routeDone: boolean
  taskDone: boolean
  quizDone: boolean
  animalUnlocked: number
  animalTotal: number
  onTask: () => void
  onQuiz: () => void
  onCodex: () => void
  onStory: () => void
}): JSX.Element {
  const total = voyage.stops.length
  const starCount = (routeDone ? 1 : 0) + (taskDone ? 1 : 0) + (quizDone ? 1 : 0)

  return (
    <section className="card goals">
      <div className="goals__head">
        <h3>
          <span className="ico">✦</span>本程目标
        </h3>
        <span className="goals__stars" aria-label={`本程已得 ${starCount} 颗星，共 3 颗`}>
          {[0, 1, 2].map((i) => (
            <i key={i} className={i < starCount ? 'on' : ''} aria-hidden="true">
              ★
            </i>
          ))}
        </span>
      </div>

      <button
        type="button"
        className={`lead-cta lead-cta--${next.kind}`}
        onClick={next.onGo}
        aria-label={`下一步：${next.label}`}
      >
        <span className="lead-cta__kicker">{next.kicker}</span>
        <span className="lead-cta__title">{next.label}</span>
        <span className="lead-cta__hint">{next.hint}</span>
        <span className="lead-cta__arrow" aria-hidden="true">
          ›
        </span>
      </button>

      <div className="goals__meter">
        <span className="goals__meter-label">
          航线 {explored}/{total} 站
        </span>
        <span
          className="goals__meter-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={explored}
          aria-label="本程航线进度"
        >
          <i style={{ width: `${total ? Math.round((explored / total) * 100) : 0}%` }} />
        </span>
      </div>

      <div className="goals__grid">
        <button
          type="button"
          className={'mini' + (taskDone ? ' is-done' : '')}
          onClick={onTask}
        >
          <span className="mini__ico" aria-hidden="true">
            {taskDone ? '✓' : '!'}
          </span>
          <span className="mini__txt">
            <b>{voyage.task.title}</b>
            <small>{taskDone ? '已通关 · 可重玩' : '小游戏 · 一颗星'}</small>
          </span>
        </button>

        <button
          type="button"
          className={'mini' + (quizDone ? ' is-done' : '')}
          onClick={onQuiz}
        >
          <span className="mini__ico" aria-hidden="true">
            {quizDone ? '✓' : '?'}
          </span>
          <span className="mini__txt">
            <b>知识小问答</b>
            <small>{quizDone ? '已答对 · 可看解析' : '一道题 · 一颗星'}</small>
          </span>
        </button>

        <button type="button" className="mini" onClick={onCodex}>
          <span className="mini__ico" aria-hidden="true">
            🐾
          </span>
          <span className="mini__txt">
            <b>本程动物 {animalUnlocked}/{animalTotal}</b>
            <small>去图鉴看全貌</small>
          </span>
        </button>

        <button type="button" className="mini mini--story" onClick={onStory}>
          <span className="mini__ico" aria-hidden="true">
            ✿
          </span>
          <span className="mini__txt">
            <b>{voyage.story.title}</b>
            <small>听一个趣事</small>
          </span>
        </button>
      </div>
    </section>
  )
}
