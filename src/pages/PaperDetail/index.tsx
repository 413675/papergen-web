import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  App as AntdApp,
  Button,
  Card,
  Checkbox,
  FloatButton,
  Popconfirm,
  Progress,
  Result,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd'
import { ArrowLeftOutlined, CheckCircleOutlined, MenuFoldOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchPractice, saveAnswers, submitExam } from '@/api/paper'
import QuestionRenderer from '@/components/Question'
import type { AnswerSaveItem, ExamDetail } from '@/types/paper'
import { isAnswered } from '@/utils/answer'
import './index.scss'

export default function PaperDetailPage() {
  const { paperId } = useParams()
  const navigate = useNavigate()
  const { message } = AntdApp.useApp()
  const [detail, setDetail] = useState<ExamDetail | null>(null)
  const [answers, setAnswers] = useState<Record<number, unknown>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  // 宽屏默认展开答题卡，窄屏默认收起
  const [tocOpen, setTocOpen] = useState(
    () => !window.matchMedia('(max-width: 1399px)').matches,
  )
  const [removeCorrectedWrong, setRemoveCorrectedWrong] = useState(false)
  // 点击答题卡后短暂标记目标题目，帮助定位
  const [flashId, setFlashId] = useState<number | null>(null)
  const flashTimerRef = useRef<number | undefined>(undefined)
  const timerRef = useRef<number | undefined>(undefined)
  const latestAnswersRef = useRef<Record<number, unknown>>({})

  useEffect(() => {
    if (!paperId) {
      return undefined
    }
    let alive = true
    fetchPractice(Number(paperId))
      .then((data) => {
        if (!alive) {
          return
        }
        if (data.status === 'submitted') {
          navigate(`/papers/${paperId}/result`, { replace: true })
          return
        }
        const initial: Record<number, unknown> = {}
        data.parts.forEach((part) =>
          part.questions.forEach((question) => {
            if (question.userAnswer !== undefined && question.userAnswer !== null) {
              initial[question.paperQuestionId] = question.userAnswer
            }
          }),
        )
        latestAnswersRef.current = initial
        setDetail(data)
        setAnswers(initial)
      })
      .catch((error: Error) => message.error(error.message))
      .finally(() => {
        if (alive) {
          setLoading(false)
        }
      })
    return () => {
      alive = false
    }
  }, [paperId, navigate, message])

  useEffect(
    () => () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current)
      }
    },
    [],
  )

  const persist = useCallback(
    async (snapshot: Record<number, unknown>): Promise<boolean> => {
      if (!detail) {
        return false
      }
      const items: AnswerSaveItem[] = Object.entries(snapshot).map(([key, userAnswer]) => ({
        paperQuestionId: Number(key),
        userAnswer,
      }))
      if (items.length === 0) {
        return true
      }
      setSaving(true)
      try {
        await saveAnswers(detail.examRecordId, items)
        return true
      } catch (error) {
        message.error((error as Error).message)
        return false
      } finally {
        setSaving(false)
      }
    },
    [detail, message],
  )

  const scheduleSave = (snapshot: Record<number, unknown>) => {
    latestAnswersRef.current = snapshot
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
    }
    timerRef.current = window.setTimeout(() => {
      timerRef.current = undefined
      void persist(latestAnswersRef.current)
    }, 800)
  }

  const handleChange = (paperQuestionId: number, value: unknown) => {
    const next = { ...answers, [paperQuestionId]: value }
    setAnswers(next)
    scheduleSave(next)
  }

  const handleSubmit = async () => {
    if (!detail) {
      return
    }
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
      timerRef.current = undefined
    }
    setSubmitting(true)
    try {
      const saved = await persist(latestAnswersRef.current)
      if (!saved) {
        return
      }
      await submitExam(detail.examRecordId, removeCorrectedWrong)
      message.success('交卷成功')
      navigate(`/papers/${detail.paperId}/result`, { replace: true })
    } catch (error) {
      message.error((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const allQuestions = useMemo(
    () => detail?.parts.flatMap((part) => part.questions) ?? [],
    [detail],
  )
  const answeredCount = useMemo(
    () => allQuestions.filter((question) => isAnswered(question, answers[question.paperQuestionId])).length,
    [allQuestions, answers],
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

  // 点击答题卡格子平滑滚动到对应题目，并高亮目标题目
  const scrollToQuestion = (paperQuestionId: number) => {
    document.getElementById(`question-${paperQuestionId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

    // 先清空再设置，保证连续点同一题也能重播高亮动画
    window.clearTimeout(flashTimerRef.current)
    setFlashId(null)
    window.requestAnimationFrame(() => setFlashId(paperQuestionId))
    flashTimerRef.current = window.setTimeout(() => setFlashId(null), 1800)

    // 窄屏下答题卡会遮挡题目，点击后自动收起
    if (window.matchMedia('(max-width: 1399px)').matches) {
      setTocOpen(false)
    }
  }

  // 卸载时清掉高亮计时器
  useEffect(() => () => window.clearTimeout(flashTimerRef.current), [])

  if (loading) {
    return (
      <div className="paper-detail-page paper-detail-page--loading">
        <Spin size="large" tip="正在加载试卷..." />
      </div>
    )
  }

  if (!detail) {
    return (
      <div className="paper-detail-page paper-detail-page--loading">
        <Result
          status="warning"
          title="试卷加载失败"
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
    <div className="paper-detail-page">
      <div className="paper-detail-page__inner">
        <div className="paper-detail-page__header">
          <Space size={12}>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/papers')}>
              返回
            </Button>
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                {detail.title}
              </Typography.Title>
              <Space size={8} className="paper-detail-page__meta">
                {detail.subject && <Tag>{detail.subject}</Tag>}
                <span>共 {allQuestions.length} 题</span>
                <span>总分 {detail.totalScore} 分</span>
              </Space>
            </div>
          </Space>
          <div className="paper-detail-page__progress">
            <Progress
              type="circle"
              size={64}
              percent={
                allQuestions.length === 0
                  ? 0
                  : Math.round((answeredCount / allQuestions.length) * 100)
              }
            />
            <span>
              已答 {answeredCount} / {allQuestions.length}
            </span>
          </div>
        </div>

        {detail.parts.map((part) => (
          <div
            key={part.paperPartId}
            id={`part-${part.paperPartId}`}
            className="paper-detail-page__anchor"
          >
            <Card
              className="paper-detail-page__part"
              title={part.title}
              extra={part.instruction}
            >
              {part.questions.map((question) => (
                <div
                  key={question.paperQuestionId}
                  id={`question-${question.paperQuestionId}`}
                  className={
                    flashId === question.paperQuestionId
                      ? 'paper-detail-page__question paper-detail-page__question--flash'
                      : 'paper-detail-page__question'
                  }
                >
                  <QuestionRenderer
                    question={question}
                    index={questionNumberMap.get(question.paperQuestionId)}
                    value={answers[question.paperQuestionId]}
                    onChange={(value) => handleChange(question.paperQuestionId, value)}
                  />
                </div>
              ))}
            </Card>
          </div>
        ))}

        <div className="paper-detail-page__footer">
          <span className="paper-detail-page__saving">{saving ? '正在保存作答...' : '作答会自动保存'}</span>
          <Checkbox
            checked={removeCorrectedWrong}
            onChange={(event) => setRemoveCorrectedWrong(event.target.checked)}
          >
            移除本轮答对的错题
          </Checkbox>
          <Popconfirm
            title="确定提交试卷吗？"
            description="提交后客观题自动判分，错题进入错题库；如需修改可再退回进行中。"
            okText="交卷"
            cancelText="再检查一下"
            onConfirm={() => void handleSubmit()}
          >
            <Button
              type="primary"
              size="large"
              icon={<CheckCircleOutlined />}
              loading={submitting}
            >
              交卷
            </Button>
          </Popconfirm>
        </div>
      </div>

      {/* 右侧答题卡与浮钮：浮钮始终排在答题卡下方 */}
      <div className="paper-detail-page__side">
        {detail.parts.length > 0 && (
          <nav
            className={
              tocOpen
                ? 'paper-detail-page__toc'
                : 'paper-detail-page__toc paper-detail-page__toc--hidden'
            }
            aria-label="答题卡"
          >
            <div className="paper-detail-page__toc-title">
              答题卡
              <span className="paper-detail-page__toc-total">
                {answeredCount}/{allQuestions.length}
              </span>
            </div>
            {detail.parts.map((part) => {
              const doneCount = part.questions.filter((question) =>
                isAnswered(question, answers[question.paperQuestionId]),
              ).length
              return (
                <div key={part.paperPartId} className="paper-detail-page__toc-section">
                  <div className="paper-detail-page__toc-section-title">
                    <span>{part.title}</span>
                    <span>
                      {doneCount}/{part.questions.length}
                    </span>
                  </div>
                  <div className="paper-detail-page__toc-grid">
                    {part.questions.map((question) => {
                      const done = isAnswered(question, answers[question.paperQuestionId])
                      const cellClass = ['paper-detail-page__toc-cell']
                      if (done) {
                        cellClass.push('paper-detail-page__toc-cell--done')
                      }
                      if (flashId === question.paperQuestionId) {
                        cellClass.push('paper-detail-page__toc-cell--flash')
                      }
                      return (
                        <button
                          key={question.paperQuestionId}
                          type="button"
                          className={cellClass.join(' ')}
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
        )}

        {/* 答题卡开关与回到顶部 */}
        <div className="paper-detail-page__side-actions">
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
