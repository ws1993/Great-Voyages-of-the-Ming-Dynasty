/**
 * 地图数据层
 *
 * 坐标全部在 1200 × 780 的 SVG viewBox 里，按“左上角是南京方向、右下角是东非”的
 * 卡通航海图布局手工调过，保证地名胶囊不会互相压住、航线不会穿过陆地太难看。
 *
 * 想微调某个地点位置：只改这里的 x / y，航线和宝船会自动跟着走。
 */

export interface Port {
  id: string
  /** 明代叫法 */
  name: string
  /** 今地 */
  modern: string
  x: number
  y: number
  /** 地名胶囊放在圆点的上方还是下方 */
  label: 'top' | 'bottom'
  /** 横向微调，避免和邻居撞在一起 */
  dx?: number
  /** 点开地名后给孩子看的小知识 */
  info: string
}

export const PORTS: Record<string, Port> = {
  liujiagang: {
    id: 'liujiagang',
    name: '刘家港',
    modern: '江苏太仓',
    x: 255,
    y: 268,
    label: 'top',
    info: '今江苏太仓。船队在这里集合编队出海，第七次远航时郑和还在此修建天妃宫、立《通番事迹记碑》。',
  },
  changle: {
    id: 'changle',
    name: '长乐',
    modern: '福建福州长乐',
    x: 292,
    y: 372,
    label: 'bottom',
    info: '今福建福州长乐。船队在此太平港驻泊，等候东北季风；南山三峰塔寺的《天妃灵应之记》碑，记下了前六次远航。',
  },
  zhancheng: {
    id: 'zhancheng',
    name: '占城',
    modern: '越南中南部',
    x: 372,
    y: 452,
    label: 'bottom',
    info: '今越南中南部。几乎每次远航的第一站海外之地，郑和在此宣读诏谕、赏赐君长。',
  },
  xianluo: {
    id: 'xianluo',
    name: '暹罗',
    modern: '泰国',
    x: 330,
    y: 530,
    label: 'bottom',
    info: '今泰国。第二、三、六次到访，郑和曾调解暹罗与占城、满剌加等国的纠纷。',
  },
  jiugang: {
    id: 'jiugang',
    name: '旧港',
    modern: '印尼巨港',
    x: 372,
    y: 690,
    label: 'top',
    info: '今印尼苏门答腊巨港。首次回程在此剿灭海盗陈祖义，海道由此清宁；郑和奏请封施进卿为旧港宣慰使。',
  },
  manlajia: {
    id: 'manlajia',
    name: '满剌加',
    modern: '马六甲',
    x: 412,
    y: 545,
    label: 'bottom',
    info: '今马六甲。第三次在此设「官厂」，立排栅城垣、四门更鼓楼与仓库，是船队最重要的中转基地。',
  },
  xilan: {
    id: 'xilan',
    name: '锡兰山',
    modern: '斯里兰卡',
    x: 712,
    y: 578,
    label: 'bottom',
    info: '今斯里兰卡。第二次在此布施佛寺、立三种文字的《布施锡兰山佛寺碑》；第三次发生锡兰山王亚烈苦奈儿事件。',
  },
  guli: {
    id: 'guli',
    name: '古里',
    modern: '印度卡利卡特',
    x: 632,
    y: 498,
    label: 'top',
    dx: 20,
    info: '今印度卡利卡特。前三次航行的西端终点，郑和在此封其王、建亭立碑；第七次远航郑和于返程时在此病逝。',
  },
  liushan: {
    id: 'liushan',
    name: '溜山',
    modern: '马尔代夫',
    x: 660,
    y: 620,
    label: 'bottom',
    dx: 20,
    info: '今马尔代夫群岛。横渡印度洋前往东非途中的重要停靠点。',
  },
  hulumosi: {
    id: 'hulumosi',
    name: '忽鲁谟斯',
    modern: '霍尔木兹',
    x: 872,
    y: 358,
    label: 'top',
    info: '今波斯湾霍尔木兹一带。第四次起船队才抵达，是西洋最热闹的大港口之一，曾进贡狮子、金钱豹、珍珠。',
  },
  adan: {
    id: 'adan',
    name: '阿丹',
    modern: '也门亚丁',
    x: 838,
    y: 452,
    label: 'bottom',
    info: '今也门亚丁。第四、五、六、七次到访，曾进贡麒麟等珍禽。',
  },
  tianfang: {
    id: 'tianfang',
    name: '天方',
    modern: '沙特麦加',
    x: 790,
    y: 318,
    label: 'top',
    info: '今沙特麦加。第七次远航时由分船队前往，是郑和船队到达的著名伊斯兰圣地。',
  },
  mugudushu: {
    id: 'mugudushu',
    name: '木骨都束',
    modern: '索马里摩加迪沙',
    x: 1018,
    y: 568,
    label: 'top',
    dx: -16,
    info: '今索马里摩加迪沙。第五次起多次到访，曾进贡花福鹿、狮子。',
  },
  bulawa: {
    id: 'bulawa',
    name: '卜剌哇',
    modern: '索马里巴拉韦',
    x: 1052,
    y: 628,
    label: 'bottom',
    info: '今索马里巴拉韦一带。第五次到访，进贡千里骆驼与鸵鸡（鸵鸟）。',
  },
  malin: {
    id: 'malin',
    name: '麻林',
    modern: '肯尼亚马林迪',
    x: 1148,
    y: 462,
    label: 'bottom',
    info: '今肯尼亚马林迪。第四次首次抵达东非即到此；1415 年遣使来华进献「麒麟」（长颈鹿）。',
  },
  manbasa: {
    id: 'manbasa',
    name: '幔八萨',
    modern: '肯尼亚蒙巴萨',
    x: 1112,
    y: 660,
    label: 'bottom',
    info: '今肯尼亚蒙巴萨。第六次远航到达的东非港口之一。',
  },
  zhubu: {
    id: 'zhubu',
    name: '竹步',
    modern: '索马里朱巴河',
    x: 1000,
    y: 660,
    label: 'bottom',
    info: '今索马里朱巴河一带。第四、六、七次航程中提到的东非地点。',
  },
  banggelac: {
    id: 'banggelac',
    name: '榜葛剌',
    modern: '孟加拉',
    x: 700,
    y: 396,
    label: 'top',
    info: '今孟加拉一带。第四、六次到访，曾向明朝进贡长颈鹿等。',
  },
}

