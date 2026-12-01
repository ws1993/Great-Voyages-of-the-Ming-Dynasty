import type { JSX } from 'react'
import type { Voyage } from '../data/voyages'

/**
 * 「本程目标」—— 这一趟要做的几件事，每件都是一个入口。
 *
 * 主页只展示状态与入口，真正的玩法（任务 / 问答 / 趣事 / 图鉴）都在弹层里，
 * 避免把整页堆成一条无限下滑的长卷。
 */
export function GoalsCard({
  voyage,
  explored,
  taskDone,
  quizDone,
  animalUnlocked,
  animalTotal,
  onExplore,
  onTask,
  onQuiz,
  onStory,
  onCodex,
}: {
  voyage: Voyage
  explored: number
  taskDone: boolean
  quizDone: boolean
  animalUnlocked: number
  animalTotal: number
  onExplore: () => void
  onTask: () => void
  onQuiz: () => void
  onStory: () => void
  onCodex: () => void
}): JSX.Element {
  const total = voyage.stops.length
  const routeDone = explored >= total

  return (
    <section className="card goals">
      <h3>
        <span className="ico">✦</span>本程目标
      </h3>

      <div className={'goal' + (routeDone ? ' is-done' : '')}>
        <span className="goal__mark">{routeDone ? '✓' : explored}</span>
        <div className="goal__body">
          <b>走完航线</b>
          <small>
            {explored}/{total} 站
          </small>
        </div>
        <button type="button" className="btn goal__btn" onClick={onExplore}>
          {routeDone ? '再看看' : '继续'}
        </button>
      </div>

      <div className={'goal' + (taskDone ? ' is-done' : '')}>
        <span className="goal__mark">{taskDone ? '✓' : '!'}</span>
        <div className="goal__body">
          <b>{voyage.task.title}</b>
          <small>{taskDone ? '已完成' : '待挑战'}</small>
        </div>
        <button type="button" className="btn goal__btn" onClick={onTask}>
          {taskDone ? '重玩' : '开始'}
        </button>
      </div>

      <div className={'goal' + (quizDone ? ' is-done' : '')}>
        <span className="goal__mark">{quizDone ? '✓' : '?'}</span>
        <div className="goal__body">
          <b>知识小问答</b>
          <small>{quizDone ? '已答对' : '待回答'}</small>
        </div>
        <button type="button" className="btn goal__btn" onClick={onQuiz}>
          {quizDone ? '看解析' : '答题'}
        </button>
      </div>

      <div className="goal">
        <span className="goal__mark">{animalUnlocked}</span>
        <div className="goal__body">
          <b>动物乘客</b>
          <small>
            {animalUnlocked}/{animalTotal} 位已相遇
          </small>
        </div>
        <button type="button" className="btn goal__btn" onClick={onCodex}>
          看图鉴
        </button>
      </div>

      <button type="button" className="goal goal--story" onClick={onStory}>
        <span className="goal__mark">✿</span>
        <div className="goal__body">
          <b>{voyage.story.title}</b>
          <small>听一个趣事</small>
        </div>
        <span className="goal__go">›</span>
      </button>
    </section>
  )
}