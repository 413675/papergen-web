import { useEffect, useState } from 'react'
import {
  App as AntdApp,
  Button,
  Card,
  Checkbox,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd'
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  DownOutlined,
  PlusOutlined,
  ReloadOutlined,
  UpOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { fetchPaperOptions, fetchPaperSubjects, reassemblePaper } from '@/api/paper'
import { deleteWrongQuestion, deleteWrongQuestions, fetchWrongQuestions } from '@/api/wrong'
import QuestionRenderer from '@/components/Question'
import type { PaperOption, PaperReassembleParam } from '@/types/paper'
import type { WrongQuestionItem } from '@/types/wrong'
import './index.scss'

const TYPE_LABELS: Record<string, string> = {
  choice: '选择题',
  blank: '填空题',
  judge: '判断题',
  short_answer: '简答题',
  comprehensive: '综合题',
}

const TYPE_COLORS: Record<string, string> = {
  choice: 'blue',
  blank: 'cyan',
  judge: 'purple',
  short_answer: 'orange',
  comprehensive: 'geekblue',
}

const PAGE_SIZE_OPTIONS = [10, 20, 50]

export default function WrongQuestionsPage() {
  const navigate = useNavigate()
  const { message } = AntdApp.useApp()
  const [items, setItems] = useState<WrongQuestionItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [pageNum, setPageNum] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  // 用于在页码/筛选不变时（删除后、点击刷新）重新拉取列表
  const [reloadKey, setReloadKey] = useState(0)
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [reassembleOpen, setReassembleOpen] = useState(false)
  const [reassembling, setReassembling] = useState(false)
  const [form] = Form.useForm<PaperReassembleParam>()
  const [subjectFilter, setSubjectFilter] = useState<string>()
  const [paperFilter, setPaperFilter] = useState<number>()
  // 筛选下拉选项来自后端，一次加载
  const [subjects, setSubjects] = useState<string[]>([])
  const [paperOptions, setPaperOptions] = useState<PaperOption[]>([])

  const hasFilter = Boolean(subjectFilter || paperFilter)

  useEffect(() => {
    let alive = true
    fetchPaperSubjects()
      .then((data) => {
        if (alive) {
          setSubjects(data)
        }
      })
      .catch(() => {
        /* 科目选项加载失败不阻塞列表 */
      })
    fetchPaperOptions()
      .then((data) => {
        if (alive) {
          setPaperOptions(data)
        }
      })
      .catch(() => {
        /* 试卷选项加载失败不阻塞列表 */
      })
    return () => {
      alive = false
    }
  }, [])

  // 服务端分页列表
  useEffect(() => {
    let alive = true
    fetchWrongQuestions({ pageNum, pageSize, subject: subjectFilter, paperId: paperFilter })
      .then((data) => {
        if (!alive) {
          return
        }
        setItems(data.records)
        setTotal(data.total)
      })
      .catch((error: Error) => {
        if (alive) {
          message.error(error.message)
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
  }, [pageNum, pageSize, subjectFilter, paperFilter, reloadKey, message])

  const toggleAnswer = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  // 切换筛选时回到第一页并清空勾选
  const handleSubjectFilterChange = (value?: string) => {
    setLoading(true)
    setSubjectFilter(value)
    setPageNum(1)
    setSelectedIds(new Set())
  }

  const handlePaperFilterChange = (value?: number) => {
    setLoading(true)
    setPaperFilter(value)
    setPageNum(1)
    setSelectedIds(new Set())
  }

  const clearFilters = () => {
    setLoading(true)
    setSubjectFilter(undefined)
    setPaperFilter(undefined)
    setPageNum(1)
    setSelectedIds(new Set())
  }

  // 删除后刷新：当前页删空且不在第一页时自动回退一页
  const refreshAfterDelete = (deletedCount: number) => {
    setLoading(true)
    setSelectedIds(new Set())
    if (items.length <= deletedCount && pageNum > 1) {
      setPageNum((prev) => Math.max(1, prev - 1))
    } else {
      setReloadKey((key) => key + 1)
    }
  }

  const handleDelete = async (item: WrongQuestionItem) => {
    try {
      await deleteWrongQuestion(item.wrongQuestionId)
      message.success('错题已删除')
      refreshAfterDelete(1)
    } catch (error) {
      message.error((error as Error).message)
    }
  }

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const handleBatchDelete = async () => {
    if (selectedIds.size === 0) {
      return
    }
    const ids = Array.from(selectedIds)
    try {
      await deleteWrongQuestions(ids)
      message.success(`已删除 ${ids.length} 道错题`)
      refreshAfterDelete(ids.length)
    } catch (error) {
      message.error((error as Error).message)
    }
  }

  const applyDefaultConfig = () => {
    const first = subjects[0]
    form.setFieldsValue({
      subject: first,
      title: first ? `${first}·错题重组卷` : '',
      questionCount: undefined,
      durationMinutes: 60,
    })
  }

  const openReassembleModal = () => {
    applyDefaultConfig()
    setReassembleOpen(true)
  }

  const handleSubjectChange = (subject: string) => {
    form.setFieldsValue({ title: `${subject}·错题重组卷` })
  }

  const handleReassemble = async () => {
    let values: PaperReassembleParam
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    setReassembling(true)
    try {
      const result = await reassemblePaper(values)
      message.success(`已生成《${result.title}》，共 ${result.questionCount} 题`)
      setReassembleOpen(false)
      navigate(`/papers/${result.paperId}`)
    } catch (error) {
      message.error((error as Error).message)
    } finally {
      setReassembling(false)
    }
  }

  return (
    <div className="wrong-questions-page">
      <div className="wrong-questions-page__inner">
        <div className="wrong-questions-page__header">
          <Space size={12}>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>
              返回
            </Button>
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                错题本
              </Typography.Title>
              <Typography.Text type="secondary">
                共 {total} 道错题{hasFilter ? '（已筛选）' : ''}
                ，按最近错误时间排序，可展开查看答案与解析
              </Typography.Text>
            </div>
          </Space>
          <Space size={8}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              disabled={subjects.length === 0}
              onClick={openReassembleModal}
            >
              重组试卷
            </Button>
            <Popconfirm
              title={`删除选中的 ${selectedIds.size} 道错题？`}
              description="删除后不可恢复，后续答错会重新收录。"
              okText="删除"
              okButtonProps={{ danger: true }}
              cancelText="取消"
              onConfirm={() => void handleBatchDelete()}
            >
              <Button danger disabled={selectedIds.size === 0}>
                批量删除{selectedIds.size > 0 ? `（${selectedIds.size}）` : ''}
              </Button>
            </Popconfirm>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => {
                setLoading(true)
                setSelectedIds(new Set())
                setReloadKey((key) => key + 1)
              }}
              loading={loading}
            >
              刷新
            </Button>
          </Space>
        </div>

        <div className="wrong-questions-page__filters">
          <Space size={8} wrap>
            <Select
              allowClear
              placeholder="全部科目"
              style={{ width: 180 }}
              value={subjectFilter}
              options={subjects.map((subject) => ({ value: subject, label: subject }))}
              onChange={handleSubjectFilterChange}
            />
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="全部试卷"
              style={{ width: 260 }}
              value={paperFilter}
              options={paperOptions.map((paper) => ({
                value: paper.paperId,
                label: paper.title,
              }))}
              onChange={handlePaperFilterChange}
            />
            {hasFilter && (
              <Button type="link" onClick={clearFilters}>
                清除筛选
              </Button>
            )}
          </Space>
          <Typography.Text type="secondary">共 {total} 道</Typography.Text>
        </div>

        {loading ? (
          <div className="wrong-questions-page__loading">
            <Spin size="large" tip="正在加载错题..." />
          </div>
        ) : total === 0 ? (
          hasFilter ? (
            <Card variant="borderless" className="wrong-questions-page__empty">
              <Empty description="当前筛选条件下没有错题">
                <Button onClick={clearFilters}>清除筛选</Button>
              </Empty>
            </Card>
          ) : (
            <Card variant="borderless" className="wrong-questions-page__empty">
              <Empty description="还没有错题，交卷后答错的客观题会自动收录到这里" />
            </Card>
          )
        ) : (
          <>
            <div className="wrong-questions-page__list">
              {items.map((item, index) => {
                const showAnswer = expanded.has(item.wrongQuestionId)
                return (
                  <Card
                    key={item.wrongQuestionId}
                    variant="borderless"
                    className="wrong-questions-page__item"
                    title={
                      <div className="wrong-questions-page__meta">
                        <Checkbox
                          checked={selectedIds.has(item.wrongQuestionId)}
                          onChange={() => toggleSelect(item.wrongQuestionId)}
                        />
                        <Tag color={TYPE_COLORS[item.type] ?? 'default'}>
                          {TYPE_LABELS[item.type] ?? item.type}
                        </Tag>
                        {item.subject && <Tag color="blue">{item.subject}</Tag>}
                        <Tag color="error">错 {item.wrongCount} 次</Tag>
                        {item.mastered === 1 && <Tag color="success">已掌握</Tag>}
                        {item.paperTitle && (
                          <span className="wrong-questions-page__paper">
                            来源：{item.paperTitle}
                          </span>
                        )}
                      </div>
                    }
                    extra={
                      <Space size={4}>
                        <Button
                          type="link"
                          icon={showAnswer ? <UpOutlined /> : <DownOutlined />}
                          onClick={() => toggleAnswer(item.wrongQuestionId)}
                        >
                          {showAnswer ? '收起答案' : '查看答案'}
                        </Button>
                        <Popconfirm
                          title="删除这道错题？"
                          description="删除后不可恢复，后续答错会重新收录。"
                          okText="删除"
                          okButtonProps={{ danger: true }}
                          cancelText="取消"
                          onConfirm={() => void handleDelete(item)}
                        >
                          <Button type="link" danger icon={<DeleteOutlined />}>
                            删除
                          </Button>
                        </Popconfirm>
                      </Space>
                    }
                  >
                    {/* 题号按整体分页连续编号 */}
                    <QuestionRenderer
                      question={item}
                      index={(pageNum - 1) * pageSize + index + 1}
                      showAnswer={showAnswer}
                    />
                    {item.lastWrongTime && (
                      <div className="wrong-questions-page__time">
                        最近答错：{item.lastWrongTime}
                      </div>
                    )}
                  </Card>
                )
              })}
            </div>

            <div className="wrong-questions-page__pagination">
              <Pagination
                current={pageNum}
                pageSize={pageSize}
                total={total}
                showSizeChanger
                pageSizeOptions={PAGE_SIZE_OPTIONS}
                showTotal={(count) => `共 ${count} 道错题`}
                onChange={(page, size) => {
                  setLoading(true)
                  setSelectedIds(new Set())
                  if (size !== pageSize) {
                    setPageSize(size)
                    setPageNum(1)
                  } else {
                    setPageNum(page)
                  }
                }}
              />
            </div>
          </>
        )}
      </div>

      <Modal
        title="错题重组试卷"
        open={reassembleOpen}
        onCancel={() => setReassembleOpen(false)}
        forceRender
        footer={[
          <Button key="default" onClick={applyDefaultConfig}>
            恢复默认
          </Button>,
          <Button key="cancel" onClick={() => setReassembleOpen(false)}>
            取消
          </Button>,
          <Button
            key="ok"
            type="primary"
            loading={reassembling}
            onClick={() => void handleReassemble()}
          >
            生成并开始答题
          </Button>,
        ]}
      >
        <Typography.Paragraph type="secondary">
          只会使用所选科目下的错题，随机抽取题目组成试卷。
        </Typography.Paragraph>
        <Form form={form} layout="vertical">
          <Form.Item
            label="科目"
            name="subject"
            rules={[{ required: true, message: '请选择科目' }]}
          >
            <Select
              placeholder="请选择错题的科目"
              options={subjects.map((subject) => ({ value: subject, label: subject }))}
              onChange={handleSubjectChange}
            />
          </Form.Item>
          <Form.Item
            label="试卷名称"
            name="title"
            rules={[{ max: 200, message: '试卷名称不能超过 200 个字符' }]}
          >
            <Input placeholder="留空则自动生成" />
          </Form.Item>
          <Form.Item
            label="题目数量"
            name="questionCount"
            extra="不超过该科目下的错题数量，留空则使用全部错题"
          >
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="答题时长（分钟）" name="durationMinutes">
            <InputNumber min={1} max={600} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