export const PORT_LIST: Port[] = Object.values(PORTS)

/** 取地点，找不到就抛错，避免静默画出错误的图 */
export function port(id: string): Port {
  const p = PORTS[id]
  if (!p) throw new Error(`未知的地名 id: ${id}`)
  return p
}

/**
 * 相邻两站之间画一条微微弯曲的弧线（二次贝塞尔），
 * 让航线看起来像手绘的海图，而不是直尺连出来的直线。
 */
export function legPath(fromId: string, toId: string): string {
  const a = port(fromId)
  const b = port(toId)
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  // 弯曲程度随距离变化，但封顶，避免长出奇怪的鼓包
  const bend = Math.min(58, len * 0.16)
  const mx = (a.x + b.x) / 2 - (dy / len) * bend
  const my = (a.y + b.y) / 2 + (dx / len) * bend
  return `M${a.x} ${a.y} Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x} ${b.y}`
}

/** 把整条航线拼成一条 path（用于“其他航次”的浅色底图） */
export function fullRoutePath(stops: string[]): string {
  if (stops.length < 2) return ''
  return stops
    .slice(1)
    .map((id, i) => {
      const seg = legPath(stops[i], id)
      // 第一条保留 M，其余去掉 M 变成续接
      return i === 0 ? seg : seg.replace(/^M[^Q]+/, '')
    })
    .join(' ')
}

/** 分段航线：每一段单独一条 path，方便逐段点亮 */
export function legPaths(stops: string[]): string[] {
  const out: string[] = []
  for (let i = 1; i < stops.length; i++) out.push(legPath(stops[i - 1], stops[i]))
  return out
}