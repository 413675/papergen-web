import { request } from './http'
import type { PageResult } from '@/types/common'
import type { WrongQuestionItem, WrongQuestionQuery } from '@/types/wrong'

/** 我的错题列表，含答案与解析，支持分页与科目/来源试卷筛选 */
export function fetchWrongQuestions(params: WrongQuestionQuery = {}) {
  return request<PageResult<WrongQuestionItem>>({
    url: '/v1/wrong-questions',
    method: 'GET',
    params,
  })
}

/** 删除一条错题记录 */
export function deleteWrongQuestion(wrongQuestionId: number) {
  return request<void>({ url: `/v1/wrong-questions/${wrongQuestionId}`, method: 'DELETE' })
}

/** 批量删除错题记录 */
export function deleteWrongQuestions(ids: number[]) {
  return request<void>({ url: '/v1/wrong-questions/batch', method: 'DELETE', data: { ids } })
}
