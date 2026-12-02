import { useEffect, useState } from 'react'
import {
  App as AntdApp,
  Button,
  Card,
  Dropdown,
  Input,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd'
import type { TableColumnsType } from 'antd'
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import {
  deletePaper,
  deletePapers,
  downloadPaperDocx,
  fetchPaperSubjects,
  fetchPapers,
} from '@/api/paper'
import type { PaperListItem, PaperUserStatus } from '@/types/paper'
import './index.scss'

const STATUS_TAGS: Record<PaperUserStatus, { color: string; text: string }> = {
  not_started: { color: 'default', text: '未开始' },
  doing: { color: 'processing', text: '进行中' },
  submitted: { color: 'success', text: '已完成' },
}

const PAGE_SIZE_OPTIONS = [10, 20, 50]

export default function PaperListPage() {
  const navigate = useNavigate()
  const { message } = AntdApp.useApp()
  const [papers, setPapers] = useState<PaperListItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [selectedKeys, setSelectedKeys] = useState<number[]>([])
  const [pageNum, setPageNum] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  // 科目筛选与已生效的名称关键字（名称输入框内容单独保存，回车/点击搜索后才生效）
  const [subject, setSubject] = useState<string>()
  const [title, setTitle] = useState('')
  const [titleInput, setTitleInput] = useState('')
  const [subjects, setSubjects] = useState<string[]>([])
  // 用于在页码/筛选不变时（删除后、点击刷新）重新拉取列表
  const [reloadKey, setReloadKey] = useState(0)

  const hasFilter = Boolean(subject || title)

  // 科目下拉选项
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
    return () => {
      alive = false
    }
  }, [])

  // 服务端分页列表
  useEffect(() => {
    let alive = true
    fetchPapers({ pageNum, pageSize, subject, title: title || undefined })
      .then((data) => {
        if (!alive) {
          return
        }
        setPapers(data.records)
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
  }, [pageNum, pageSize, subject, title, reloadKey, message])

  // 筛选或分页变化后重新查询，并清空勾选避免误删
  const resetQuery = (next: () => void) => {
    setLoading(true)
    setSelectedKeys([])
    next()
  }

  const handleSubjectChange = (value?: string) => {
    resetQuery(() => {
      setSubject(value)
      setPageNum(1)
    })
  }

  // 名称搜索（回车或点击搜索按钮触发）
  const handleTitleSearch = (value: string) => {
    const keyword = value.trim()
    setTitleInput(keyword)
    // 关键字未变化且已在第一页时不会触发请求，避免 loading 卡住
    if (keyword === title && pageNum === 1) {
      return
    }
    resetQuery(() => {
      setTitle(keyword)
      setPageNum(1)
    })
  }

  const handleTitleInputChange = (value: string) => {
    setTitleInput(value)
    // 点击清除时立即取消名称筛选
    if (value === '' && title !== '') {
      handleTitleSearch('')
    }
  }

  const clearFilters = () => {
    setTitleInput('')
    resetQuery(() => {
      setSubject(undefined)
      setTitle('')
      setPageNum(1)
    })
  }

  const reload = () => {
    setLoading(true)
    setSelectedKeys([])
    setReloadKey((key) => key + 1)
  }

  // 删除后刷新：当前页删空且不在第一页时自动回退一页
  const refreshAfterDelete = (deletedCount: number) => {
    setLoading(true)
    setSelectedKeys([])
    if (papers.length <= deletedCount && pageNum > 1) {
      setPageNum((prev) => Math.max(1, prev - 1))
    } else {
      setReloadKey((key) => key + 1)
    }
  }

  const handleDelete = async (record: PaperListItem) => {
    try {
      await deletePaper(record.paperId)
      message.success('试卷已删除')
      refreshAfterDelete(1)
    } catch (error) {
      message.error((error as Error).message)
    }
  }

  // 导出试卷或答案 Word，浏览器直接下载
  const handleExport = async (record: PaperListItem, withAnswer: boolean) => {
    try {
      const blob = await downloadPaperDocx(record.paperId, withAnswer)
      const safeTitle = (record.title || '试卷').replace(/[\\/:*?"<>|]/g, '_')
      const suffix = withAnswer ? '答案与评分' : '试卷'
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${safeTitle}-${suffix}.docx`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      message.error((error as Error).message)
    }
  }

  const handleBatchDelete = async () => {
    if (selectedKeys.length === 0) {
      return
    }
    const ids = [...selectedKeys]
    try {
      await deletePapers(ids)
      message.success(`已删除 ${ids.length} 份试卷`)
      refreshAfterDelete(ids.length)
    } catch (error) {
      message.error((error as Error).message)
    }
  }

  const columns: TableColumnsType<PaperListItem> = [
    {
      title: '试卷',
      dataIndex: 'title',
      key: 'title',
      render: (_, record) => (
        <div className="paper-list__title">
          <span>{record.title}</span>
          {record.subject && <Tag color="blue">{record.subject}</Tag>}
        </div>
      ),
    },
    {
      title: '题数',
      dataIndex: 'questionCount',
      key: 'questionCount',
      width: 90,
      render: (count: number) => `${count} 题`,
    },
    {
      title: '总分',
      dataIndex: 'totalScore',
      key: 'totalScore',
      width: 90,
      render: (score: number) => `${score} 分`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: PaperUserStatus) => {
        const tag = STATUS_TAGS[status]
        return <Tag color={tag.color}>{tag.text}</Tag>
      },
    },
    {
      title: '得分',
      dataIndex: 'score',
      key: 'score',
      width: 110,
      render: (score: number | undefined, record) =>
        record.status === 'submitted' && score != null ? (
          <span className="paper-list__score">
            {score} / {record.totalScore}
          </span>
        ) : (
          '-'
        ),
    },
    {
      title: '最近更新',
      dataIndex: 'updateTime',
      key: 'updateTime',
      width: 180,
      render: (value: string | undefined) => value ?? '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 300,
      render: (_, record) => (
        <Space size={0}>
          {record.status === 'submitted' ? (
            <Button type="link" onClick={() => navigate(`/papers/${record.paperId}/result`)}>
              查看解析
            </Button>
          ) : (
            <Button type="link" onClick={() => navigate(`/papers/${record.paperId}`)}>
              {record.status === 'doing' ? '继续答题' : '开始答题'}
            </Button>
          )}
          <Button type="link" onClick={() => navigate(`/papers/${record.paperId}/exercise`)}>
            练习
          </Button>
          <Dropdown
            menu={{
              items: [
                { key: 'paper', label: '导出试卷' },
                { key: 'answer', label: '导出答案与评分' },
              ],
              onClick: ({ key }) => void handleExport(record, key === 'answer'),
            }}
          >
            <Button type="link">导出</Button>
          </Dropdown>
          <Popconfirm
            title="删除这份试卷？"
            description="试卷、答题记录及相关错题将一并删除，且不可恢复。"
            okText="删除"
            okButtonProps={{ danger: true }}
            cancelText="取消"
            onConfirm={() => void handleDelete(record)}
          >
            <Button type="link" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div className="paper-list-page">
      <div className="paper-list-page__inner">
        <div className="paper-list-page__header">
          <Space size={12}>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>
              返回
            </Button>
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                试卷管理
              </Typography.Title>
              <Typography.Text type="secondary">
                进行中的试卷可以继续作答，已完成的试卷可以查看解析
              </Typography.Text>
            </div>
          </Space>
          <Space size={8}>
            <Popconfirm
              title={`删除选中的 ${selectedKeys.length} 份试卷？`}
              description="试卷、答题记录及相关错题将一并删除，且不可恢复。"
              okText="删除"
              okButtonProps={{ danger: true }}
              cancelText="取消"
              onConfirm={() => void handleBatchDelete()}
            >
              <Button danger disabled={selectedKeys.length === 0}>
                批量删除{selectedKeys.length > 0 ? `（${selectedKeys.length}）` : ''}
              </Button>
            </Popconfirm>
            <Button icon={<ReloadOutlined />} onClick={reload} loading={loading}>
              刷新
            </Button>
          </Space>
        </div>

        <div className="paper-list-page__filters">
          <Space size={8} wrap>
            <Select
              allowClear
              placeholder="全部科目"
              style={{ width: 180 }}
              value={subject}
              options={subjects.map((item) => ({ value: item, label: item }))}
              onChange={handleSubjectChange}
            />
            <Input.Search
              allowClear
              enterButton
              placeholder="搜索试卷名称"
              style={{ width: 280 }}
              value={titleInput}
              onChange={(event) => handleTitleInputChange(event.target.value)}
              onSearch={handleTitleSearch}
            />
            {hasFilter && (
              <Button type="link" onClick={clearFilters}>
                清除筛选
              </Button>
            )}
          </Space>
          <Typography.Text type="secondary">共 {total} 份试卷</Typography.Text>
        </div>

        <Card variant="borderless" className="paper-list-page__card">
          <Table<PaperListItem>
            rowKey="paperId"
            columns={columns}
            dataSource={papers}
            loading={loading}
            rowSelection={{
              selectedRowKeys: selectedKeys,
              onChange: (keys) => setSelectedKeys(keys.map(Number)),
            }}
            pagination={false}
            locale={{ emptyText: '暂无试卷，先去生成任务导入一份吧' }}
          />
        </Card>

        <div className="paper-list-page__pagination">
          <Pagination
            current={pageNum}
            pageSize={pageSize}
            total={total}
            showSizeChanger
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            showTotal={(count) => `共 ${count} 份试卷`}
            onChange={(page, size) => {
              setLoading(true)
              setSelectedKeys([])
              if (size !== pageSize) {
                setPageSize(size)
                setPageNum(1)
              } else {
                setPageNum(page)
              }
            }}
          />
        </div>
      </div>
    </div>
  )
}
