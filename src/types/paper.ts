import type { QuestionData } from './question'

/** 试卷列表查询参数，字段均可选 */
export interface PaperQuery {
  pageNum?: number
  pageSize?: number
  /** 科目，精确匹配 */
  subject?: string
  /** 试卷名称，模糊匹配 */
  title?: string
}

/** 试卷下拉选项 */
export interface PaperOption {
  paperId: number
  title: string
  subject?: string
}

export interface PaperImportResult {
  taskId: number
  paperId: number
  title: string
  subject?: string
  questionCount: number
  totalScore: number
}

/** 错题重组试卷参数 */
export interface PaperReassembleParam {
  subject: string
  title?: string
  questionCount?: number
  durationMinutes?: number
}

/** 错题重组试卷结果 */
export interface PaperReassembleResult {
  paperId: number
  title: string
  subject: string
  questionCount: number
  totalScore: number
}

/** 当前用户视角的作答状态 */
export type PaperUserStatus = 'not_started' | 'doing' | 'submitted'

export interface PaperListItem {
  paperId: number
  title: string
  subject?: string
  description?: string
  questionCount: number
  totalScore: number
  status: PaperUserStatus
  examRecordId?: number
  score?: number
  startedAt?: string
  submittedAt?: string
  updateTime?: string
}

/** 答题详情中的题目，比展示组件多了试卷题目与判分字段 */
export type ExamQuestion = QuestionData & {
  paperQuestionId: number
  questionId: number
  userAnswer?: unknown
  isCorrect?: number
  earnedScore?: number
}

export interface ExamPart {
  paperPartId: number
  title: string
  instruction?: string
  questions: ExamQuestion[]
}

export interface ExamDetail {
  examRecordId: number
  paperId: number
  title: string
  description?: string
  subject?: string
  status: 'doing' | 'submitted'
  totalScore: number
  score: number
  startedAt?: string
  submittedAt?: string
  parts: ExamPart[]
}

/** 练习模式试卷内容：无答卷、无判分，退出即丢失 */
export interface PaperPreviewDetail extends Omit<ExamDetail, 'examRecordId' | 'status' | 'score'> {
  examRecordId?: number
  status: string
  score?: number
}

export interface AnswerSaveItem {
  paperQuestionId: number
  userAnswer: unknown
}
