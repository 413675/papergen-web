import { useEffect, useState } from 'react'
import { App as AntdApp } from 'antd'
import { addFavoriteQuestion, fetchFavoriteStatus, removeFavoriteQuestion } from '@/api/favorite'

/**
 * 题目收藏状态：批量加载一组题目的收藏情况，并提供单个题目的收藏/取消收藏切换。
 * questionIds 需由调用方 useMemo 保持引用稳定。
 */
export function useQuestionFavorites(questionIds: number[], paperId?: number) {
  const { message } = AntdApp.useApp()
  const [favorites, setFavorites] = useState<Record<number, number>>({})
  const [busyQuestionId, setBusyQuestionId] = useState<number | null>(null)

  useEffect(() => {
    if (questionIds.length === 0) {
      return undefined
    }
    let alive = true
    fetchFavoriteStatus(questionIds)
      .then((list) => {
        if (!alive) {
          return
        }
        const map: Record<number, number> = {}
        list.forEach((item) => {
          map[item.questionId] = item.favoriteQuestionId
        })
        setFavorites(map)
      })
      .catch(() => {
        // 收藏状态加载失败不阻塞题目展示
      })
    return () => {
      alive = false
    }
  }, [questionIds, message])

  const toggleFavorite = async (questionId: number) => {
    if (busyQuestionId != null) {
      return
    }
    const favoriteQuestionId = favorites[questionId]
    setBusyQuestionId(questionId)
    try {
      if (favoriteQuestionId) {
        await removeFavoriteQuestion(favoriteQuestionId)
        setFavorites((prev) => {
          const next = { ...prev }
          delete next[questionId]
          return next
        })
        message.success('已取消收藏')
      } else {
        const createdId = await addFavoriteQuestion({ questionId, paperId })
        setFavorites((prev) => ({ ...prev, [questionId]: createdId }))
        message.success('已收藏')
      }
    } catch (error) {
      message.error((error as Error).message)
    } finally {
      setBusyQuestionId(null)
    }
  }

  return { favorites, busyQuestionId, toggleFavorite }
}
