import { request } from './http'
import type { PageResult } from '@/types/common'
import type {
  FavoriteFolder,
  FavoriteQuestionAddParam,
  FavoriteQuestionItem,
  FavoriteQuestionQuery,
  FavoriteStatusItem,
} from '@/types/favorite'

/** 收藏一道题目，重复收藏时返回已有收藏记录ID */
export function addFavoriteQuestion(param: FavoriteQuestionAddParam) {
  return request<number>({
    url: '/v1/favorites/questions',
    method: 'POST',
    data: param,
  })
}

/** 查询一组题目的收藏状态 */
export function fetchFavoriteStatus(questionIds: number[]) {
  return request<FavoriteStatusItem[]>({
    url: '/v1/favorites/status',
    method: 'GET',
    params: { questionIds: questionIds.join(',') },
  })
}

/** 我的收藏夹列表，默认收藏夹置顶，含题目数量 */
export function fetchFavoriteFolders() {
  return request<FavoriteFolder[]>({
    url: '/v1/favorites/folders',
    method: 'GET',
  })
}

/** 收藏题目分页列表，含答案与解析，可按收藏夹与题干关键字筛选 */
export function fetchFavoriteQuestions(params: FavoriteQuestionQuery = {}) {
  return request<PageResult<FavoriteQuestionItem>>({
    url: '/v1/favorites/questions',
    method: 'GET',
    params,
  })
}

/** 收藏题目详情，含完整题目、答案与解析 */
export function fetchFavoriteDetail(favoriteQuestionId: number) {
  return request<FavoriteQuestionItem>({
    url: `/v1/favorites/questions/${favoriteQuestionId}`,
    method: 'GET',
  })
}

/** 取消收藏 */
export function removeFavoriteQuestion(favoriteQuestionId: number) {
  return request<void>({
    url: `/v1/favorites/questions/${favoriteQuestionId}`,
    method: 'DELETE',
  })
}
