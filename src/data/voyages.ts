/**
 * 内容数据层 —— 郑和七下西洋
 *
 * 这里的每一段文字都面向 5–9 岁孩子：句子短、少用生词、地名同时给出明代叫法和今地。
 * 史料依据集中写在 fact（详细档案）里，给家长和老师看；
 * 给孩子看的是 events（三句话讲清重要事件）与 story（一个能记住的趣事）。
 *
 * ⚠️ 改动内容时请注意：
 * 1. 动物条目里 confidence 表示证据强度：
 *    - 'record' 史书明确记载这一次带回/进贡；
 *    - 'period' 史书明确记载这一时期来到中国，但没有写明是哪一次船队带回的。
 *    界面上会如实标注，不把推测写死成史实。
 * 2. 所有年份采用通行年表（学界对个别起讫月份有异说）。
 */

export type AnimalFigure =
  | 'longneck'
  | 'mane'
  | 'cat'
  | 'birdLong'
  | 'stripes'
  | 'hump'
  | 'horned'
  | 'tusker'
  | 'plume'
  | 'perch'
  | 'shell'

export interface Animal {
  id: string
  /** 今天叫什么 */
  name: string
  /** 明朝人怎么叫它 */
  alias?: string
  figure: AnimalFigure
  tone: string
  accent: string
  /** 外形一句话（孩子能听懂） */
  look: string
  /** 冷知识 / 小故事 */
  story: string
  /** 史料依据 */
  source: string
  /** 哪些地方的贡物 */
  from: string[]
}

export interface VoyageAnimal {
  id: string
  /** 给孩子的一句话说明 */
  note: string
  confidence: 'record' | 'period'
}

export type TaskKind = 'cargo' | 'compass' | 'match' | 'seek' | 'collect'

export interface Task {
  kind: TaskKind
  title: string
  desc: string
  /** seek 用：地图上的目标 */
  target?: 'giraffe' | 'stele'
  /** match 用 */
  pairs?: [string, string][]
  /** 完成时的祝贺语 */
  praise: string
}

export interface Quiz {
  q: string
  opts: string[]
  ans: number
  explain: string
}

export interface Badge {
  name: string
  desc: string
  icon: 'ship' | 'stele' | 'depot' | 'giraffe' | 'lion' | 'compass' | 'temple'
}

export interface Voyage {
  n: number
  /** 年号纪年 */
  era: string
  /** 公元纪年 */
  years: string
  /** 出发年份（单独抽出，方便界面突出显示） */
  depart: number
  title: string
  /** 一句话概括这次干了什么 */
  short: string
  scale: string
  range: string
  /** 按航行顺序排列的地名 id，地图与站点列表共用 */
  stops: string[]
  /** 三句话讲清的重要事件 */
  events: string[]
  /** 详细档案（给家长/老师） */
  fact: string
  story: { title: string; text: string }
  animals: VoyageAnimal[]
  badge: Badge
  task: Task
  quiz: Quiz

  /** 这一程某段海上的特殊天气：史料有记载才写，没有就不写（见上方注释） */
  weather?: SeaWeather
}

/* ------------------------------------------------------------
   海况（史料驱动的天气事件）

   只写「史书/随行笔记里确实写到的」海况，不编造风暴：
   - 等待季风：马欢《瀛涯胜览》以「好风 X 日可到」计程，占城条记
     「自福建福州府长乐县五虎门开，往西南行，好风十日可到」；
   - 溜山风浪：「设遇风水不便，舟师失钉舵船过其溜，落泻水，渐无力
     而沉没，大概行船谨防此也」（《瀛涯胜览·溜山国》）；
   - 天方飓风：「番之人取其水藏船内，过海倘遇飓风，即以此水洒之，
     风浪顿息」（《瀛涯胜览·天方国》，带传说色彩，界面如实标注）。
   苏门答剌「海口浪大，常有船只沉没」也是好材料，但本作没有为该地
   设站点，没有可挂靠的航段，因此只留在档案里，不做成天气事件。
   ------------------------------------------------------------ */

/** 海况档位：顺风赶路 / 风浪偏大 */
export type SeaState = 'monsoon' | 'squall'

