/**
 * 动效偏好开关
 *
 * 默认尊重系统「减少动效」设置；但地图的海浪与海洋动物是本作的视觉主体，
 * 很多机器的系统「减少动效」常年开着，用户会以为「根本没做动效」。
 * 所以给一个显式开关，把选择权交回用户，并在有系统偏好时**主动提示一次**。
 *
 * 实现方式：只在 <html> 上写 data-motion="on"，
 * 样式层用 html[data-motion='on'] 覆盖 @media (prefers-reduced-motion) 的压制。
 * 不碰任何组件动画代码，可随时整体撤销。
 */

import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'zhenghe_motion'

/** 系统是否要求减少动效 */
export function systemPrefersReduced(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function readStored(): boolean | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === 'on') return true
    if (raw === 'off') return false
  } catch {
    // 隐私模式读不了 localStorage：当作没存过
  }
  return null
}

export interface MotionPreference {
  /** 动效是否开启（默认 = 系统偏好的反义） */
  motionOn: boolean
  /** 系统是否要求减少动效（用来提示「为什么默认是静止的」） */
  systemReduced: boolean
  /** 用户是否已经表过态（表过态就不再提示） */
  decided: boolean
  setMotion: (on: boolean) => void
}

export function useMotionPreference(): MotionPreference {
  const systemReduced = systemPrefersReduced()

  const [motionOn, setMotionOn] = useState<boolean>(() => {
    const stored = readStored()
    if (stored !== null) return stored
    return !systemPrefersReduced()
  })

  // 写回 <html>，样式层据此决定要不要覆盖媒体查询
  useEffect(() => {
    const root = document.documentElement
    if (motionOn) root.setAttribute('data-motion', 'on')
    else root.removeAttribute('data-motion')
  }, [motionOn])

  const setMotion = useCallback((on: boolean) => {
    setMotionOn(on)
    try {
      window.localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off')
    } catch {
      // 写不进去就只在本次会话生效，不报错
    }
  }, [])

  return {
    motionOn,
    systemReduced,
    decided: readStored() !== null,
    setMotion,
  }
}
