import { useEffect, useRef } from 'react'
import type { JSX, ReactNode } from 'react'

/**
 * 通用弹层：任务、问答、趣事、图鉴、年表都从这里打开。
 *
 * 约定：
 * - 点遮罩、点右上角 ✕、按 Esc 都能关闭；
 * - 打开时锁住页面滚动，焦点先落到关闭按钮（键盘用户不会迷路）；
 * - 标题可选：内容里自带小标题的（如「我的航海图鉴」）就不重复给标题。
 */
export function Modal({
  open,
  title,
  size = 'md',
  onClose,
  children,
  footer,
  escClosable = true,
}: {
  open: boolean
  title?: string
  size?: 'md' | 'lg' | 'wide'
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  /**
   * 上层是否还压着更靠前的弹层（如动物 / 徽章详情）。
   * 那种时候 Esc 只该关掉最上面那层：传 false 让本弹层让位，
   * 否则一次 Esc 会把「详情 + 图鉴」两层一起关掉。
   */
  escClosable?: boolean
}): JSX.Element | null {
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const cardRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      // 上层压着详情弹层时，Esc 交给详情处理，本层不要跟着关
      if (e.key === 'Escape' && escClosable) onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    // 焦点放到弹层容器上：键盘用户 Tab 即可到关闭按钮，且不出现刺眼的焦点环
    cardRef.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open, onClose, escClosable])

  if (!open) return null

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div
        ref={cardRef}
        className={'modal__card' + (size === 'md' ? '' : ' modal__card--' + size)}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          {title ? <h2 className="modal__title">{title}</h2> : <span />}
          <button
            ref={closeRef}
            type="button"
            className="modal__close"
            onClick={onClose}
            aria-label="关闭"
          >
            ✕
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {footer ? <div className="modal__foot">{footer}</div> : null}
      </div>
    </div>
  )
}