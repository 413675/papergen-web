import { request } from './http'
import http from './http'
import type { PageResult } from '@/types/common'
import type {
  AnswerSaveItem,
  ExamDetail,
  PaperListItem,
  PaperOption,
  PaperPreviewDetail,
  PaperQuery,
  PaperReassembleParam,
  PaperReassembleResult,
} from '@/types/paper'

/** 我的试卷列表（含作答状态），支持分页与科目/名称筛选 */
export function fetchPapers(params: PaperQuery = {}) {
  return request<PageResult<PaperListItem>>({
    url: '/v1/papers',
    method: 'GET',
    params,
  })
}

/** 已有试卷的科目列表，用于筛选下拉 */
export function fetchPaperSubjects() {
  return request<string[]>({ url: '/v1/papers/subjects', method: 'GET' })
}

/** 试卷精简选项，用于来源试卷筛选 */
export function fetchPaperOptions() {
  return request<PaperOption[]>({ url: '/v1/papers/options', method: 'GET' })
}

/** 导出试卷 Word；withAnswer 为 true 时导出答案与评分标准 */
export async function downloadPaperDocx(paperId: number, withAnswer: boolean) {
  const response = await http.get<Blob>(`/v1/papers/${paperId}/export`, {
    params: { answer: withAnswer },
    responseType: 'blob',
    timeout: 120000,
  })
  return response.data
}

/** 进行中答题详情，不含答案与解析 */
export function fetchPractice(paperId: number) {
  return request<ExamDetail>({ url: `/v1/papers/${paperId}/practice`, method: 'GET' })
}

/** 已完成解析详情，含答案、解析与判分 */
export function fetchPaperResult(paperId: number) {
  return request<ExamDetail>({ url: `/v1/papers/${paperId}/result`, method: 'GET' })
}

/** 练习模式试卷内容：只读题目与答案，不产生任何答题记录 */
export function fetchPaperPreview(paperId: number) {
  return request<PaperPreviewDetail>({ url: `/v1/papers/${paperId}/preview`, method: 'GET' })
}

/** 保存作答（仅进行中） */
export function saveAnswers(examRecordId: number, answers: AnswerSaveItem[]) {
  return request<void>({
    url: `/v1/exams/${examRecordId}/answers`,
    method: 'PUT',
    data: { answers },
  })
}

/** 交卷；removeCorrectedWrong 为 true 时后端会移除本轮答对的错题 */
export function submitExam(examRecordId: number, removeCorrectedWrong = false) {
  return request<void>({
    url: `/v1/exams/${examRecordId}/submit`,
    method: 'POST',
    params: { removeCorrectedWrong },
  })
}

/** 已完成退回进行中 */
export function reopenExam(examRecordId: number) {
  return request<void>({ url: `/v1/exams/${examRecordId}/reopen`, method: 'POST' })
}

/** 删除试卷（同时删除答题记录、错题记录与导入的题目） */
export function deletePaper(paperId: number) {
  return request<void>({ url: `/v1/papers/${paperId}`, method: 'DELETE' })
}

/** 批量删除试卷 */
export function deletePapers(ids: number[]) {
  return request<void>({ url: '/v1/papers/batch', method: 'DELETE', data: { ids } })
}

/** 按科目用错题重组试卷 */
export function reassemblePaper(data: PaperReassembleParam) {
  return request<PaperReassembleResult>({ url: '/v1/papers/reassemble', method: 'POST', data })
}
