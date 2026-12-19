import { reactive, toRefs } from 'vue'
import { convertPixels } from '@/utils/pattern'

export type StudioPattern = ReturnType<typeof convertPixels> & { columns: number; rows: number }

const state = reactive({
  longest: 78,
  sizingMode: 'image' as 'image' | 'board',
  boardHeight: 78,
  boardWidth: 78,
  colorLimit: 33,
  mergeLevel: 'medium',
  photo: undefined as { path: string; width: number; height: number } | undefined,
  result: undefined as StudioPattern | undefined,
  preview: '',
  activeTab: 1,
  mirrored: false,
  removeWhite: false,
  repairMode: false,
  recolorMode: false,
  selectionMode: false,
  selectedCells: [] as number[],
  undoStack: [] as number[][],
  redoStack: [] as number[][],
  pendingTemplateId: '',
  sourceTemplateId: '',
})

export const studioState = state
export const {
  longest,
  sizingMode,
  boardHeight,
  boardWidth,
  colorLimit,
  mergeLevel,
  photo,
  result,
  preview,
  activeTab,
  mirrored,
  removeWhite,
  repairMode,
  recolorMode,
  selectionMode,
  selectedCells,
  undoStack,
  redoStack,
  pendingTemplateId,
  sourceTemplateId,
} = toRefs(state)
