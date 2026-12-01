#!/usr/bin/env node
/**
 * 美术素材与槽位契约自动校验脚本（npm run check:art）
 *
 * 核验内容：
 * 1. src/lib/art.tsx 的 ART_SLOTS（48 项）与 docs/ART-ASSETS.md §10 清单严格一致；
 * 2. src/assets/pictures/ 下无大写、无空格、无未知槽位、无同 id 多扩展名冲突；
 * 3. 已落盘素材单图体积 < 120KB；
 * 4. SVG 素材满足：viewBox 尺寸匹配、标签闭合、含 body/outline 分组、含 #5A402C 描边、
 *    零 <text>/<tspan>、零渐变与滤镜、零纯黑 #000000；
 * 5. icon.gem.svg 满足 §4.1 单色可着色专条（仅 #FFFDF6 填充 + #5A402C 描边，填充与描边分离）。
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ART_TSX = path.join(ROOT, 'src', 'lib', 'art.tsx')
const DOC_MD = path.join(ROOT, 'docs', 'ART-ASSETS.md')
const PIC_DIR = path.join(ROOT, 'src', 'assets', 'pictures')
const MAX_BYTES = 120 * 1024
const EXTS = new Set(['.svg', '.png', '.webp'])

const errors = []
const warnings = []

/* ---------- 1. 解析代码槽位表 ---------- */
const artSrc = fs.readFileSync(ART_TSX, 'utf8')
const slotRegex =
  /\{\s*id:\s*'([^']+)',\s*group:\s*'([^']+)',\s*width:\s*(\d+),\s*height:\s*(\d+),\s*label:\s*'([^']+)'\s*\}/g
const codeSlots = new Map()
for (const m of artSrc.matchAll(slotRegex)) {
  codeSlots.set(m[1], {
    id: m[1],
    group: m[2],
    width: Number(m[3]),
    height: Number(m[4]),
    label: m[5],
  })
}

if (codeSlots.size !== 48) {
  errors.push(`src/lib/art.tsx ART_SLOTS 数量应为 48，当前解析到 ${codeSlots.size}`)
}

/* ---------- 2. 对齐 docs/ART-ASSETS.md §10 ---------- */
const docSrc = fs.readFileSync(DOC_MD, 'utf8')
const sec10Match = docSrc.match(/## 10\. 素材位 id 全清单[\s\S]*?```text([\s\S]*?)```/)
if (!sec10Match) {
  errors.push('docs/ART-ASSETS.md 未找到 §10 清单代码块')
} else {
  const docIds = sec10Match[1]
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*/, '').trim())
    .filter(Boolean)
    .flatMap((line) => line.split(/\s+/))
    .filter(Boolean)

  const docSet = new Set(docIds)
  for (const id of docSet) {
    if (!codeSlots.has(id)) errors.push(`文档 §10 存在但代码 ART_SLOTS 缺失: ${id}`)
  }
  for (const id of codeSlots.keys()) {
    if (!docSet.has(id)) errors.push(`代码 ART_SLOTS 存在但文档 §10 缺失: ${id}`)
  }
}