export interface SeaWeather {
  /** 挂在哪两个相邻站点之间的航段上（必须都出现在 stops 里） */
  leg: [string, string]
  state: SeaState
  /** 给孩子看的一句话 */
  label: string
  /** 为什么这一段是这样（孩子能听懂） */
  note: string
  /** 史料原文与出处，给家长和老师看 */
  source: string
}

/* ============================================================
   动物图鉴
   ============================================================ */

export const ANIMALS: Animal[] = [
  {
    id: 'giraffe',
    name: '长颈鹿',
    alias: '麒麟',
    figure: 'longneck',
    tone: '#FFC93C',
    accent: '#B9702A',
    look: '脖子特别长，身上有一块块黄褐色的花纹，头顶还有两只小角。',
    story:
      '明朝人从来没见过长颈鹿，越看越像传说里的神兽「麒麟」，就高兴地这么叫它。宫里的画师还画了《瑞应麒麟图》，一只长颈鹿就这样成了画里的主角。',
    source: '永乐十二年（1414）榜葛剌进贡麒麟，永乐十三年（1415）麻林进贡麒麟，一般认为是长颈鹿。',
    from: ['麻林（肯尼亚）', '榜葛剌（孟加拉）', '阿丹（也门）', '天方（麦加）'],
  },
  {
    id: 'lion',
    name: '狮子',
    alias: undefined,
    figure: 'mane',
    tone: '#F6CE79',
    accent: '#B9702A',
    look: '脖子周围有一圈长长的鬃毛，像戴了一条围脖，叫起来声音很大。',
    story:
      '狮子在中国很稀罕，一般人家根本见不到。船队把狮子带回京城时，很多人都跑来围观，因为它看起来又威风又有点吓人。',
    source: '《明实录》载忽鲁谟斯、木骨都束、天方等国进贡狮子。',
    from: ['忽鲁谟斯（霍尔木兹）', '木骨都束（摩加迪沙）', '天方（麦加）'],
  },
  {
    id: 'leopard',
    name: '金钱豹',
    alias: undefined,
    figure: 'cat',
    tone: '#F0B95B',
    accent: '#5A402C',
    look: '身上有一圈一圈像铜钱一样的花纹，走起路来悄悄的。',
    story:
      '「金钱豹」的名字来自它身上的圆斑，古人觉得像一枚枚铜钱，所以叫它「金钱豹」。它爬树很厉害，比狮子还灵活。',
    source: '忽鲁谟斯进贡狮子与金钱豹，见《明实录》永乐年间贡物记载。',
    from: ['忽鲁谟斯（霍尔木兹）'],
  },
  {
    id: 'ostrich',
    name: '鸵鸟',
    alias: '鸵鸡',
    figure: 'birdLong',
    tone: '#7C7580',
    accent: '#FF9E7A',
    look: '腿很长，脖子也长，跑得比马还快，就是飞不起来。',
    story:
      '明朝人叫它「鸵鸡」——长得像鸡，可是大得吓人。它不会飞，但跑起来飞快，是鸟里跑得最快的。',
    source: '卜剌哇（巴拉韦）进贡「千里骆驼」与「鸵鸡」，天方亦贡鸵鸡。',
    from: ['卜剌哇（索马里）', '天方（麦加）'],
  },
  {
    id: 'zebra',
    name: '斑马',
    alias: '花福鹿',
    figure: 'stripes',
    tone: '#FFFDF6',
    accent: '#4A3527',
    look: '全身黑白相间的条纹，像穿了一件条纹睡衣，是马的表亲。',
    story:
      '古人叫它「花福鹿」，因为它身上花花的一条一条，看着像鹿。其实它是马这一家的，非洲草原上成群地跑。',
    source: '木骨都束（摩加迪沙）进贡「花福鹿」，学界多认为即斑马。',
    from: ['木骨都束（摩加迪沙）'],
  },
  {
    id: 'camel',
    name: '骆驼',
    alias: '千里骆驼',
    figure: 'hump',
    tone: '#E3B472',
    accent: '#B58748',
    look: '背上有高高的驼峰，能在沙漠里走很远很远，好久不喝水也没关系。',
    story:
      '「千里骆驼」是夸它能走很远的路。在沙漠里，驼峰里存的脂肪能当干粮，所以它被称为「沙漠之舟」。',
    source: '卜剌哇进贡「千里骆驼」。',
    from: ['卜剌哇（索马里）'],
  },
  {
    id: 'oryx',
    name: '长角羚',
    alias: '长角马',
    figure: 'horned',
    tone: '#E8DCCB',
    accent: '#5A402C',
    look: '头上长着两只又长又直的角，像两把小剑，跑起来很快。',
    story:
      '古人叫它「长角马」，因为它的角特别长。它住在干旱的地方，可以很久不喝水。',
    source: '永乐年间贡物中记有「长角马」，一般认为指非洲的长角羚一类。',
    from: ['阿丹（也门）等'],
  },
  {
    id: 'elephant',
    name: '大象',
    alias: '驯象',
    figure: 'tusker',
    tone: '#B9C9DA',
    accent: '#849CB5',
    look: '耳朵像两把大扇子，鼻子长长的会卷东西，象牙又白又弯。',
    story:
      '东南亚的国王常把训练好的大象送给明朝，叫「驯象」。大象很聪明，能听懂人的口令，还能帮忙搬重东西。',
    source: '暹罗、占城、爪哇等国贡驯象、象牙，见《明实录》永乐年间记载。',
    from: ['暹罗（泰国）', '占城（越南）', '爪哇（印尼）'],
  },
  {
    id: 'peacock',
    name: '孔雀',
    alias: undefined,
    figure: 'plume',
    tone: '#3FB6D6',
    accent: '#6CC24A',
    look: '尾巴又长又漂亮，打开的时候像一把撒满眼睛的大扇子。',
    story:
      '孔雀开屏的时候，尾羽上一个个「眼睛」样的花纹会一起抖起来，闪闪发亮。东南亚很多国家都把它当宝贝送人。',
    source: '占城、爪哇、满剌加等地贡孔雀、象牙、犀角等方物。',
    from: ['占城（越南）', '爪哇（印尼）', '满剌加（马六甲）'],
  },
  {
    id: 'parrot',
    name: '鹦鹉',
    alias: undefined,
    figure: 'perch',
    tone: '#6CC24A',
    accent: '#FF7457',
    look: '羽毛五颜六色，嘴巴弯弯的，会学人说话。',
    story:
      '鹦鹉会学人说话，是船上最热闹的「乘客」。水手们教它说几句吉利话，一路上就不寂寞啦。',
    source: '爪哇、旧港等地贡鹦鹉、孔雀、玳瑁等物。',
    from: ['爪哇（印尼）', '旧港（巨港）'],
  },
  {
    id: 'turtle',
    name: '玳瑁',
    alias: '大海龟',
    figure: 'shell',
    tone: '#A98B55',
    accent: '#5A402C',
    look: '背上的壳一块一块，像拼起来的琥珀，游起来慢慢悠悠。',
    story:
      '玳瑁是一种大海龟，它的壳花纹很漂亮，古人用来做梳子和盒子。海龟妈妈还会爬上沙滩下蛋呢。',
    source: '爪哇、满剌加等地贡玳瑁（多指玳瑁甲片）。',
    from: ['爪哇（印尼）', '满剌加（马六甲）'],
  },
]

