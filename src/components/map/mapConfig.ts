/**
 * 航海图可配置系统（MapConfig）
 *
 * 支持通过 MapBoard 的 `config` prop 编程式覆盖，也支持通过地图顶栏的
 * 「地图配置」面板实时按需调整：
 * - layers：各图层开关（地块、浅海岸带、地形肌理、海域水名、针路、装饰、水面动效、天气、路线动物、其他航次底图、地名胶囊）
 * - land：地块描边与浅海缓冲带样式 + 单地块按 id 覆写
 * - labels：地名胶囊字号/配色/圆角 + 海域水名透明度
 * - route：路线颜色、线宽、虚线样式、底边描边、幽灵底图、流动时长与航向箭头
 * - water：水面双层波浪速度、透明度与水波高光微闪开关
 */

export interface MapLayerFlags {
  lands: boolean
  shoals: boolean
  terrain: boolean
  seaLabels: boolean
  rhumbLines: boolean
  decorations: boolean
  waves: boolean
  weather: boolean
  animalsOnLand: boolean
  ghostRoute: boolean
  portLabels: boolean
}

export interface LandOverride {
  fill?: string
  stroke?: string
  strokeWidth?: number
  visible?: boolean
}

export interface MapLandStyle {
  stroke: string
  strokeWidth: number
  islandStrokeWidth: number
  shoalOuterColor: string
  shoalOuterOpacity: number
  shoalInnerColor: string
  shoalInnerOpacity: number
  byId: Record<string, LandOverride>
}

export interface MapLabelStyle {
  fontSize: number
  height: number
  radius: number
  fill: string
  activeFill: string
  focusFill: string
  stroke: string
  activeStroke: string
  textColor: string
  seaLabelOpacity: number
  seaLabelFontSize: number
}

export interface MapRouteStyle {
  /** 主航线颜色 */
  color: string
  /** 主航线线宽 */
  width: number
  /** 虚线模式，如 '15 13'（虚线）、'4 10'（点线）、'none'（实线） */
  dashArray: string
  /** 白色外描边颜色与线宽 */
  underColor: string
  underWidth: number
  underOpacity: number
  /** 其他航次底图颜色、线宽与透明度 */
  ghostColor: string
  ghostWidth: number
  ghostOpacity: number
  /** 已走/未走/下一段透明度 */
  doneOpacity: number
  todoOpacity: number
  nextOpacity: number
  /** 虚线流动周期（秒） */
  flowDurationSec: number
  /** 是否显示航向小三角 */
  showArrows: boolean
  arrowColor: string
}

export interface MapWaterStyle {
  waveColor: string
  slowOpacity: number
  fastOpacity: number
  slowDurationSec: number
  fastDurationSec: number
  showShimmer: boolean
}

export interface MapConfig {
  layers: MapLayerFlags
  land: MapLandStyle
  labels: MapLabelStyle
  route: MapRouteStyle
  water: MapWaterStyle
}

export type PartialMapConfig = {
  layers?: Partial<MapLayerFlags>
  land?: Partial<Omit<MapLandStyle, 'byId'>> & { byId?: Record<string, LandOverride> }
  labels?: Partial<MapLabelStyle>
  route?: Partial<MapRouteStyle>
  water?: Partial<MapWaterStyle>
}

export const DEFAULT_MAP_CONFIG: MapConfig = {
  layers: {
    lands: true,
    shoals: true,
    terrain: true,
    seaLabels: true,
    rhumbLines: true,
    decorations: true,
    waves: true,
    weather: true,
    animalsOnLand: true,
    ghostRoute: true,
    portLabels: true,
  },
  land: {
    stroke: '#5A402C',
    strokeWidth: 5.5,
    islandStrokeWidth: 4.5,
    shoalOuterColor: '#C7F5FC',
    shoalOuterOpacity: 0.3,
    shoalInnerColor: '#FFFDF6',
    shoalInnerOpacity: 0.44,
    byId: {},
  },
  labels: {
    fontSize: 13,
    height: 24,
    radius: 12,
    fill: '#FFFDF6',
    activeFill: '#FFDDA8',
    focusFill: '#FFC93C',
    stroke: '#5A402C',
    activeStroke: '#E9553B',
    textColor: '#4A3527',
    seaLabelOpacity: 0.44,
    seaLabelFontSize: 19,
  },
  route: {
    color: '#FF7457',
    width: 8,
    dashArray: '15 13',
    underColor: '#FFFDF6',
    underWidth: 16,
    underOpacity: 0.82,
    ghostColor: '#FFFDF6',
    ghostWidth: 9,
    ghostOpacity: 0.16,
    doneOpacity: 1,
    todoOpacity: 0.56,
    nextOpacity: 0.92,
    flowDurationSec: 2.2,
    showArrows: true,
    arrowColor: '#FF7457',
  },
  water: {
    waveColor: '#FFFFFF',
    slowOpacity: 0.26,
    fastOpacity: 0.36,
    slowDurationSec: 22,
    fastDurationSec: 12,
    showShimmer: true,
  },
}

/** 路线快捷色板（用于地图配置面板） */
export const ROUTE_COLOR_PRESETS = [
  { id: 'coral', label: '珊瑚红', color: '#FF7457' },
  { id: 'navy', label: '海蓝', color: '#3B5BA9' },
  { id: 'amber', label: '琥珀金', color: '#E89B1E' },
  { id: 'emerald', label: '松石绿', color: '#2F9E66' },
] as const

/** 路线虚线预设 */
export const ROUTE_DASH_PRESETS = [
  { id: 'dashed', label: '虚线', dashArray: '15 13' },
  { id: 'dotted', label: '点线', dashArray: '4 12' },
  { id: 'solid', label: '实线', dashArray: 'none' },
] as const

/** 路线线宽预设 */
export const ROUTE_WIDTH_PRESETS = [
  { id: 'thin', label: '细', width: 5.5, underWidth: 12 },
  { id: 'medium', label: '标准', width: 8, underWidth: 16 },
  { id: 'thick', label: '粗', width: 11, underWidth: 20 },
] as const

/** 深度合并默认配置与外部/用户覆盖项 */
export function resolveMapConfig(
  base: MapConfig,
  override?: PartialMapConfig,
): MapConfig {
  if (!override) return base
  return {
    layers: { ...base.layers, ...override.layers },
    land: {
      ...base.land,
      ...override.land,
      byId: { ...base.land.byId, ...override.land?.byId },
    },
    labels: { ...base.labels, ...override.labels },
    route: { ...base.route, ...override.route },
    water: { ...base.water, ...override.water },
  }
}
