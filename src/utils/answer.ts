import type { ExamQuestion } from '@/types/paper'

/** 判断单题是否已作答 */
export function isAnswered(question: ExamQuestion, value: unknown) {
  if (value == null) {
    return false
  }
  switch (question.type) {
    case 'judge':
      return typeof value === 'boolean'
    case 'short_answer':
      return typeof value === 'string' && value.trim() !== ''
    case 'choice':
      return Array.isArray(value) && value.length > 0
    case 'blank':
    case 'comprehensive':
      return Array.isArray(value) && value.some((item) => typeof item === 'string' && item.trim() !== '')
    default:
      return false
  }
}
