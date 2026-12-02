/**
 * 地图数据层（标准地理方位：上北下南、左西右东）
 *
 * 坐标全部在 1200 × 780 的 SVG viewBox 里，与 src/components/map/mapGeometry.ts 的
 * 真实方位手绘海岸线精准对齐；所有地名胶囊均朝开阔侧展开，与航线、宝船及陆地零压盖。
 */

export type PortLabelDir = 'top' | 'bottom' | 'left' | 'right'

export interface Port {
  id: string
  /** 明代叫法 */
  name: string
  /** 今地 */
  modern: string
  x: number
  y: number
  /** 地名胶囊相对圆点的四向摆放 */
  label: PortLabelDir
  dx?: number
  dy?: number
  info: string
}

export const PORTS: Record<string, Port> = {
  /* ---------- 中国东南沿海（东 · 右上） ---------- */
  liujiagang: {
    id: 'liujiagang',
    name: '刘家港',
    modern: '江苏太仓',
    x: 1126,
    y: 174,
    // 放在左侧陆地上方，避开停泊在港口的宝船
    label: 'left',
    dx: -6,
    info: '今江苏太仓。船队在这里集合编队出海，第七次远航时郑和还在此重修天妃宫、立《通番事迹记碑》。',
  },
  changle: {
    id: 'changle',
    name: '长乐',
    modern: '福建福州长乐',
    x: 1084,
    y: 256,
    label: 'left',
    dx: -4,
    info: '今福建福州长乐。船队在此太平港驻泊，等候东北季风；南山天妃宫的《天妃灵应之记》碑，碑文自称「迨今七次」，追记历次远航。',
  },

  /* ---------- 东南亚（中南半岛、马来半岛、苏门答腊） ---------- */
  zhancheng: {
    id: 'zhancheng',
    name: '占城',
    modern: '越南中南部',
    x: 916,
    y: 404,
    label: 'right',
    dx: 4,
    info: '今越南中南部。几乎每次远航的第一站海外之地，郑和在此宣读诏谕、赏赐君长。',
  },
  xianluo: {
    id: 'xianluo',
    name: '暹罗',
    modern: '泰国',
    x: 840,
    y: 420,
    label: 'top',
    dy: -4,
    info: '今泰国。第二、三、六次到访，郑和曾调解暹罗与占城、满剌加等国的纠纷。',
  },
  manlajia: {
    id: 'manlajia',
    name: '满剌加',
    modern: '马六甲',
    x: 832,
    y: 536,
    // 放在西侧马六甲海峡开阔水面，避开东侧占城→旧港航线
    label: 'left',
    dx: -6,
    info: '今马六甲。第三次在此设「官厂」，立排栅城垣、四门更鼓楼与仓库，是船队最重要的中转基地。',
  },
  jiugang: {
    id: 'jiugang',
    name: '旧港',
    modern: '印尼巨港',
    x: 850,
    y: 662,
    label: 'bottom',
    dy: 6,
    info: '今印尼苏门答腊巨港。首次回程在此剿灭海盗陈祖义，海道由此清宁；郑和奏请封施进卿为旧港宣慰使。',
  },

  /* ---------- 南亚（印度半岛、斯里兰卡、马尔代夫） ---------- */
  banggelac: {
    id: 'banggelac',
    name: '榜葛剌',
    modern: '孟加拉',
    x: 690,
    y: 266,
    label: 'top',
    dy: -2,
    info: '今孟加拉一带。第四、六次到访，曾向明朝进贡长颈鹿等。',
  },
  guli: {
    id: 'guli',
    name: '古里',
    modern: '印度卡利卡特',
    x: 540,
    y: 416,
    label: 'left',
    dx: -4,
    info: '今印度卡利卡特。前三次航行的主要目的地，郑和在此封其王、建亭立碑；第七次远航郑和于返程时在此病逝。',
  },
  xilan: {
    id: 'xilan',
    name: '锡兰山',
    modern: '斯里兰卡',
    x: 626,
    y: 526,
    label: 'right',
    dx: 6,
    info: '今斯里兰卡。第二次在此布施佛寺、立三种文字的《布施锡兰山佛寺碑》；第三次发生锡兰山王亚烈苦奈儿事件。',
  },
  liushan: {
    id: 'liushan',
    name: '溜山',
    modern: '马尔代夫',
    x: 514,
    y: 550,
    label: 'left',
    dx: -4,
    info: '今马尔代夫群岛。横渡印度洋前往东非途中的重要停靠点。',
  },

  /* ---------- 阿拉伯半岛（波斯湾、红海、亚丁湾） ---------- */
  hulumosi: {
    id: 'hulumosi',
    name: '忽鲁谟斯',
    modern: '霍尔木兹',
    x: 406,
    y: 222,
    label: 'top',
    dy: -2,
    info: '今波斯湾霍尔木兹一带。第四次起船队才抵达，是西洋最热闹的大港口之一，曾进贡狮子、金钱豹、珍珠。',
  },
  tianfang: {
    id: 'tianfang',
    name: '天方',
    modern: '沙特麦加',
    x: 222,
    y: 268,
    label: 'left',
    dx: -4,
    info: '今沙特麦加。第七次远航时由分船队前往，是郑和船队到达的著名伊斯兰圣地。',
  },
  adan: {
    id: 'adan',
    name: '阿丹',
    modern: '也门亚丁',
    x: 288,
    y: 378,
    label: 'bottom',
    dy: 2,
    info: '今也门亚丁。第四、五、六、七次到访，曾进贡麒麟等珍禽。',
  },

  /* ---------- 东非海岸（由北向南真实纬度排列） ---------- */
  mugudushu: {
    id: 'mugudushu',
    name: '木骨都束',
    modern: '索马里摩加迪沙',
    x: 196,
    y: 484,
    label: 'right',
    dx: 4,
    info: '今索马里摩加迪沙。第五次起多次到访，曾进贡花福鹿、狮子。',
  },
  bulawa: {
    id: 'bulawa',
    name: '卜剌哇',
    modern: '索马里巴拉韦',
    x: 176,
    y: 534,
    label: 'right',
    dx: 4,
    info: '今索马里巴拉韦一带。第五次到访，进贡千里骆驼与鸵鸡（鸵鸟）。',
  },
  zhubu: {
    id: 'zhubu',
    name: '竹步',
    modern: '索马里朱巴河',
    x: 158,
    y: 584,
    label: 'right',
    dx: 4,
    info: '今索马里朱巴河一带。第四、六、七次航程中提到的东非地点。',
  },
  malin: {
    id: 'malin',
    name: '麻林',
    modern: '肯尼亚马林迪',
    x: 140,
    y: 634,
    label: 'right',
    dx: 4,
    info: '今肯尼亚马林迪。第四次首次抵达东非即到此；1415 年遣使来华进献「麒麟」（长颈鹿）。',
  },
  manbasa: {
    id: 'manbasa',
    name: '幔八萨',
    modern: '肯尼亚蒙巴萨',
    x: 124,
    y: 684,
    label: 'right',
    dx: 4,
    info: '今肯尼亚蒙巴萨。第六次远航到达的东非港口之一。',
  },
}

export const PORT_LIST: Port[] = Object.values(PORTS)

export function port(id: string): Port {
  const p = PORTS[id]
  if (!p) throw new Error(`未知的地名 id: ${id}`)
  return p
}

/**
 * 相邻两站之间的手绘弧线（二次贝塞尔）：
 * 自东向西航行时向南侧海面微弯，避开半岛尖端不穿陆地。
 */
export function legPath(fromId: string, toId: string): string {
  const a = port(fromId)
  const b = port(toId)
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const bend = Math.min(54, len * 0.16)
  const mx = (a.x + b.x) / 2 + (dy / len) * bend
  const my = (a.y + b.y) / 2 - (dx / len) * bend
  return `M${a.x} ${a.y} Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x} ${b.y}`
}

export function fullRoutePath(stops: string[]): string {
  if (stops.length < 2) return ''
  return stops
    .slice(1)
    .map((id, i) => {
      const seg = legPath(stops[i], id)
      return i === 0 ? seg : seg.replace(/^M[^Q]+/, '')
    })
    .join(' ')
}

export function legPaths(stops: string[]): string[] {
  const out: string[] = []
  for (let i = 1; i < stops.length; i++) out.push(legPath(stops[i - 1], stops[i]))
  return out
}
