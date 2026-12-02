import { useEffect, useMemo, useState } from 'react'
import { Button, Card, FloatButton, Result, Space, Spin, Tag, Typography } from 'antd'
import {
  ArrowLeftOutlined,
  MenuFoldOutlined,
  StarFilled,
  StarOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchPaperPreview } from '@/api/paper'
import QuestionRenderer from '@/components/Question'
import { useQuestionFavorites } from '@/hooks/useQuestionFavorites'
import type { PaperPreviewDetail } from '@/types/paper'
import { isAnswered } from '@/utils/answer'
import './index.scss'

/**
 * 试卷练习：纯前端作答，不保存、不交卷，做完一题立即显示该题解析。
 */
export default function PaperExercisePage() {
  const { paperId } = useParams()
  const navigate = useNavigate()
  const [detail, setDetail] = useState<PaperPreviewDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  // 作答与解析状态只保存在内存中，退出页面即丢失
  const [answers, setAnswers] = useState<Record<number, unknown>>({})
  const [revealed, setRevealed] = useState<Record<number, boolean>>({})
  // 宽屏默认展开答题卡，窄屏默认收起
  const [tocOpen, setTocOpen] = useState(
    () => !window.matchMedia('(max-width: 1399px)').matches,
  )

  useEffect(() => {
    if (!paperId) {
      return undefined
    }
    let alive = true
    fetchPaperPreview(Number(paperId))
      .then((data) => {
        if (alive) {
          setDetail(data)
        }
      })
      .catch((error: Error) => {
        if (alive) {
          setLoadError(error.message)
        }
      })
      .finally(() => {
        if (alive) {
          setLoading(false)
        }
      })
    return () => {
      alive = false
    }
  }, [paperId])

  const allQuestions = useMemo(
    () => detail?.parts.flatMap((part) => part.questions) ?? [],
    [detail],
  )
  const questionIds = useMemo(
    () =>
      allQuestions
        .map((question) => question.questionId)
        .filter((questionId): questionId is number => questionId != null),
    [allQuestions],
  )
  const { favorites, busyQuestionId, toggleFavorite } = useQuestionFavorites(
    questionIds,
    detail?.paperId,
  )

  const questionNumberMap = useMemo(() => {
    const map = new Map<number, number>()
    let index = 0
    detail?.parts.forEach((part) =>
      part.questions.forEach((question) => {
        index += 1
        map.set(question.paperQuestionId, index)
      }),
    )
    return map
  }, [detail])

  const answeredCount = allQuestions.filter((question) =>
    isAnswered(question, answers[question.paperQuestionId]),
  ).length
  const revealedCount = allQuestions.filter((question) => revealed[question.paperQuestionId]).length

  const handleChange = (paperQuestionId: number, value: unknown) => {
    if (revealed[paperQuestionId]) {
      return
    }
    setAnswers((prev) => ({ ...prev, [paperQuestionId]: value }))
  }

  // 对答案：立刻展示该题答案与解析，之后该题改为只读
  const reveal = (paperQuestionId: number) => {
    setRevealed((prev) => ({ ...prev, [paperQuestionId]: true }))
  }

  // 点击答题卡格子平滑滚动到对应题目
  const scrollToQuestion = (paperQuestionId: number) => {
    document.getElementById(`question-${paperQuestionId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    // 窄屏下答题卡会遮挡题目，点击后自动收起
    if (window.matchMedia('(max-width: 1399px)').matches) {
      setTocOpen(false)
    }
  }

  if (loading) {
    return (
      <div className="paper-exercise-page paper-exercise-page--loading">
        <Spin size="large" tip="正在加载练习试卷..." />
      </div>
    )
  }

  if (loadError || !detail) {
    return (
      <div className="paper-exercise-page paper-exercise-page--loading">
        <Result
          status="warning"
          title="练习试卷加载失败"
          subTitle={loadError || '试卷不存在'}
          extra={
            <Button type="primary" onClick={() => navigate('/papers')}>
              返回试卷列表
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="paper-exercise-page">
      <div className="paper-exercise-page__inner">
        <div className="paper-exercise-page__header">
          <Space size={12}>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/papers')}>
              返回
            </Button>
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                {detail.title}
              </Typography.Title>
              <Space size={8} className="paper-exercise-page__meta">
                {detail.subject && <Tag color="blue">{detail.subject}</Tag>}
                <Tag color="orange">练习模式 · 不保存记录</Tag>
                <span>共 {allQuestions.length} 题</span>
              </Space>
            </div>
          </Space>
          <div className="paper-exercise-page__progress">
            <span>
              已答 {answeredCount} / {allQuestions.length}
            </span>
            <span>
              已看解析 {revealedCount} / {allQuestions.length}
            </span>
          </div>
        </div>

        {detail.parts.map((part) => (
          <div key={part.paperPartId} className="paper-exercise-page__part">
            <Card variant="borderless" title={part.title} extra={part.instruction}>
              {part.questions.map((question) => {
                const questionId = question.questionId
                const favoriteQuestionId = questionId != null ? favorites[questionId] : undefined
                const isRevealed = Boolean(revealed[question.paperQuestionId])
                return (
                  <div
                    key={question.paperQuestionId}
                    id={`question-${question.paperQuestionId}`}
                    className="paper-exercise-page__question"
                  >
                    {questionId != null && (
                      <button
                        type="button"
                        className={
                          favoriteQuestionId
                            ? 'paper-exercise-page__favorite paper-exercise-page__favorite--active'
                            : 'paper-exercise-page__favorite'
                        }
                        title={favoriteQuestionId ? '取消收藏' : '收藏本题'}
                        aria-label={favoriteQuestionId ? '取消收藏' : '收藏本题'}
                        disabled={busyQuestionId === questionId}
                        onClick={() => void toggleFavorite(questionId)}
                      >
                        {favoriteQuestionId ? <StarFilled /> : <StarOutlined />}
                      </button>
                    )}
                    <QuestionRenderer
                      question={question}
                      index={questionNumberMap.get(question.paperQuestionId)}
                      value={answers[question.paperQuestionId]}
                      onChange={(value) => handleChange(question.paperQuestionId, value)}
                      showAnswer={isRevealed}
                      disabled={isRevealed}
                    />
                    <div className="paper-exercise-page__question-foot">
                      {isRevealed ? (
                        <Tag color="success">已查看解析</Tag>
                      ) : (
                        <Button
                          type="primary"
                          size="small"
                          disabled={!isAnswered(question, answers[question.paperQuestionId])}
                          onClick={() => reveal(question.paperQuestionId)}
                        >
                          对答案
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </Card>
          </div>
        ))}
      </div>

      {/* 右侧答题卡与浮钮：浮钮始终排在答题卡下方 */}
      <div className="paper-exercise-page__side">
        <nav
          className={
            tocOpen
              ? 'paper-exercise-page__toc'
              : 'paper-exercise-page__toc paper-exercise-page__toc--hidden'
          }
          aria-label="答题卡"
        >
          <div className="paper-exercise-page__toc-title">
            答题卡
            <span className="paper-exercise-page__toc-total">
              已答 {answeredCount}/{allQuestions.length}
            </span>
          </div>
          {detail.parts.map((part) => {
            const partDone = part.questions.filter((question) =>
              isAnswered(question, answers[question.paperQuestionId]),
            ).length
            return (
              <div key={part.paperPartId} className="paper-exercise-page__toc-section">
                <div className="paper-exercise-page__toc-section-title">
                  <span>{part.title}</span>
                  <span>
                    {partDone}/{part.questions.length}
                  </span>
                </div>
                <div className="paper-exercise-page__toc-grid">
                  {part.questions.map((question) => {
                    const done = isAnswered(question, answers[question.paperQuestionId])
                    return (
                      <button
                        key={question.paperQuestionId}
                        type="button"
                        className={
                          done
                            ? 'paper-exercise-page__toc-cell paper-exercise-page__toc-cell--done'
                            : 'paper-exercise-page__toc-cell'
                        }
                        onClick={() => scrollToQuestion(question.paperQuestionId)}
                      >
                        {questionNumberMap.get(question.paperQuestionId)}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>

        {/* 答题卡开关与回到顶部 */}
        <div className="paper-exercise-page__side-actions">
          <FloatButton
            style={{ position: 'relative', inset: 'auto' }}
            icon={tocOpen ? <MenuFoldOutlined /> : <UnorderedListOutlined />}
            tooltip={tocOpen ? '收起答题卡' : '展开答题卡'}
            onClick={() => setTocOpen((prev) => !prev)}
          />
          <FloatButton.BackTop
            type="primary"
            visibilityHeight={240}
            style={{ position: 'relative', inset: 'auto' }}
            tooltip="回到顶部"
          />
        </div>
      </div>
    </div>
  )
}