export const ANIMAL_MAP: Record<string, Animal> = Object.fromEntries(
  ANIMALS.map((a) => [a.id, a]),
)

/* ============================================================
   七次远航
   ============================================================ */

export const VOYAGES: Voyage[] = [
  {
    n: 1,
    era: '永乐三年—永乐五年',
    years: '1405—1407',
    depart: 1405,
    title: '第一次远航',
    short: '一直走到古里，才掉头回家',
    scale: '约 27,800 人 · 大小船 200 余艘',
    range: '东南亚 → 印度西海岸',
    stops: ['liujiagang', 'changle', 'zhancheng', 'jiugang', 'manlajia', 'xilan', 'guli'],
    // 出海的第一个条件不是船大，是等对风：马欢以「好风 X 日可到」计程。
    weather: {
      leg: ['changle', 'zhancheng'],
      state: 'monsoon',
      label: '在长乐等季风',
      note: '船队要在长乐等东北季风刮起来，才敢从五虎门冲进大海。等风，是出海的第一课。',
      source:
        '《瀛涯胜览·占城国》：「自福建福州府长乐县五虎门开，往西南行，好风十日可到。」',
    },
    events: [
      '船队从南京出发，在太仓刘家港集合，再到福建长乐等风，从五虎门驶进大海。',
      '到了古里（今印度卡利卡特），郑和建了一座亭子、立了一块石碑——这是他在海外立的最早一块碑。',
      '回程在旧港抓住了大海盗陈祖义；爪哇西王误杀了 170 名船员，郑和没有报复，和平解决。',
    ],
    fact:
      '永乐三年（1405）六月，郑和奉命自南京龙江港启航，经太仓刘家港集结、福建长乐太平港候风，自五虎门开洋。首航抵占城、爪哇、旧港、满剌加、锡兰山、古里等地。在古里建亭立碑，为郑和在海外所立最早碑记。回程经旧港，剿灭海盗陈祖义并押回朝廷；爪哇西王误杀船队 170 人，郑和克制处理，未事报复。',
    story: {
      title: '海盗头子假装来投降',
      text:
        '旧港有个大海盗叫陈祖义，他假惺惺地跑来投降，其实想趁船队不注意抢一把。郑和看穿了他的把戏，趁着夜里把海盗船团团围住，烧了十条船，把陈祖义活捉，装进船里带回京城。从那以后，这条海路安静多了，做买卖的商船都敢走啦。',
    },
    animals: [
      { id: 'peacock', note: '占城、爪哇一带送来的方物里就有孔雀', confidence: 'period' },
      { id: 'parrot', note: '会学人说话的鹦鹉，是船上最热闹的乘客', confidence: 'period' },
    ],
    badge: { name: '宝船', desc: '大船六十二艘', icon: 'ship' },
    task: {
      kind: 'cargo',
      title: '装船大挑战',
      desc:
        '把真正会装上宝船的货物挑出来，一共 4 件。别把穿越来的东西带上船。',
      praise: '装船成功！瓷器、丝绸、茶叶和铁器都搬上船啦',
    },
    quiz: {
      q: '第一次远航，船队大约有多少人一起出海？',
      opts: ['约 2 万 8 千人', '约 800 人', '约 300 人', '约 100 人'],
      ans: 0,
      explain:
        '据记载第一次约 27,800 人、大小船只 200 余艘。作为对比：87 年后哥伦布第一次出海，只有 3 艘船、约 88 人。',
    },
  },
  {
    n: 2,
    era: '永乐五年—永乐七年',
    years: '1407—1409',
    depart: 1407,
    title: '第二次远航',
    short: '送客人回家，在锡兰立下三语石碑',
    scale: '约 27,000 人',
    range: '东南亚 → 古里',
    stops: [
      'liujiagang',
      'changle',
      'zhancheng',
      'xianluo',
      'jiugang',
      'manlajia',
      'xilan',
      'guli',
    ],
    events: [
      '上一次跟着船队来中国的各国使者，这次由郑和一路护送回家。',
      '在锡兰山（今斯里兰卡）向佛寺布施金银、丝绢和香油，立下《布施锡兰山佛寺碑》。',
      '顺路调解暹罗和邻国的小矛盾，劝大家别打仗，好好做买卖。',
    ],
    fact:
      '永乐五年至七年，船队主要任务是护送各国使节归国。在锡兰山布施佛寺，立《布施锡兰山佛寺碑》，碑文以汉文、泰米尔文、波斯文三种文字书写，尊重当地不同信仰，今藏斯里兰卡科伦坡博物馆。此行并调解暹罗与占城、满剌加等国的纠纷。',
    story: {
      title: '一块碑，写了三种文字',
      text:
        '锡兰山这座岛上，住着信佛教的人、信印度教的人、信伊斯兰教的人。郑和立碑的时候，把同样的话用汉文、泰米尔文、波斯文各写了一遍，好像在说：你们的话，我都愿意听。这块碑今天还好好地保存在斯里兰卡的博物馆里呢。',
    },
    animals: [
      { id: 'elephant', note: '暹罗送来的驯象，是很贵重的礼物', confidence: 'period' },
      { id: 'turtle', note: '沿海一带进贡的玳瑁，壳上的花纹很漂亮', confidence: 'period' },
    ],
    badge: { name: '三语石碑', desc: '一块碑三种文字', icon: 'stele' },
    task: {
      kind: 'compass',
      title: '季风罗盘',
      desc:
        '冬天出海，要借哪一股季风，才能一路向南、向西？',
      praise: '答对！冬天吹东北风，正好把船送向西南的西洋',
    },
    quiz: {
      q: '《布施锡兰山佛寺碑》用了哪三种文字？',
      opts: [
        '汉文、泰米尔文、波斯文',
        '汉文、英文、法文',
        '汉文、梵文、拉丁文',
        '汉文、阿拉伯文、日文',
      ],
      ans: 0,
      explain:
        '这块 1409 年所立的碑用三种文字书写，分别对应佛教、印度教与伊斯兰教，现藏斯里兰卡科伦坡博物馆，是中外友好的珍贵文物。',
    },
  },
  {
    n: 3,
    era: '永乐七年—永乐九年',
    years: '1409—1411',
    depart: 1409,
    title: '第三次远航',
    short: '在满剌加建起海上的大仓库',
    scale: '约 2 万 7 千人',
    range: '东南亚 → 古里、溜山',
    stops: [
      'liujiagang',
      'changle',
      'zhancheng',
      'xianluo',
      'jiugang',
      'manlajia',
      'xilan',
      'guli',
      'liushan',
    ],
    // 马欢记溜山（今马尔代夫）一带：环礁加急流，风不顺时船容易被卷进浅滩。
    weather: {
      leg: ['guli', 'liushan'],
      state: 'squall',
      label: '溜山的风与暗流',
      note: '溜山是一圈圈环形小岛，风不顺、水流又急，船容易被卷进浅滩里。',
      source:
        '《瀛涯胜览·溜山国》：「设遇风水不便，舟师失钉舵船过其溜，落泻水，渐无力而沉没，大概行船谨防此也。」',
    },
    events: [
      '在满剌加（今马六甲）建「官厂」：用木栅栏围出城，设四道门和更鼓楼，盖仓库装钱粮。',
      '各条船在这里集合、休息、等风，再一起出发，或者分头去不同的国家。',
      '回程再访锡兰山，国王亚烈苦奈儿带兵围攻船队，郑和攻入王城把他带回京城，明成祖后来又放他回国。',
    ],
    fact:
      '永乐七年至九年，船队在满剌加设立「官厂」：立排栅城垣、设四门更鼓楼，盖仓库存钱粮，为船队集合、休整、候风、分头出发的中转基地。回程再访锡兰山时，国王亚烈苦奈儿发兵围困船队，郑和趁其国都空虚攻破王城，生擒其王献于朝廷，明成祖后释之归国。此行并至溜山（今马尔代夫）。',
    story: {
      title: '海上的大本营',
      text:
        '官厂像一个海上大本营：木头围成一圈，四道门口都盖了更鼓楼，敲鼓报时；仓库里堆着粮食、钱和货物。船队回来就能补给、修船、睡个安稳觉。当地的国王还派士兵帮忙看守呢——这可是船队在海外最踏实的家。',
    },
    animals: [
      { id: 'peacock', note: '满剌加、爪哇一带常以孔雀、象牙作礼物', confidence: 'period' },
      { id: 'elephant', note: '驯象也是这一带国家爱送的贵重礼物', confidence: 'period' },
    ],
    badge: { name: '官厂', desc: '海上的大仓库', icon: 'depot' },
    task: {
      kind: 'match',
      title: '港口配配对',
      desc: '把三个地方和它们各自的作用连起来。',
      pairs: [
        ['满剌加', '官厂 · 存货物、船队集合'],
        ['古里', '立碑亭 · 封其王'],
        ['锡兰山', '布施佛寺 · 立碑'],
      ],
      praise: '全部配对成功！这些地方和它们的故事你都记住啦',
    },
    quiz: {
      q: '郑和在满剌加设的「官厂」，主要是做什么用的？',
      opts: [
        '存放货物、船队集合休整的基地',
        '造船的工厂',
        '铸造钱币的地方',
        '给国王住的宫殿',
      ],
      ans: 0,
      explain:
        '「回还船只，俱于此国海滨驻泊，一应钱粮皆于库内存贮」——官厂相当于船队在海外的中转仓库与补给基地。',
    },
  },
  {
    n: 4,
    era: '永乐十一年—永乐十三年',
    years: '1413—1415',
    depart: 1413,
    title: '第四次远航',
    short: '第一次横渡印度洋，到了非洲',
    scale: '约 27,670 人',
    range: '波斯湾 · 首次抵达东非',
    stops: [
      'liujiagang',
      'changle',
      'zhancheng',
      'jiugang',
      'manlajia',
      'xilan',
      'guli',
      'hulumosi',
      'adan',
      'mugudushu',
      'malin',
    ],
    events: [
      '船队第一次横渡印度洋，一直开到波斯湾的忽鲁谟斯。',
      '绕过阿拉伯半岛，第一次到达非洲东岸的麻林（今肯尼亚马林迪）。',
      '1415 年，麻林国派使者到中国，送来一只「麒麟」——其实是长颈鹿。',
    ],
    fact:
      '永乐十一年至十三年，船队首次横渡印度洋直达波斯湾忽鲁谟斯，又绕阿拉伯半岛首次抵达东非麻林迪；此行平定并生擒截杀船队的苏干剌。永乐十三年（1415）麻林国遣使来华进献「麒麟」（长颈鹿）。此前永乐十二年（1414）榜葛剌亦进贡麒麟，有《瑞应麒麟图》传世。',
    story: {
      title: '麒麟原来是长颈鹿',
      text:
        '长颈鹿腿长长的，脖子更长得像一根柱子，身上一块块花纹，脾气又温顺。明朝人从来没见过这种动物，越看越像传说里的神兽「麒麟」，就高高兴兴地这么叫它。宫里的画师还专门画了一幅《瑞应麒麟图》——一只长颈鹿，就这样成了画里的主角。',
    },
    animals: [
      { id: 'giraffe', note: '麻林国送到中国，大家都叫它「麒麟」', confidence: 'record' },
      { id: 'lion', note: '西亚、东非一带的港口常以狮子作礼物', confidence: 'period' },
    ],
    badge: { name: '麒麟', desc: '其实是长颈鹿', icon: 'giraffe' },
    task: {
      kind: 'seek',
      title: '找一找：麒麟在哪儿',
      desc:
        '麻林国送来的「麒麟」藏在地图右边的东非草原上，把它找出来。',
      target: 'giraffe',
      praise: '找到啦！原来「麒麟」就是长颈鹿',
    },
    quiz: {
      q: '麻林国进献、被大家叫做「麒麟」的，其实是哪种动物？',
      opts: ['长颈鹿', '大象', '狮子', '孔雀'],
      ans: 0,
      explain:
        '长颈鹿因身有斑纹、性情温顺，被时人附会为祥瑞「麒麟」。1415 年麻林迪使者来华进献，还留下了《瑞应麒麟图》。',
    },
  },
  {
    n: 5,
    era: '永乐十五年—永乐十七年',
    years: '1417—1419',
    depart: 1417,
    title: '第五次远航',
    short: '送十九国使节，带回好多珍禽异兽',
    scale: '船队规模庞大',
    range: '东非木骨都束、卜剌哇、麻林',
    stops: [
      'liujiagang',
      'changle',
      'zhancheng',
      'jiugang',
      'manlajia',
      'xilan',
      'guli',
      'hulumosi',
      'adan',
      'mugudushu',
      'bulawa',
      'malin',
    ],
    events: [
      '护送古里、爪哇、满剌加等十九国使臣回家，最远到东非的木骨都束、卜剌哇、麻林。',
      '各国回赠的礼物里，动物特别多：狮子、金钱豹、麒麟、斑马、骆驼、鸵鸟。',
      '船队因此被后人开玩笑叫作「海上动物园」，中国人也第一次见到这么多非洲动物。',
    ],
    fact:
      '永乐十五年至十七年，郑和奉命护送古里、爪哇、满剌加等十九国使臣归国，最远抵东非木骨都束、卜剌哇、麻林。各国回赠珍禽异兽甚多：忽鲁谟斯进狮子、金钱豹，阿丹进麒麟，卜剌哇进千里骆驼与鸵鸡，木骨都束进花福鹿、狮子。',
    story: {
      title: '一艘装满动物的船',
      text:
        '忽鲁谟斯送来狮子和金钱豹，阿丹送来麒麟（长颈鹿），卜剌哇送来千里骆驼和鸵鸡（鸵鸟），木骨都束送来花福鹿（斑马）和狮子。你想象一下：大船在海上一摇一摆，船上的狮子和长颈鹿也跟着摇啊摇——这可真是一艘「动物园船」！',
    },
    animals: [
      { id: 'lion', note: '忽鲁谟斯送来狮子，威风得很', confidence: 'record' },
      { id: 'leopard', note: '忽鲁谟斯还送来金钱豹，爬树比狮子还灵活', confidence: 'record' },
      { id: 'ostrich', note: '卜剌哇送来的「鸵鸡」，就是鸵鸟', confidence: 'record' },
      { id: 'zebra', note: '木骨都束送来的「花福鹿」，其实是斑马', confidence: 'record' },
      { id: 'camel', note: '「千里骆驼」能在沙漠里走很远', confidence: 'record' },
      { id: 'giraffe', note: '阿丹也送来了「麒麟」，还是长颈鹿', confidence: 'record' },
    ],
    badge: { name: '狮子', desc: '忽鲁谟斯进贡', icon: 'lion' },
    task: {
      kind: 'match',
      title: '贡品配配对',
      desc: '各国送来的礼物不一样，把地方和礼物配成三对。',
      pairs: [
        ['忽鲁谟斯', '狮子 · 金钱豹'],
        ['卜剌哇', '鸵鸡（鸵鸟）'],
        ['阿丹', '麒麟（长颈鹿）'],
      ],
      praise: '全配对了！这么多动物，都是坐船来中国的',
    },
    quiz: {
      q: '下面哪一种动物，不是这次各国进贡的珍禽异兽？',
      opts: ['企鹅', '狮子', '金钱豹', '鸵鸟'],
      ans: 0,
      explain:
        '史料记有狮子、金钱豹、麒麟、长角马、花福鹿、千里骆驼、鸵鸡等，都来自热带与非洲地区；企鹅住在南半球的冰海边，不在其中。',
    },
  },
  {
    n: 6,
    era: '永乐十九年—永乐二十年',
    years: '1421—1422',
    depart: 1421,
    title: '第六次远航',
    short: '送十六国使节，路程比较短的一程',
    scale: '约 2 万余人',
    range: '忽鲁谟斯 · 东非幔八萨',
    stops: [
      'liujiagang',
      'changle',
      'zhancheng',
      'xianluo',
      'manlajia',
      'xilan',
      'guli',
      'banggelac',
      'hulumosi',
      'adan',
      'mugudushu',
      'malin',
      'manbasa',
    ],
    events: [
      '送忽鲁谟斯等十六国使臣回家，到过祖法儿、阿丹、木骨都束、麻林、幔八萨（今蒙巴萨）。',
      '途中官船遇上大风，几乎被掀翻，后来风平浪静，船队平安度过。',
      '回国不久明成祖去世，朝廷下令暂停下西洋，航海停了大约十年。',
    ],
    fact:
      '永乐十九年至二十年，郑和奉命送忽鲁谟斯等十六国使臣归国，到过祖法儿、阿丹、木骨都束、麻林、幔八萨（今蒙巴萨）等地，是路程较短的一次。史载途中官舟遭遇大风几乎倾覆，后风恬浪静。回国后不久明成祖去世，仁宗以经济空虚为由下诏停罢下西洋，航事中断约十年。',
    story: {
      title: '皇帝搬新家，客人要回家',
      text:
        '这一年，北京的新宫殿刚刚建好，好多国家的使者赶来道贺，热闹极了。热闹过后，郑和的任务是把这些客人一个一个安全送回家——所以这一趟更像一次「送客之旅」：路不算最远，责任却很大。',
    },
    animals: [
      { id: 'ostrich', note: '到过的东非港口，也把鸵鸟当礼物送来', confidence: 'period' },
      { id: 'zebra', note: '木骨都束一带的花福鹿（斑马），也在贡物名单里', confidence: 'period' },
    ],
    badge: { name: '罗盘与季风', desc: '冬天去，夏天回', icon: 'compass' },
    task: {
      kind: 'collect',
      title: '抢收漂来的宝物',
      desc: '趁浪头过去之前，把 6 件宝物收进船舱。',
      praise: '6 件宝物全部收齐，船舱满满当当的！',
    },
    quiz: {
      q: '第六次回国之后，下西洋为什么停了好些年？',
      opts: [
        '明成祖去世，仁宗下诏停罢',
        '船队迷路了',
        '宝船全部坏了',
        '郑和不想出海了',
      ],
      ans: 0,
      explain:
        '永乐二十二年（1424）明成祖去世，仁宗朱高炽以经济空虚为由下诏停止下西洋；直到宣德五年（1430）才再度受命出海。',
    },
  },
  {
    n: 7,
    era: '宣德五年—宣德八年',
    years: '1431—1433',
    depart: 1431,
    title: '第七次远航',
    short: '最后一次出海，最远到天方',
    scale: '27,550 人 · 宝船 61 艘',
    range: '古里 · 忽鲁谟斯 · 天方 · 东非',
    stops: [
      'liujiagang',
      'changle',
      'zhancheng',
      'jiugang',
      'manlajia',
      'xilan',
      'guli',
      'hulumosi',
      'tianfang',
      'adan',
      'mugudushu',
      'malin',
      'zhubu',
    ],
    // 第七次遣使分往天方（今麦加）。马欢记下当时水手的说法：
    // 过海若遇飓风，用天方井水洒一洒，风浪就平了——传说色彩，界面如实标注。
    weather: {
      leg: ['hulumosi', 'tianfang'],
      state: 'squall',
      label: '过海遇飓风',
      note: '去天方要过大片海面。船上的人相信，带上天方的井水，遇到飓风洒一洒，风就停了。',
      source:
        '《瀛涯胜览·天方国》：「番之人取其水藏船内，过海倘遇飓风，即以此水洒之，风浪顿息。」（传说记载）',
    },
    events: [
      '出发前，郑和在刘家港立《通番事迹记碑》、在长乐立《天妃灵应之记》碑，把前六次航程刻在石头上。',
      '分船队前往天方（今麦加）和东非，最南接近莫桑比克海峡。',
      '1433 年，郑和在印度西海岸古里病逝，船队由王景弘带领回到南京。',
    ],
    fact:
      '宣德五年（1430）受命，六年（1431）自南京龙湾启航，在刘家港立《通番事迹记碑》、在福建长乐立《天妃灵应之记》碑，追记前六次航程；五虎门出洋后分船队前往天方（麦加）与东非，最南接近莫桑比克海峡。宣德八年（1433）四月，郑和在古里病逝，船队由王景弘率领返航，七月回到南京。七下西洋历时 28 年，遍访 30 多个国家和地区。',
    story: {
      title: '他先把故事刻在石头上',
      text:
        '出发的时候，郑和已经六十多岁了。他先在刘家港和长乐的石碑上，一笔一笔记下前六次远航去过的地方、经历的事，好像在对后人说：这些路，我们真的走过。今天这块碑还留在长乐，成了讲郑和故事最好的证据。',
    },
    animals: [
      { id: 'lion', note: '天方等地进贡狮子，是西洋最威风的礼物', confidence: 'record' },
      { id: 'giraffe', note: '麒麟（长颈鹿）仍在贡物名单里', confidence: 'record' },
      { id: 'ostrich', note: '鸵鸡（鸵鸟）也是常见的贡物', confidence: 'record' },
    ],
    badge: { name: '天妃碑', desc: '记下六次航程', icon: 'temple' },
    task: {
      kind: 'seek',
      title: '找一找：记下前六次的石碑',
      desc:
        '郑和在长乐立的那块碑，记着前六次远航。它就在地图左边「长乐」附近。',
      target: 'stele',
      praise: '找到啦！这块碑记下了前六次远航',
    },
    quiz: {
      q: '第七次远航返程时，郑和在哪里去世？',
      opts: ['古里（印度西海岸）', '南京', '刘家港', '忽鲁谟斯'],
      ans: 0,
      explain:
        '宣德八年（1433）四月初，郑和因劳累过度在古里逝世，船队由副使王景弘率领返航。七下西洋历时 28 年，遍访 30 多个国家和地区。',
    },
  },
]

/** 全部动物 id（去重，按图鉴顺序） */
export const ALL_ANIMAL_IDS = ANIMALS.map((a) => a.id)

/** 每个动物最早出现在第几次航行（用于图鉴解锁提示） */
export const ANIMAL_FIRST_VOYAGE: Record<string, number> = (() => {
  const map: Record<string, number> = {}
  VOYAGES.forEach((v) => {
    v.animals.forEach((a) => {
      if (map[a.id] === undefined) map[a.id] = v.n
    })
  })
  return map
})()