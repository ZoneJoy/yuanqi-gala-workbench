import type { Category, CueItem, EventInfo, ProgramTheme, ThemeId } from './types'
import { DEFAULT_PERFORMER_STYLE, DEFAULT_TITLE_STYLE } from './titleStyle'

export const DESIGN_WIDTH = 4096
export const DESIGN_HEIGHT = 2160
export const MAX_PROGRAMS = 99

export const DEFAULT_EVENT: EventInfo = {
  title: '示例班2027元旦晚会',
  subtitle: '岁启新章 · 共赴新程',
  date: '2027.01.01',
}

export const CATEGORY_META: Record<
  Category,
  { label: string; en: string; shortEn: string; defaultTheme: ProgramTheme }
> = {
  song: { label: '歌曲', en: 'SONG', shortEn: 'SONG', defaultTheme: 'star' },
  crosstalk: {
    label: '相声',
    en: 'XIANG SHENG',
    shortEn: 'CROSSTALK',
    defaultTheme: 'tea',
  },
  skit: { label: '小品', en: 'SKIT', shortEn: 'SKIT', defaultTheme: 'joy' },
  dance: { label: '舞蹈', en: 'DANCE', shortEn: 'DANCE', defaultTheme: 'joy' },
  ceremony: { label: '环节', en: 'CEREMONY', shortEn: 'CEREMONY', defaultTheme: 'paper' },
}

export interface ThemeMeta {
  id: ProgramTheme
  name: string
  caption: string
  recommendedFor: Category[]
  swatch: string
  /** A song-specific template made for one programme in this gala. */
  dedicatedTo?: number
}

export const PROGRAM_THEMES: ThemeMeta[] = [
  {
    id: 'star',
    name: '星河乐章',
    caption: '深蓝星海 · 流光金线',
    recommendedFor: ['song'],
    swatch: 'linear-gradient(135deg, #0a1230 0%, #25336e 46%, #d9a65a 100%)',
  },
  {
    id: 'lantern',
    name: '灯火人间',
    caption: '暖红灯笼 · 万家灯火',
    recommendedFor: ['song'],
    swatch: 'linear-gradient(135deg, #33090a 0%, #9e1b18 52%, #f0ad52 100%)',
  },
  {
    id: 'tea',
    name: '茶馆雅韵',
    caption: '戏楼折扇 · 朱漆金线',
    recommendedFor: ['crosstalk'],
    swatch: 'linear-gradient(135deg, #260606 0%, #6e1414 50%, #e4b760 100%)',
  },
  {
    id: 'joy',
    name: '欢乐剧场',
    caption: '大幕彩纸 · 剧场星光',
    recommendedFor: ['skit', 'dance'],
    swatch: 'linear-gradient(135deg, #7d0e12 0%, #e9542d 56%, #ffd77a 100%)',
  },
  {
    id: 'paper',
    name: '剪纸迎春',
    caption: '朱红剪纸 · 米色宣纸',
    recommendedFor: [],
    swatch: 'linear-gradient(135deg, #f3e2c7 0%, #d8b785 45%, #a31d1d 100%)',
  },
  {
    id: 'daylily',
    name: '萱草双龙',
    caption: '金橙萱草 · 双龙绕月',
    recommendedFor: [],
    dedicatedTo: 1,
    swatch: 'linear-gradient(135deg, #061f22 0%, #1f6a5b 48%, #f3a240 100%)',
  },
  {
    id: 'flag',
    name: '五星红旗',
    caption: '庄重肃穆 · 国旗飘扬',
    recommendedFor: [],
    dedicatedTo: 91,
    swatch: 'linear-gradient(135deg, #3b080a 0%, #a3191c 50%, #f5d176 100%)',
  },
  {
    id: 'monitor',
    name: '班长发言',
    caption: '红金卷轴 · 青春寄语',
    recommendedFor: [],
    dedicatedTo: 92,
    swatch: 'linear-gradient(135deg, #4a0d12 0%, #b73732 55%, #ffd88e 100%)',
  },
  {
    id: 'teacher',
    name: '班主任总结',
    caption: '丹桂鎏金 · 寄语新程',
    recommendedFor: [],
    dedicatedTo: 93,
    swatch: 'linear-gradient(135deg, #391012 0%, #8e3b2c 55%, #f5cb81 100%)',
  },
  {
    id: 'ferrari',
    name: '赤焰跃马',
    caption: '红色跃马 · 极速赛道',
    recommendedFor: [],
    dedicatedTo: 26,
    swatch: 'linear-gradient(135deg, #0a0a0d 0%, #b5121b 52%, #ffd88c 100%)',
  },
  {
    id: 'oldboy',
    name: '蝉鸣教室',
    caption: '黑板粉笔 · 纸飞机',
    recommendedFor: [],
    dedicatedTo: 2,
    swatch: 'linear-gradient(135deg, #111f1c 0%, #2d4a3e 52%, #d2aa70 100%)',
  },
  {
    id: 'fear',
    name: '暗夜回响',
    caption: '深蓝雨雾 · 微光碎片',
    recommendedFor: [],
    dedicatedTo: 3,
    swatch: 'linear-gradient(135deg, #06121f 0%, #123b4e 55%, #7ac5d7 100%)',
  },
  {
    id: 'matsuri',
    name: '祭典夜',
    caption: '朱红鸟居 · 浮灯花火',
    recommendedFor: [],
    dedicatedTo: 8,
    swatch: 'linear-gradient(135deg, #1a0a35 0%, #8f1824 56%, #ffb648 100%)',
  },
  {
    id: 'neverleft',
    name: '破晓微光',
    caption: '粉霞晨光 · 纸鹤归来',
    recommendedFor: [],
    dedicatedTo: 11,
    swatch: 'linear-gradient(135deg, #74719e 0%, #eeb3bd 52%, #ffe9c9 100%)',
  },
  {
    id: 'redbean',
    name: '南国相思',
    caption: '水墨红豆 · 米色宣纸',
    recommendedFor: [],
    dedicatedTo: 14,
    swatch: 'linear-gradient(135deg, #9a201b 0%, #e7b39c 55%, #faefd9 100%)',
  },
  {
    id: 'town',
    name: '小镇晚风',
    caption: '橘色晚霞 · 青瓦灯火',
    recommendedFor: [],
    dedicatedTo: 15,
    swatch: 'linear-gradient(135deg, #24324b 0%, #ba6870 50%, #ffd18a 100%)',
  },
  {
    id: 'cosmos',
    name: '星际来客',
    caption: '幽蓝星环 · 降临光束',
    recommendedFor: [],
    dedicatedTo: 16,
    swatch: 'linear-gradient(135deg, #090b28 0%, #3c2b8c 48%, #5ce1e6 100%)',
  },
  {
    id: 'neonlove',
    name: '霓虹情书',
    caption: '雨夜霓虹 · 复古心动',
    recommendedFor: [],
    dedicatedTo: 19,
    swatch: 'linear-gradient(135deg, #130b2c 0%, #861a69 48%, #ff62b8 100%)',
  },
  {
    id: 'time',
    name: '时光星轨',
    caption: '璀璨星空 · 时钟星环',
    recommendedFor: [],
    dedicatedTo: 20,
    swatch: 'linear-gradient(135deg, #050b26 0%, #272b7b 46%, #f2c76e 100%)',
  },
]

