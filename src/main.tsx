/**
 * 入口文件：挂载 React 根节点，并按顺序加载样式
 *
 * 样式顺序有意义：先设计变量，再基础排版，接着布局 / 面板 / 游戏 / 地图，
 * 后面的文件可以覆盖前面的同名规则。
 */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App'
import './styles/tokens.css'
import './styles/base.css'
import './styles/layout.css'
import './styles/panels.css'
import './styles/games.css'
import './styles/map.css'
import './styles/handbook.css'
import './styles/motion.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)