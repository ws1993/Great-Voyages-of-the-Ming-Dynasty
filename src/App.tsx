import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { JSX } from 'react'

import { ALL_ANIMAL_IDS, ANIMAL_MAP, VOYAGES } from './data/voyages'
import type { Animal } from './data/voyages'
import { port } from './data/ports'

import { MapBoard } from './components/MapBoard'
import { SiteFooter, TopBar, VoyageTabs } from './components/Hero'
import { GoalsCard } from './components/GoalsCard'
import { Modal } from './components/Modal'
import {
  AnimalSheet,
  Collection,
  Dossier,
  PortNote,
  StoryCard,
  Timeline,
  Toast,
} from './components/Panels'
import { QuizCard, TaskCard } from './components/Games'

import { useProgress, useSound, useToast } from './lib/hooks'

/** 可以用弹层打开的内容种类；null 表示没有弹层 */
type ModalKind = 'task' | 'quiz' | 'story' | 'codex' | 'timeline' | null

export default function App(): JSX.Element {
  const { progress, setSound, visitStop, completeTask, completeQuiz, unlockAnimals } =
    useProgress()
  const { play: sound } = useSound(progress.sound)
  const { message, notify } = useToast()

  /* ---------- 界面状态 ---------- */
  const [voyageN, setVoyageN] = useState(1)
  const [focus, setFocus] = useState<string | null>(null)
  /** 点过地名之后才出现的知识条；null = 不占版面 */
  const [note, setNote] = useState<string | null>(null)
  const [sheetAnimal, setSheetAnimal] = useState<Animal | null>(null)
  const [modal, setModal] = useState<ModalKind>(null)

  const voyage = VOYAGES[voyageN - 1]
  const visited = progress.visited[voyageN] ?? []
  const explored = visited.length
  const taskDone = progress.taskDone[voyageN] === true
  const quizDone = progress.quizDone[voyageN] === true

  const closeModal = useCallback(() => setModal(null), [])

  /* ---------- 统计 ---------- */
  const { stars, badges, doneByVoyage } = useMemo(() => {
    let starCount = 0
    let badgeCount = 0
    const done: Record<number, boolean> = {}
    VOYAGES.forEach((v) => {
      const route = (progress.visited[v.n] ?? []).length >= v.stops.length
      const t = progress.taskDone[v.n] === true
      const q = progress.quizDone[v.n] === true
      starCount += (route ? 1 : 0) + (t ? 1 : 0) + (q ? 1 : 0)
      const all = route && t && q
      done[v.n] = all
      if (all) badgeCount += 1
    })
    return { stars: starCount, badges: badgeCount, doneByVoyage: done }
  }, [progress])

  /* ---------- 探索 ---------- */
  const noteFor = (id: string, tail = ''): string => {
    const p = port(id)
    return `【${p.name}】${p.info}${tail}`
  }

  const visitPort = useCallback(
    (id: string) => {
      const revisited = visited.includes(id)
      visitStop(voyageN, id)
      setFocus(id)
      setNote(noteFor(id, revisited ? '（这回再看一遍，说不定有新发现。）' : ''))
      sound('gem')
    },
    // noteFor 只依赖纯数据，不需要进依赖
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visited, visitStop, voyageN, sound],
  )

  const nextPort = useCallback(() => {
    const next = voyage.stops.find((s) => !visited.includes(s))
    if (next === undefined) {
      notify('这一程的航线已经走完了')
      return
    }
    visitPort(next)
  }, [voyage.stops, visited, visitPort, notify])

  const prevPort = useCallback(() => {
    const idx = focus === null ? -1 : voyage.stops.indexOf(focus)
    const prev = idx > 0 ? voyage.stops[idx - 1] : voyage.stops[0]
    setFocus(prev)
    setNote(noteFor(prev))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, voyage.stops])

  const resetRoute = useCallback(() => {
    setFocus(null)
    setNote(null)
    notify('想重新走，就从头再点一遍吧')
  }, [notify])

  const selectVoyage = useCallback((n: number) => {
    setVoyageN(n)
    setFocus(null)
    setNote(null)
    setModal(null)
  }, [])

  /* ---------- 走完航线 → 这一程的动物进图鉴 ---------- */
  const unlockKeyRef = useRef('')
  const unlockedAnimals = progress.animals
  useEffect(() => {
    if (visited.length < voyage.stops.length) return
    const ids = voyage.animals.map((a) => a.id)
    if (ids.every((id) => unlockedAnimals.includes(id))) return
    const key = `${voyageN}:${ids.join(',')}`
    if (unlockKeyRef.current === key) return
    unlockKeyRef.current = key
    unlockAnimals(ids)
    notify('航线走完，这一程的动物朋友加入图鉴了')
  }, [voyageN, voyage, visited.length, unlockedAnimals, unlockAnimals, notify])

  /* ---------- 动物详情：Esc 关闭 ---------- */
  useEffect(() => {
    if (!sheetAnimal) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetAnimal(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheetAnimal])

  /* ---------- 「找一找」任务：目标画在地图上 ---------- */
  const seekTask =
    voyage.task.kind === 'seek' && !taskDone
      ? {
          kind: (voyage.task.target ?? 'giraffe') as 'giraffe' | 'stele',
          done: false,
          onHit: () => {
            completeTask(voyageN)
            sound('win')
            notify(voyage.task.praise)
          },
        }
      : null

  const animalUnlockedCount = voyage.animals.filter((a) =>
    progress.animals.includes(a.id),
  ).length

  /* ---------- 弹层文案 ---------- */
  const backToMap = (
    <button type="button" className="btn btn--go btn--block" onClick={closeModal}>
      {voyage.task.kind === 'seek' && !taskDone && modal === 'task' ? '去地图上找' : '回到航海图'}
    </button>
  )

  return (
    <div className="page">
      <TopBar
        stars={stars}
        starTotal={VOYAGES.length * 3}
        badges={badges}
        badgeTotal={VOYAGES.length}
        animals={progress.animals.length}
        animalTotal={ALL_ANIMAL_IDS.length}
        sound={progress.sound}
        onToggleSound={() => setSound(!progress.sound)}
        onOpenCodex={() => setModal('codex')}
        onOpenTimeline={() => setModal('timeline')}
      />

      <div className="stage">
        <div className="stage__main">
          <MapBoard
            voyage={voyage}
            visited={visited}
            focus={focus}
            onPortClick={visitPort}
            onNext={nextPort}
            onPrev={prevPort}
            onReset={resetRoute}
            seek={seekTask}
            tabs={null}
          />
          {note ? <PortNote text={note} /> : null}
        </div>

        <aside className="panel">
          <Dossier
            voyage={voyage}
            visited={visited}
            focus={focus}
            onSelectStop={visitPort}
          />
        </aside>
      </div>

      <div className="below">
        <GoalsCard
          voyage={voyage}
          explored={explored}
          taskDone={taskDone}
          quizDone={quizDone}
          animalUnlocked={animalUnlockedCount}
          animalTotal={voyage.animals.length}
          onExplore={nextPort}
          onTask={() => setModal('task')}
          onQuiz={() => setModal('quiz')}
          onStory={() => setModal('story')}
          onCodex={() => setModal('codex')}
        />
        <VoyageTabs current={voyageN} onSelect={selectVoyage} done={doneByVoyage} />
      </div>
      <SiteFooter />

      {/* ---------- 弹层：任务 ---------- */}
      <Modal open={modal === 'task'} title="航海任务" onClose={closeModal} footer={backToMap}>
        <TaskCard
          voyage={voyage}
          done={taskDone}
          seekDone={taskDone}
          sound={sound}
          notify={notify}
          onDone={() => completeTask(voyageN)}
        />
      </Modal>

      {/* ---------- 弹层：问答 ---------- */}
      <Modal open={modal === 'quiz'} title="知识小问答" onClose={closeModal} footer={backToMap}>
        <QuizCard
          voyage={voyage}
          done={quizDone}
          onDone={() => completeQuiz(voyageN)}
          sound={sound}
          notify={notify}
        />
      </Modal>

      {/* ---------- 弹层：趣事 ---------- */}
      <Modal
        open={modal === 'story'}
        onClose={closeModal}
        footer={
          <button type="button" className="btn btn--go btn--block" onClick={closeModal}>
            读完啦
          </button>
        }
      >
        <StoryCard voyage={voyage} />
      </Modal>

      {/* ---------- 弹层：图鉴 ---------- */}
      <Modal open={modal === 'codex'} title="航海图鉴" size="lg" onClose={closeModal}>
        <Collection
          progress={progress}
          onOpenAnimal={(id) => setSheetAnimal(ANIMAL_MAP[id] ?? null)}
        />
      </Modal>

      {/* ---------- 弹层：年表 ---------- */}
      <Modal open={modal === 'timeline'} title="七次远航年表" size="lg" onClose={closeModal}>
        <Timeline current={voyageN} />
      </Modal>

      <AnimalSheet animal={sheetAnimal} onClose={() => setSheetAnimal(null)} />
      <Toast message={message} />
    </div>
  )
}