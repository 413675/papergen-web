import { useEffect, useMemo, useState } from 'react'
import {
  App as AntdApp,
  Button,
  Card,
  FloatButton,
  Popconfirm,
  Result,
  Space,
  Spin,
  Statistic,
  Tag,
  Typography,
} from 'antd'
import { ArrowLeftOutlined, RedoOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchPaperResult, reopenExam } from '@/api/paper'
import QuestionRenderer from '@/components/Question'
import type { ExamDetail } from '@/types/paper'
import './index.scss'

export default function PaperResultPage() {
  const { paperId } = useParams()
  const navigate = useNavigate()
  const { message } = AntdApp.useApp()
  const [detail, setDetail] = useState<ExamDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [reopening, setReopening] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [activePartId, setActivePartId] = useState<number>()
  const [tocOpen, setTocOpen] = useState(false)

  useEffect(() => {
    if (!paperId) {
      return undefined
    }
    let alive = true
    fetchPaperResult(Number(paperId))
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
  const stats = useMemo(() => {
    let correct = 0
    let wrong = 0
    let pending = 0
    allQuestions.forEach((question) => {
      if (question.isCorrect === 1) {
        correct += 1
      } else if (question.isCorrect === 0) {
        wrong += 1
      } else if (question.isCorrect === 2) {
        pending += 1
      }
    })
    return { correct, wrong, pending }
  }, [allQuestions])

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

  // 滚动时高亮当前所在大题，以距页面顶部 140px 作为判定线
  useEffect(() => {
    if (!detail) {
      return undefined
    }
    const updateActivePart = () => {
      let current: number | undefined
      detail.parts.forEach((part) => {
        const element = document.getElementById(`part-${part.paperPartId}`)
        if (element && element.getBoundingClientRect().top <= 140) {
          current = part.paperPartId
        }
      })
      setActivePartId(current ?? detail.parts[0]?.paperPartId)
    }
    updateActivePart()
    window.addEventListener('scroll', updateActivePart, { passive: true })
    window.addEventListener('resize', updateActivePart)
    return () => {
      window.removeEventListener('scroll', updateActivePart)
      window.removeEventListener('resize', updateActivePart)
    }
  }, [detail])

  // 点击目录项平滑滚动到对应大题
  const scrollToPart = (paperPartId: number) => {
    document.getElementById(`part-${paperPartId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActivePartId(paperPartId)
    // 窄屏下点击后收起目录
    setTocOpen(false)
  }

  const handleReopen = async () => {
    if (!detail) {
      return
    }
    setReopening(true)
    try {
      await reopenExam(detail.examRecordId)
      message.success('已退回进行中，可以继续作答')
      navigate(`/papers/${detail.paperId}`, { replace: true })
    } catch (error) {
      message.error((error as Error).message)
    } finally {
      setReopening(false)
    }
  }

  if (loading) {
    return (
      <div className="paper-result-page paper-result-page--loading">
        <Spin size="large" tip="正在加载解析..." />
      </div>
    )
  }

  if (loadError || !detail) {
    return (
      <div className="paper-result-page paper-result-page--loading">
        <Result
          status="warning"
          title="暂无解析"
          subTitle={loadError || '试卷尚未提交'}
          extra={[
            <Button
              type="primary"
              key="practice"
              onClick={() => navigate(`/papers/${paperId}`, { replace: true })}
            >
              继续答题
            </Button>,
            <Button key="list" onClick={() => navigate('/papers')}>
              返回试卷列表
            </Button>,
          ]}
        />
      </div>
    )
  }

  return (
    <div className="paper-result-page">
      <div className="paper-result-page__inner">
        <div className="paper-result-page__header">
          <Space size={12}>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/papers')}>
              返回
            </Button>
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                {detail.title}
              </Typography.Title>
              <Space size={8} className="paper-result-page__meta">
                {detail.subject && <Tag color="blue">{detail.subject}</Tag>}
                <span>交卷时间：{detail.submittedAt ?? '-'}</span>
              </Space>
            </div>
          </Space>
          <Popconfirm
            title="退回到进行中？"
            description="将保留你的作答，但会清除本次判分结果，可再次交卷。"
            okText="退回"
            cancelText="取消"
            onConfirm={() => void handleReopen()}
          >
            <Button icon={<RedoOutlined />} loading={reopening}>
              退回进行中
            </Button>
          </Popconfirm>
        </div>

        <Card variant="borderless" className="paper-result-page__summary">
          <Statistic
            title="本次得分"
            value={detail.score}
            suffix={`/ ${detail.totalScore}`}
            valueStyle={{ color: '#4f46e5' }}
          />
          <div className="paper-result-page__stats">
            <Tag color="success">正确 {stats.correct}</Tag>
            <Tag color="error">错误 {stats.wrong}</Tag>
            <Tag color="processing">待批改 {stats.pending}</Tag>
          </div>
          <Typography.Text type="secondary" className="paper-result-page__tip">
            客观题已自动判分，答错的题目已加入错题库；简答题与大题需人工批改。
          </Typography.Text>
        </Card>

        {detail.parts.map((part) => (
          <div
            key={part.paperPartId}
            id={`part-${part.paperPartId}`}
            className="paper-result-page__anchor"
          >
            <Card variant="borderless" className="paper-result-page__part" title={part.title} extra={part.instruction}>
              {part.questions.map((question) => (
                <QuestionRenderer
                  key={question.paperQuestionId}
                  question={question}
                  index={questionNumberMap.get(question.paperQuestionId)}
                  showAnswer
                  disabled
                  value={question.userAnswer}
                />
              ))}
            </Card>
          </div>
        ))}
      </div>

      <nav
        className={
          tocOpen
            ? 'paper-result-page__toc paper-result-page__toc--open'
            : 'paper-result-page__toc'
        }
        aria-label="题型目录"
      >
        <div className="paper-result-page__toc-title">题型目录</div>
        <ul className="paper-result-page__toc-list">
          {detail.parts.map((part) => (
            <li key={part.paperPartId}>
              <button
                type="button"
                className={
                  part.paperPartId === activePartId
                    ? 'paper-result-page__toc-item paper-result-page__toc-item--active'
                    : 'paper-result-page__toc-item'
                }
                onClick={() => scrollToPart(part.paperPartId)}
              >
                <span className="paper-result-page__toc-label">{part.title}</span>
                <span className="paper-result-page__toc-count">{part.questions.length} 题</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      {/* 窄屏下的目录开关 */}
      <FloatButton
        className="paper-result-page__toc-toggle"
        icon={<UnorderedListOutlined />}
        tooltip="题型目录"
        onClick={() => setTocOpen((prev) => !prev)}
      />

      <FloatButton.BackTop
        type="primary"
        visibilityHeight={240}
        className="paper-result-page__backtop"
        tooltip="回到顶部"
      />
    </div>
  )
}
