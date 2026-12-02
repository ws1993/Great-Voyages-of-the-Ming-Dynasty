import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { JSX } from 'react'

import { ALL_ANIMAL_IDS, ANIMAL_MAP, VOYAGES } from './data/voyages'
import type { Animal } from './data/voyages'
import { port } from './data/ports'

import { MapBoard } from './components/MapBoard'
import { TopBar, VoyageDock } from './components/Hero'
import { GoalsCard } from './components/GoalsCard'
import type { NextStep } from './components/GoalsCard'
import { Modal } from './components/Modal'
import {
  AnimalSheet,
  Collection,
  PortNote,
  StoryCard,
  Timeline,
  LogList,
  Toast,
  AboutSheet,
} from './components/Panels'
import { useMotionPreference } from './lib/motion'
import { Handbook } from './components/Handbook'
import { QuizCard, TaskCard } from './components/Games'

import { useAnimalSound, useProgress, useSound, useToast } from './lib/hooks'

/** 可以用弹层打开的内容种类；null 表示没有弹层 */
type ModalKind = 'task' | 'quiz' | 'story' | 'codex' | 'timeline' | 'log' | 'about' | null

export default function App(): JSX.Element {
  const {
    progress,
    setSound,
    setVoyage,
    visitStop,
    completeTask,
    completeQuiz,
    unlockAnimals,
    addLog,
    resetVoyage,
  } = useProgress()
  const { motionOn, systemReduced, setMotion } = useMotionPreference()
  const { play: sound } = useSound(progress.sound)
  const { message, notify } = useToast()
  const handleAnimalSoundMuted = useCallback(() => {
    notify('声音已关闭，点右上角喇叭打开声音就能听叫声啦')
  }, [notify])
  const {
    playingId: playingAnimalId,
    toggle: toggleAnimalSound,
    stop: stopAnimalSound,
  } = useAnimalSound(progress.sound, handleAnimalSoundMuted)

  /* ---------- 界面状态 ---------- */
  // 初始航次取自存档：刷新后回到上次看到的那一程
  const [voyageN, setVoyageN] = useState(() => {
    const saved = progress.voyage
    return saved >= 1 && saved <= VOYAGES.length ? saved : 1
  })
  const [focus, setFocus] = useState<string | null>(null)
  /** 点过地名之后才出现的知识条；null = 不占版面 */
  const [note, setNote] = useState<string | null>(null)
  const [sheetAnimal, setSheetAnimal] = useState<Animal | null>(null)
  const [modal, setModal] = useState<ModalKind>(null)
  /** 航次选择浮层：默认收起，不占版面高度 */
  const [voyageOpen, setVoyageOpen] = useState(false)

  const voyage = VOYAGES[voyageN - 1]
  /** 历史足迹：只增不减，星星 / 徽章 / 图鉴都看这一份 */
  const visited = progress.visited[voyageN] ?? []
  /** 本轮探索：地图上的船、进度条看这一份，「重新开始」只清它 */
  const run = progress.run[voyageN] ?? []
  const explored = run.length
  const taskDone = progress.taskDone[voyageN] === true
  const quizDone = progress.quizDone[voyageN] === true

  const closeModal = useCallback(() => {
    stopAnimalSound()
    setModal(null)
  }, [stopAnimalSound])

  const closeAnimalSheet = useCallback(() => {
    stopAnimalSound()
    setSheetAnimal(null)
  }, [stopAnimalSound])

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
      const revisited = run.includes(id)
      visitStop(voyageN, id)
      setFocus(id)
      setNote(noteFor(id, revisited ? '（这回再看一遍，说不定有新发现。）' : ''))
      sound('gem')
    },
    // noteFor 只依赖纯数据，不需要进依赖
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [run, visitStop, voyageN, sound],
  )

  const nextPort = useCallback(() => {
    const next = voyage.stops.find((s) => !run.includes(s))
    if (next === undefined) {
      notify('这一程的航线已经走完了')
      return
    }
    visitPort(next)
  }, [voyage.stops, run, visitPort, notify])

  const prevPort = useCallback(() => {
    const idx = focus === null ? -1 : voyage.stops.indexOf(focus)
    const prev = idx > 0 ? voyage.stops[idx - 1] : voyage.stops[0]
    setFocus(prev)
    setNote(noteFor(prev))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, voyage.stops])

  /** 「重新开始」：船回起点 + 本轮探索清零；历史足迹不动，星星与徽章留着 */
  const resetRoute = useCallback(() => {
    setFocus(null)
    setNote(null)
    resetVoyage(voyageN)
    notify('从头再走一遍，已经拿到的星星和徽章都留着')
  }, [notify, resetVoyage, voyageN])

  const selectVoyage = useCallback(
    (n: number) => {
      setVoyageN(n)
      setVoyage(n) // 存进存档：刷新后回到这一程
      setFocus(null)
      setNote(null)
      setModal(null)
      // 选完这一程就把浮层收起，把高度还给地图
      setVoyageOpen(false)
    },
    [setVoyage],
  )

  /* ---------- 「下一步」：全页唯一的主动作，由进度自动推导 ---------- */
  // 下一个还没去过的站点：地图上的声呐引导与主按钮都指向它
  const nextStopId = useMemo(
    () => voyage.stops.find((s) => !run.includes(s)) ?? null,
    [voyage.stops, run],
  )

  const nextStep = useMemo<NextStep>(() => {
    const total = voyage.stops.length
    if (explored < total) {
      const p = nextStopId ? port(nextStopId) : null
      return {
        kind: 'explore',
        kicker: explored === 0 ? '第一步 · 出发' : `第 ${explored + 1} 站 / 共 ${total} 站`,
        label: p ? `开往 ${p.name}` : '继续航行',
        hint: p ? `今${p.modern} · 也可以直接点地图上闪动的港口` : '点地图上的港口继续探索',
        onGo: nextPort,
      }
    }
    if (!taskDone) {
      return {
        kind: 'task',
        kicker: '航线已走完 · 还剩任务',
        label: voyage.task.title,
        hint: '玩一个小游戏，通关就拿一颗星',
        onGo: () => setModal('task'),
      }
    }
    if (!quizDone) {
      return {
        kind: 'quiz',
        kicker: '只差最后一步',
        label: '回答这一程的小问答',
        hint: '答对后本程三星齐，徽章进图鉴',
        onGo: () => setModal('quiz'),
      }
    }
    const nextVoyage = voyageN < VOYAGES.length ? voyageN + 1 : null
    return {
      kind: 'done',
      kicker: '本程三星已齐',
      label: nextVoyage ? `去第 ${nextVoyage} 次远航` : '七程全部完成，去翻图鉴',
      hint: nextVoyage ? '这段航线的故事已经收好，接着下一程' : '所有航次都走完了，看看收齐的徽章',
      onGo: () => (nextVoyage ? selectVoyage(nextVoyage) : setModal('codex')),
    }
  }, [voyage, explored, nextStopId, taskDone, quizDone, nextPort, voyageN, selectVoyage])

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
    // 先记一条「航线走完」，再让每只新动物各自入册（unlockAnimals 内部逐只写日志）
    addLog({ ts: Date.now(), kind: 'route', voyage: voyageN })
    unlockAnimals(ids, voyageN)
    notify('航线走完，这一程的动物朋友加入图鉴了')
  }, [voyageN, voyage, visited.length, unlockedAnimals, unlockAnimals, addLog, notify])

  /* ---------- 三项齐备 → 点亮徽章，记一条史册 ---------- */
  const badgeKeyRef = useRef('')
  useEffect(() => {
    const routeDone = visited.length >= voyage.stops.length
    const allDone = routeDone && taskDone && quizDone
    if (!allDone) return
    const key = String(voyageN)
    if (badgeKeyRef.current === key) return
    // 已存过的徽章不再重复记（刷新后重进同一程也不会刷日志）
    if (progress.log.some((e) => e.kind === 'badge' && e.voyage === voyageN)) {
      badgeKeyRef.current = key
      return
    }
    badgeKeyRef.current = key
    addLog({ ts: Date.now(), kind: 'badge', voyage: voyageN })
  }, [voyageN, voyage.stops.length, visited.length, taskDone, quizDone, progress.log, addLog])

  /* ---------- 动物详情：Esc 关闭 ---------- */
  useEffect(() => {
    if (!sheetAnimal) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAnimalSheet()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheetAnimal, closeAnimalSheet])
  /* ---------- 航次浮层：键盘 V 呼出 ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // 只在没有输入框焦点、也没开弹层时接管，避免误触
      if (e.key !== 'v' && e.key !== 'V') return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable) return
      if (modal !== null) return
      e.preventDefault()
      setVoyageOpen((v) => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modal])

  const toggleVoyage = useCallback(() => setVoyageOpen((v) => !v), [])
  const closeVoyage = useCallback(() => setVoyageOpen(false), [])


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

  const handleDossierAnimal = useCallback(
    (id: string, unlocked: boolean) => {
      const info = ANIMAL_MAP[id]
      if (!info) return
      if (unlocked) {
        setSheetAnimal(info)
      } else {
        notify(`走完这一程全部站点，就能解锁${info.name}的图鉴卡片`)
      }
    },
    [notify],
  )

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
        voyageN={voyageN}
        voyageOpen={voyageOpen}
        onToggleVoyage={toggleVoyage}
        motion={motionOn}
        systemReducedMotion={systemReduced}
        onToggleMotion={() => setMotion(!motionOn)}
        onOpenCodex={() => setModal('codex')}
        onOpenTimeline={() => setModal('timeline')}
        onOpenLog={() => setModal('log')}
        onOpenAbout={() => setModal('about')}
      />

      <div className="stage">
        <div className="stage__main">
          <MapBoard
            voyage={voyage}
            visited={run}
            focus={focus}
            onPortClick={visitPort}
            onNext={nextPort}
            onPrev={prevPort}
            onReset={resetRoute}
            seek={seekTask}
            nextTarget={nextStopId}
          />
          {note ? <PortNote text={note} /> : null}
        </div>

        <aside className="panel">
          <GoalsCard
            voyage={voyage}
            next={nextStep}
            explored={explored}
            routeDone={visited.length >= voyage.stops.length}
            taskDone={taskDone}
            quizDone={quizDone}
            animalUnlocked={animalUnlockedCount}
            animalTotal={voyage.animals.length}
            onTask={() => setModal('task')}
            onQuiz={() => setModal('quiz')}
            onStory={() => setModal('story')}
            onCodex={() => setModal('codex')}
          />
          <Handbook
            voyage={voyage}
            visited={run}
            focus={focus}
            unlockedAnimals={progress.animals}
            onSelectStop={visitPort}
            onSelectAnimal={handleDossierAnimal}
          />
        </aside>
      </div>

      {/* 航次选择：默认收起，顶栏「航次」按钮或键盘 V 呼出 */}
      <VoyageDock
        open={voyageOpen}
        current={voyageN}
        onSelect={selectVoyage}
        onClose={closeVoyage}
        done={doneByVoyage}
      />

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
          playingAnimalId={playingAnimalId}
          onOpenAnimal={(id) => {
            stopAnimalSound()
            setSheetAnimal(ANIMAL_MAP[id] ?? null)
          }}
          onToggleAnimalSound={toggleAnimalSound}
        />
      </Modal>

      {/* ---------- 弹层：年表 ---------- */}
      <Modal open={modal === 'timeline'} title="七次远航年表" size="lg" onClose={closeModal}>
        <Timeline current={voyageN} />
      </Modal>

      {/* ---------- 弹层：航海日志（存在本地，刷新不丢） ---------- */}
      <Modal open={modal === 'log'} title="航海日志" onClose={closeModal}>
        <LogList log={progress.log} />
      </Modal>

      {/* ---------- 弹层：关于本站（原页脚两行说明 + 玩法/存档说明） ---------- */}
      <Modal open={modal === 'about'} title="关于本站" size="lg" onClose={closeModal}>
        <AboutSheet />
      </Modal>

      <AnimalSheet
        animal={sheetAnimal}
        playingId={playingAnimalId}
        onToggleSound={toggleAnimalSound}
        onClose={closeAnimalSheet}
      />
      <Toast message={message} />
    </div>
  )
}