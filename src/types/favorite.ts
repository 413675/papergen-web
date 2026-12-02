import type { QuestionData } from './question'

/** 收藏夹 */
export interface FavoriteFolder {
  favoriteFolderId: number
  name: string
  description?: string
  sortOrder?: number
  /** 收藏题目数量 */
  questionCount: number
  /** 是否默认收藏夹 */
  defaultFolder: boolean
}

/** 收藏题目查询参数 */
export interface FavoriteQuestionQuery {
  pageNum?: number
  pageSize?: number
  /** 收藏夹ID，为空表示全部收藏 */
  favoriteFolderId?: number
  /** 题干关键字，模糊匹配 */
  keyword?: string
}

/** 收藏题目参数 */
export interface FavoriteQuestionAddParam {
  questionId: number
  favoriteFolderId?: number
  paperId?: number
  note?: string
}

/** 题目收藏状态 */
export interface FavoriteStatusItem {
  questionId: number
  favoriteQuestionId: number
}

/** 收藏题目：完整题目 + 收藏记录信息 */
export type FavoriteQuestionItem = QuestionData & {
  favoriteQuestionId: number
  favoriteFolderId?: number
  folderName?: string
  paperId?: number
  paperTitle?: string
  note?: string
  favoriteTime?: string
}
