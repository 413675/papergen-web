import { useEffect, useState } from 'react'
import {
  App as AntdApp,
  Button,
  Card,
  Drawer,
  Empty,
  Input,
  Pagination,
  Popconfirm,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
} from 'antd'
import type { TableColumnsType } from 'antd'
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  FolderOutlined,
  ReloadOutlined,
  StarFilled,
  StarOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import {
  fetchFavoriteDetail,
  fetchFavoriteFolders,
  fetchFavoriteQuestions,
  removeFavoriteQuestion,
} from '@/api/favorite'
import QuestionRenderer from '@/components/Question'
import type { FavoriteFolder, FavoriteQuestionItem } from '@/types/favorite'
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

export default function FavoritesPage() {
  const navigate = useNavigate()
  const { message } = AntdApp.useApp()
  const [folders, setFolders] = useState<FavoriteFolder[]>([])
  const [foldersLoading, setFoldersLoading] = useState(true)
  // 收藏夹数量变化（取消收藏后）时递增，触发收藏夹重新拉取
  const [folderReloadKey, setFolderReloadKey] = useState(0)
  // 为空表示查看全部收藏
  const [activeFolderId, setActiveFolderId] = useState<number>()
  const [keyword, setKeyword] = useState('')
  const [searchText, setSearchText] = useState('')
  const [items, setItems] = useState<FavoriteQuestionItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [pageNum, setPageNum] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  // 用于删除后、点击刷新时在页码不变的情况下重新拉取列表
  const [reloadKey, setReloadKey] = useState(0)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detail, setDetail] = useState<FavoriteQuestionItem | null>(null)

  // 收藏夹列表，默认收藏夹由服务端保证存在
  useEffect(() => {
    let alive = true
    fetchFavoriteFolders()
      .then((data) => {
        if (alive) {
          setFolders(data)
        }
      })
      .catch((error: Error) => {
        if (alive) {
          message.error(error.message)
        }
      })
      .finally(() => {
        if (alive) {
          setFoldersLoading(false)
        }
      })
    return () => {
      alive = false
    }
  }, [folderReloadKey, message])

  // 服务端分页列表
  useEffect(() => {
    let alive = true
    fetchFavoriteQuestions({
      pageNum,
      pageSize,
      favoriteFolderId: activeFolderId,
      keyword: searchText || undefined,
    })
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
  }, [pageNum, pageSize, activeFolderId, searchText, reloadKey, message])

  const selectFolder = (folderId?: number) => {
    setLoading(true)
    setActiveFolderId(folderId)
    setPageNum(1)
  }

  const handleSearch = (value: string) => {
    setLoading(true)
    setSearchText(value.trim())
    setPageNum(1)
  }

  const openDetail = async (item: FavoriteQuestionItem) => {
    setDetail(item)
    setDetailOpen(true)
    setDetailLoading(true)
    try {
      setDetail(await fetchFavoriteDetail(item.favoriteQuestionId))
    } catch (error) {
      message.error((error as Error).message)
    } finally {
      setDetailLoading(false)
    }
  }

  const handleRemove = async (item: FavoriteQuestionItem) => {
    try {
      await removeFavoriteQuestion(item.favoriteQuestionId)
      message.success('已取消收藏')
      setDetailOpen(false)
      setFolderReloadKey((key) => key + 1)
      // 当前页删空且不在第一页时自动回退一页
      if (items.length <= 1 && pageNum > 1) {
        setPageNum((prev) => Math.max(1, prev - 1))
      } else {
        setLoading(true)
        setReloadKey((key) => key + 1)
      }
    } catch (error) {
      message.error((error as Error).message)
    }
  }

  const totalCount = folders.reduce((sum, folder) => sum + folder.questionCount, 0)
  const activeFolder = folders.find((folder) => folder.favoriteFolderId === activeFolderId)

  const columns: TableColumnsType<FavoriteQuestionItem> = [
    {
      title: '题目',
      dataIndex: 'stem',
      key: 'stem',
      ellipsis: true,
      render: (stem: string) => stem || '（无题干）',
    },
    {
      title: '题型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: string) => (
        <Tag color={TYPE_COLORS[type] ?? 'default'}>{TYPE_LABELS[type] ?? type}</Tag>
      ),
    },
    {
      title: '科目',
      dataIndex: 'subject',
      key: 'subject',
      width: 110,
      render: (subject?: string) => subject || '-',
    },
    {
      title: '收藏夹',
      dataIndex: 'folderName',
      key: 'folderName',
      width: 130,
      ellipsis: true,
      render: (folderName?: string) => folderName || '默认收藏夹',
    },
    {
      title: '来源试卷',
      dataIndex: 'paperTitle',
      key: 'paperTitle',
      width: 180,
      ellipsis: true,
      render: (paperTitle?: string) => paperTitle || '-',
    },
    {
      title: '收藏时间',
      dataIndex: 'favoriteTime',
      key: 'favoriteTime',
      width: 170,
      render: (favoriteTime?: string) => favoriteTime || '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 160,
      render: (_, item) => (
        <Space size={4}>
          <Button type="link" onClick={() => void openDetail(item)}>
            详细
          </Button>
          <Popconfirm
            title="取消收藏这道题？"
            description="取消后可重新收藏。"
            okText="取消收藏"
            okButtonProps={{ danger: true }}
            cancelText="再想想"
            onConfirm={() => void handleRemove(item)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              取消收藏
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div className="favorites-page">
      <div className="favorites-page__inner">
        <div className="favorites-page__header">
          <Space size={12}>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>
              返回
            </Button>
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                收藏夹
              </Typography.Title>
              <Typography.Text type="secondary">
                共 {totalCount} 道收藏{activeFolder ? `，当前：${activeFolder.name}` : ''}
              </Typography.Text>
            </div>
          </Space>
          <Button
            icon={<ReloadOutlined />}
            loading={loading || foldersLoading}
            onClick={() => {
              setLoading(true)
              setReloadKey((key) => key + 1)
              setFoldersLoading(true)
              setFolderReloadKey((key) => key + 1)
            }}
          >
            刷新
          </Button>
        </div>

        <div className="favorites-page__body">
          <Card variant="borderless" className="favorites-page__folders">
            <div className="favorites-page__folders-title">收藏夹</div>
            <button
              type="button"
              className={
                activeFolderId === undefined
                  ? 'favorites-page__folder-item favorites-page__folder-item--active'
                  : 'favorites-page__folder-item'
              }
              onClick={() => selectFolder(undefined)}
            >
              <StarOutlined />
              <span className="name">全部收藏</span>
              <span className="count">{totalCount}</span>
            </button>
            {folders.map((folder) => (
              <button
                key={folder.favoriteFolderId}
                type="button"
                className={
                  folder.favoriteFolderId === activeFolderId
                    ? 'favorites-page__folder-item favorites-page__folder-item--active'
                    : 'favorites-page__folder-item'
                }
                onClick={() => selectFolder(folder.favoriteFolderId)}
              >
                {folder.defaultFolder ? <StarFilled /> : <FolderOutlined />}
                <span className="name" title={folder.name}>
                  {folder.name}
                </span>
                <span className="count">{folder.questionCount}</span>
              </button>
            ))}
            {!foldersLoading && folders.length === 0 && (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无收藏夹" />
            )}
          </Card>

          <div className="favorites-page__main">
            <div className="favorites-page__toolbar">
              <Input.Search
                allowClear
                placeholder="搜索题干关键字"
                style={{ width: 320, maxWidth: '100%' }}
                value={keyword}
                onChange={(event) => {
                  const value = event.target.value
                  setKeyword(value)
                  // 清空关键字时恢复全部结果
                  if (!value) {
                    handleSearch('')
                  }
                }}
                onSearch={handleSearch}
              />
              <Typography.Text type="secondary">共 {total} 道</Typography.Text>
            </div>

            <Card variant="borderless" className="favorites-page__table">
              <Table<FavoriteQuestionItem>
                rowKey="favoriteQuestionId"
                columns={columns}
                dataSource={items}
                loading={loading}
                pagination={false}
                scroll={{ x: 1000 }}
                locale={{
                  emptyText: (
                    <Empty
                      description={
                        searchText ? '没有匹配的收藏题目' : '还没有收藏题目，可在题目处收藏'
                      }
                    />
                  ),
                }}
              />
            </Card>

            {total > 0 && (
              <div className="favorites-page__pagination">
                <Pagination
                  current={pageNum}
                  pageSize={pageSize}
                  total={total}
                  showSizeChanger
                  pageSizeOptions={PAGE_SIZE_OPTIONS}
                  showTotal={(count) => `共 ${count} 道收藏`}
                  onChange={(page, size) => {
                    setLoading(true)
                    if (size !== pageSize) {
                      setPageSize(size)
                      setPageNum(1)
                    } else {
                      setPageNum(page)
                    }
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <Drawer
        title="收藏详情"
        width={640}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
      >
        {detailLoading ? (
          <div className="favorites-page__detail-loading">
            <Spin tip="正在加载题目..." />
          </div>
        ) : detail ? (
          <>
            <div className="favorites-page__detail-meta">
              <Tag color={TYPE_COLORS[detail.type] ?? 'default'}>
                {TYPE_LABELS[detail.type] ?? detail.type}
              </Tag>
              {detail.subject && <Tag color="blue">{detail.subject}</Tag>}
              <Tag>{detail.folderName || '默认收藏夹'}</Tag>
              {detail.paperTitle && <Tag color="geekblue">来源：{detail.paperTitle}</Tag>}
              {detail.favoriteTime && (
                <span className="favorites-page__detail-time">收藏于 {detail.favoriteTime}</span>
              )}
            </div>
            {detail.note && (
              <Typography.Paragraph type="secondary">笔记：{detail.note}</Typography.Paragraph>
            )}
            <QuestionRenderer question={detail} showAnswer />
            <div className="favorites-page__detail-actions">
              <Popconfirm
                title="取消收藏这道题？"
                description="取消后可重新收藏。"
                okText="取消收藏"
                okButtonProps={{ danger: true }}
                cancelText="再想想"
                onConfirm={() => void handleRemove(detail)}
              >
                <Button danger icon={<DeleteOutlined />}>
                  取消收藏
                </Button>
              </Popconfirm>
            </div>
          </>
        ) : (
          <Empty description="未找到收藏题目" />
        )}
      </Drawer>
    </div>
  )
}
