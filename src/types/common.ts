/** 通用分页结果 */
export interface PageResult<T> {
  records: T[]
  total: number
  pageNum: number
  pageSize: number
}