export const THEME_NAME: Record<ThemeId, string> = {
  main: '主视觉 · 岁启新章',
  star: '星河乐章',
  lantern: '灯火人间',
  tea: '茶馆雅韵',
  joy: '欢乐剧场',
  paper: '剪纸迎春',
  daylily: '萱草双龙',
  flag: '五星红旗 · 升国旗仪式',
  monitor: '班长发言',
  teacher: '班主任总结发言',
  ferrari: '赤焰跃马',
  oldboy: '蝉鸣教室',
  fear: '暗夜回响',
  matsuri: '祭典夜',
  neverleft: '破晓微光',
  redbean: '南国相思',
  town: '小镇晚风',
  cosmos: '星际来客',
  neonlove: '霓虹情书',
  time: '时光星轨',
}

type ProgramSeed = {
  title: string
  category: Category
  performer: string
  theme: ProgramTheme
  externalDemo?: number
}

// 示例班2027元旦晚会节目单（虚构演示数据）（据手写修订稿录入）。
// 默认画面来源全部为实时模板：歌曲交替用星河 / 灯火，相声用茶馆，
// 小品和舞蹈用欢乐剧场。后续可在右侧逐项改成现成背景或无背景。
const PROGRAM_SEEDS: ProgramSeed[] = [
  {
    title: '萱草花',
    category: 'song',
    performer: '林小满',
    theme: 'daylily',
  },
  {
    title: '老男孩',
    category: 'song',
    performer: '程星河、许嘉宁、江予川',
    theme: 'oldboy',
  },
  {
    title: '我害怕',
    category: 'song',
    performer: '顾南舟',
    theme: 'fear',
  },
  {
    title: 'Fw论六科',
    category: 'crosstalk',
    performer: '苏明远、沈知夏',
    theme: 'tea',
  },
  {
    title: '像风一样',
    category: 'song',
    performer: '顾南舟、陆以安、叶清和',
    theme: 'star',
  },
  {
    title: '待定',
    category: 'skit',
    performer: '周景行、陈子墨、夏予安、宋知远、江予川、许嘉宁',
    theme: 'joy',
  },
  {
    title: '奶龙也要跳舞',
    category: 'dance',
    performer: '沈知夏、温以宁、唐可欣',
    theme: 'joy',
  },
  {
    title: '神のまにまに',
    category: 'song',
    performer: '江澈',
    theme: 'matsuri',
  },
  {
    title: '大海',
    category: 'song',
    performer: '林景行、白知远',
    theme: 'star',
  },
  {
    title: '2026我们主打一个……',
    category: 'crosstalk',
    performer: '贺云舟、许言',
    theme: 'tea',
  },
  {
    title: '你从未离去',
    category: 'song',
    performer: '白知远',
    theme: 'neverleft',
  },
  {
    title: '敬请期待',
    category: 'skit',
    performer: '江予川、林景行、顾北辰、许嘉宁、叶清和',
    theme: 'joy',
  },
  {
    title: "We don't talk anymore",
    category: 'song',
    performer: '苏晚晴',
    theme: 'star',
  },
  {
    title: '红豆',
    category: 'song',
    performer: '江予川、苏晚晴',
    theme: 'redbean',
  },
  {
    title: '小镇姑娘',
    category: 'song',
    performer: '陈景安',
    theme: 'town',
  },
  {
    title: '天外来物',
    category: 'song',
    performer: '唐予希、谢云舒',
    theme: 'cosmos',
  },
  {
    title: 'A Million Dreams',
    category: 'song',
    performer: '温书言',
    theme: 'star',
  },
  {
    title: 'Baby',
    category: 'song',
    performer: '唐可馨',
    theme: 'lantern',
  },
  {
    title: '爱爱爱 / 苏丽珍',
    category: 'song',
    performer: '陈景安',
    theme: 'neonlove',
  },
  {
    title: 'Time machine',
    category: 'song',
    performer: '许嘉宁、陆星遥',
    theme: 'time',
  },
  {
    title: '童话',
    category: 'song',
    performer: '林景行、江予川',
    theme: 'star',
  },
  {
    title: '难忘今宵',
    category: 'song',
    performer: '全体合唱',
    theme: 'lantern',
  },
]