/* ---------- 3. 扫描 src/assets/pictures/ ---------- */
if (!fs.existsSync(PIC_DIR)) {
  errors.push('目录不存在: src/assets/pictures/')
} else {
  const entries = fs.readdirSync(PIC_DIR, { withFileTypes: true })
  const foundBySlot = new Map()

  for (const ent of entries) {
    if (ent.isDirectory()) {
      errors.push(`禁止在 src/assets/pictures/ 下建子目录: ${ent.name}`)
      continue
    }
    if (ent.name === 'README.md') continue

    const ext = path.extname(ent.name)
    const base = ent.name.slice(0, -ext.length)

    if (/[A-Z]/.test(ent.name) || /\s/.test(ent.name)) {
      errors.push(`文件名含大写或空格: ${ent.name}`)
    }
    if (!EXTS.has(ext)) {
      errors.push(`不支持的扩展名 (${ext}): ${ent.name}`)
      continue
    }
    if (!codeSlots.has(base)) {
      errors.push(`未知素材位文件名（不在 48 槽位表中）: ${ent.name}`)
      continue
    }
    if (foundBySlot.has(base)) {
      errors.push(`同一素材位存在多份文件冲突: ${foundBySlot.get(base)} 与 ${ent.name}`)
      continue
    }
    foundBySlot.set(base, ent.name)

    const fullPath = path.join(PIC_DIR, ent.name)
    const stat = fs.statSync(fullPath)
    if (stat.size > MAX_BYTES) {
      errors.push(`${ent.name} 体积超标: ${(stat.size / 1024).toFixed(1)}KB > 120KB`)
    }
    if (stat.size === 0) {
      errors.push(`${ent.name} 为空文件`)
    }

    if (ext === '.svg') {
      const rawSvg = fs.readFileSync(fullPath, 'utf8')
      const svg = rawSvg.replace(/<!--[\s\S]*?-->/g, '')
      const slot = codeSlots.get(base)

      // 3.1 viewBox 校验
      const vb = svg.match(/viewBox="\s*0\s+0\s+(\d+)\s+(\d+)\s*"/)
      if (!vb) {
        errors.push(`${ent.name} 缺少标准 viewBox="0 0 W H"`)
      } else {
        const w = Number(vb[1])
        const h = Number(vb[2])
        const squareOk =
          slot.width === slot.height && (w === slot.width || w === 512) && w === h
        const exactOk = w === slot.width && h === slot.height
        if (!exactOk && !squareOk) {
          errors.push(
            `${ent.name} viewBox="0 0 ${w} ${h}" 与规格 ${slot.width}×${slot.height} 不符`,
          )
        }
      }

      // 3.2 成对标签基础闭合检查
      for (const tag of ['svg', 'g', 'defs', 'clipPath']) {
        const openCount = (svg.match(new RegExp(`<${tag}(?=[\\s>])`, 'g')) || []).length
        const selfCloseCount = (svg.match(new RegExp(`<${tag}\\b[^>]*/>`, 'g')) || []).length
        const closeCount = (svg.match(new RegExp(`</${tag}\\s*>`, 'g')) || []).length
        if (openCount - selfCloseCount !== closeCount) {
          errors.push(
            `${ent.name} <${tag}> 标签未配对闭合 (open=${openCount - selfCloseCount}, close=${closeCount})`,
          )
        }
      }

      // 3.3 语义图层检查
      if (!/id=["']body["']/.test(svg) || !/id=["']outline["']/.test(svg)) {
        errors.push(`${ent.name} 缺少 <g id="body"> 或 <g id="outline"> 分组`)
      }

      // 3.4 红线检查：文字 / 渐变 / 滤镜 / 纯黑
      if (/<text[\s>]|<tspan[\s>]/i.test(svg)) {
        errors.push(`${ent.name} 违反红线：包含 <text> 或 <tspan> 文字元素`)
      }
      if (/<linearGradient[\s>]|<radialGradient[\s>]|<filter[\s>]/i.test(svg)) {
        errors.push(`${ent.name} 违反红线：包含渐变或滤镜`)
      }
      if (/#000000\b|#000\b|(?:fill|stroke)\s*=\s*["']black["']/i.test(svg)) {
        errors.push(`${ent.name} 违反红线：使用了纯黑 #000000`)
      }
      if (!/#5a402c\b/i.test(svg)) {
        errors.push(`${ent.name} 未使用标准描边色 #5A402C`)
      }

      // 3.5 icon.gem 单色可着色专条检查
      if (base === 'icon.gem') {
        const hexes = (svg.match(/#[0-9a-fA-F]{6}\b/g) || []).map((c) => c.toUpperCase())
        const allowedGemHex = new Set(['#FFFDF6', '#5A402C'])
        const illegal = [...new Set(hexes)].filter((c) => !allowedGemHex.has(c))
        if (illegal.length > 0) {
          errors.push(`icon.gem.svg 违反 §4.1 单色可着色规定，含多余色值: ${illegal.join(', ')}`)
        }
        // 检查是否存在同一元素同时带实色 fill 与实色 stroke
        const tagMatches = svg.match(/<(path|polygon|rect|circle|ellipse)\b[^>]*>/gi) || []
        for (const el of tagMatches) {
          const hasSolidFill = /fill=["']#FFFDF6["']/i.test(el)
          const hasStroke = /stroke=["']#5A402C["']/i.test(el)
          if (hasSolidFill && hasStroke) {
            errors.push('icon.gem.svg 违反 §4.1：填充与描边合并在同一图元上')
            break
          }
        }
      }
    }
  }

  const missing = [...codeSlots.keys()].filter((id) => !foundBySlot.has(id))
  if (missing.length > 0) {
    warnings.push(`尚有 ${missing.length}/48 个槽位使用内置占位: ${missing.join(', ')}`)
  } else {
    console.log(`✓ 48/48 个美术素材位已全部就位`)
  }

  const sizes = [...foundBySlot.values()].map((name) => ({
    name,
    kb: +(fs.statSync(path.join(PIC_DIR, name)).size / 1024).toFixed(1),
  }))
  sizes.sort((a, b) => b.kb - a.kb)
  if (sizes.length > 0) {
    const top3 = sizes
      .slice(0, 3)
      .map((s) => `${s.name} (${s.kb}KB)`)
      .join(', ')
    console.log(`✓ 已落盘 ${sizes.length} 个文件，最大体积前 3：${top3}`)
  }
}

for (const w of warnings) {
  console.warn(`! 提示: ${w}`)
}

if (errors.length > 0) {
  console.error(`\n✖ 发现 ${errors.length} 项违规：`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}

console.log('✓ 槽位契约、文件命名、尺寸、体积与红线检查全部通过')
