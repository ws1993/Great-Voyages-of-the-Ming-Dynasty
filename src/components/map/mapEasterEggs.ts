/**
 * 航海图彩蛋交互数据（海洋生灵 + 陆海小景）
 *
 * 每个点缀点击后：
 * 1) 触发专属动画（喷水/跃空/转圈/吐泡/开箱/掉椰子/指北旋转等）
 * 2) 合成对应 Web Audio 小音效（跟随全局声音开关）
 * 3) 在元素上方浮出绘本风小气泡，多次点击轮换不同台词
 */
import type { SoundKind } from '../../lib/hooks'

export type EasterEggId =
  | 'whale'
  | 'dolphin'
  | 'jelly'
  | 'gulls'
  | 'starfish'
  | 'coral'
  | 'treasure'
  | 'compass'
  | 'depot'
  | 'palm'
  | 'sun'

export interface EasterEggDef {
  id: EasterEggId
  label: string
  /** 气泡锚点（viewBox 1200×780 坐标） */
  x: number
  y: number
  /** 气泡相对锚点垂直偏移（负值朝上，正值朝下） */
  bubbleDy: number
  sound: SoundKind
  /** 点击轮换的趣味/史实短句 */
  lines: readonly string[]
}

export const EASTER_EGGS: Record<EasterEggId, EasterEggDef> = {
  whale: {
    id: 'whale',
    label: '彩蛋：大海鲸',
    x: 658,
    y: 684,
    bubbleDy: -58,
    sound: 'egg-whale',
    lines: [
      '噗——！喷出一道大水柱！',
      '远洋巨鲸正在为宝船护航～',
      '深海里回响着低沉的鲸歌…',
    ],
  },
  dolphin: {
    id: 'dolphin',
    label: '彩蛋：跃水海豚',
    x: 412,
    y: 496,
    bubbleDy: -46,
    sound: 'egg-dolphin',
    lines: [
      '跃出水面转个圈！',
      '海豚最爱跟着宝船船头赛跑～',
      '叽叽！前面风平浪静！',
    ],
  },
  jelly: {
    id: 'jelly',
    label: '彩蛋：小水母',
    x: 524,
    y: 704,
    bubbleDy: -38,
    sound: 'egg-jelly',
    lines: [
      '啵！软绵绵地弹了一下～',
      '像一盏漂在海里的橘色小灯笼',
      '咕噜咕噜，随洋流飘呀飘～',
    ],
  },
  gulls: {
    id: 'gulls',
    label: '彩蛋：海鸥编队',
    x: 756,
    y: 154,
    bubbleDy: -42,
    sound: 'egg-gull',
    lines: [
      '嘎——！看见前方的港口啦！',
      '海鸥成群，说明陆地不远咯～',
      '乘着海风一起滑翔！',
    ],
  },
  starfish: {
    id: 'starfish',
    label: '彩蛋：小海星',
    x: 429,
    y: 723,
    bubbleDy: -36,
    sound: 'egg-star',
    lines: [
      '转个圈！我也是一颗小星星★',
      '在浅海礁石边晒太阳真舒服～',
      '五只小手臂一起挥挥手！',
    ],
  },
  coral: {
    id: 'coral',
    label: '彩蛋：吐泡珊瑚',
    x: 344,
    y: 700,
    bubbleDy: -40,
    sound: 'egg-coral',
    lines: [
      '咕噜咕噜！吐出一串大泡泡～',
      '五彩珊瑚礁是小鱼的家',
      '顺着洋流轻轻摇摆～',
    ],
  },
  treasure: {
    id: 'treasure',
    label: '彩蛋：西洋宝箱',
    x: 1014,
    y: 606,
    bubbleDy: -44,
    sound: 'egg-treasure',
    lines: [
      '叮当！装满青花瓷与丝绸的宝盒～',
      '哇，闪闪发光的西洋奇珍！',
      '这可是郑和船队满载的礼物哦',
    ],
  },
  compass: {
    id: 'compass',
    label: '彩蛋：航海罗盘',
    x: 1112,
    y: 682,
    bubbleDy: -62,
    sound: 'egg-compass',
    lines: [
      '指针滴溜溜一转，稳稳指北！',
      '古人靠「针路」与罗盘在大海认路',
      '水罗盘校准完毕，准备起航！',
    ],
  },
  depot: {
    id: 'depot',
    label: '彩蛋：龙江宝船厂',
    x: 992,
    y: 188,
    bubbleDy: -44,
    sound: 'egg-depot',
    lines: [
      '叮叮当当！宝船厂正在造大船～',
      '一艘大宝船，是当时世界上最大的木帆船！',
      '船坞炊烟升起，新船快下水啦',
    ],
  },
  palm: {
    id: 'palm',
    label: '彩蛋：南洋椰树',
    x: 832,
    y: 346,
    bubbleDy: -44,
    sound: 'egg-palm',
    lines: [
      '沙沙沙～掉下来一颗大椰子！',
      '南洋海风吹得椰叶摇呀摇',
      '船员靠岸最爱喝清甜的椰子水～',
    ],
  },
  sun: {
    id: 'sun',
    label: '彩蛋：太阳',
    x: 476,
    y: 92,
    bubbleDy: 78,
    sound: 'egg-sun',
    lines: [
      '晴空万里，最适合扬帆远航！',
      '白天看太阳，夜里看星辰——牵星术！',
      '暖洋洋的阳光照亮了整片海面',
    ],
  },
}