export const MAIN_VISUAL: CueItem = {
  id: 'main',
  kind: 'main',
  number: null,
  title: '开场主视觉',
  category: null,
  performer: '',
  theme: 'main',
  source: 'template',
  externalDemo: null,
  mediaPath: null,
  mediaUrl: null,
  mediaName: null,
  mediaKind: null,
  mediaMissing: false,
  musicTitle: '',
  musicArtist: '',
  ...DEFAULT_TITLE_STYLE,
  ...DEFAULT_PERFORMER_STYLE,
  layerStyles: {},
}

export function buildPrograms(): CueItem[] {
  const normal: CueItem[] = PROGRAM_SEEDS.map((seed, index) => ({
    id: `p${String(index + 1).padStart(2, '0')}`,
    kind: 'program' as const,
    number: index + 1,
    title: seed.title,
    category: seed.category,
    performer: seed.performer,
    theme: seed.theme,
    source: seed.externalDemo === undefined ? 'template' : 'external',
    externalDemo: seed.externalDemo ?? null,
    mediaPath: null,
    mediaUrl: null,
    mediaName: null,
    mediaKind: null,
    mediaMissing: false,
    musicTitle: '',
    musicArtist: '',
    ...DEFAULT_TITLE_STYLE,
    ...DEFAULT_PERFORMER_STYLE,
    layerStyles: {},
  }))
  const special = (id: string, title: string, theme: ProgramTheme): CueItem => ({
    ...createBlankProgram(id, 1),
    title,
    category: 'ceremony',
    performer: '',
    theme,
  })
  return renumberPrograms([
    special('p91', '升国旗仪式', 'flag'),
    special('p92', '班长发言', 'monitor'),
    ...normal,
    special('p93', '班主任总结发言', 'teacher'),
  ])
}

/** Display numbers always follow the current order after add / delete. */
export function renumberPrograms(programs: CueItem[]): CueItem[] {
  return programs.map((program, index) => ({
    ...program,
    number: index + 1,
  }))
}

/** New programmes get a fresh stable id; existing ids never shift. */
export function nextProgramId(programs: CueItem[]): string {
  let highest = 0
  for (const program of programs) {
    // p90–p99 are reserved for fixed ceremony cues; new programmes use p01–p89.
    if (Number(program.id.slice(1)) >= 90) continue
    const match = /^p(\d+)$/.exec(program.id)
    if (match) highest = Math.max(highest, Number(match[1]))
  }
  return `p${String(highest + 1).padStart(2, '0')}`
}

export function createBlankProgram(id: string, number: number): CueItem {
  return {
    id,
    kind: 'program',
    number,
    title: '新节目',
    category: 'song',
    performer: '',
    theme: 'star',
    source: 'template',
    externalDemo: null,
    mediaPath: null,
    mediaUrl: null,
    mediaName: null,
    mediaKind: null,
    mediaMissing: false,
    musicTitle: '',
    musicArtist: '',
    ...DEFAULT_TITLE_STYLE,
    ...DEFAULT_PERFORMER_STYLE,
    layerStyles: {},
  }
}

export function isProgram(item: CueItem): item is CueItem {
  return item.kind === 'program'
}

export function formatCueLabel(item: CueItem): string {
  if (item.kind === 'main') return item.title
  const category = item.category ? CATEGORY_META[item.category].label : ''
  return `${String(item.number).padStart(2, '0')} · ${category}《${item.title}》`
}
