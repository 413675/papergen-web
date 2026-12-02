import { useEffect, useState } from 'react'
import { App as AntdApp, Button, Layout, Space } from 'antd'
import { LoginOutlined, LogoutOutlined, RightOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { fetchCurrentUser, logout } from '@/api/auth'
import type { UserInfo } from '@/types/auth'
import { tokenStorage } from '@/utils/token'
import './index.scss'

interface ModuleItem {
  title: string
  desc: string
  note: string
  path?: string
}

const MODULES: ModuleItem[] = [
  { title: 'AI 导卷', desc: '上传任意文件，AI 生成可答题试卷', note: '支持 PDF / Word / 图片', path: '/ai' },
  { title: '生成任务', desc: '导入 JSON，自动生成试卷', note: '批量导入', path: '/generation/tasks' },
  { title: '试卷管理', desc: '继续答题、查看解析与错题', note: '全部试卷', path: '/papers' },
  { title: '错题本', desc: '按学科回顾做错的题目', note: '自动归档', path: '/wrong-questions' },
  { title: '收藏夹', desc: '按收藏夹回顾收藏的题目', note: '按夹归类', path: '/favorites' },
]

const ROLE_LABELS: Record<string, string> = {
  user: '普通用户',
  teacher: '教师',
  admin: '管理员',
}

export default function HomePage() {
  const { message } = AntdApp.useApp()
  const navigate = useNavigate()
  const [user, setUser] = useState<UserInfo | null>(null)

  useEffect(() => {
    fetchCurrentUser()
      .then(setUser)
      .catch(() => {
        // 401 已由请求拦截器处理跳转
      })
  }, [])

  const handleLogout = async () => {
    try {
      await logout()
    } catch {
      // 退出失败也清理本地令牌
    } finally {
      tokenStorage.remove()
      message.success('已退出登录')
      navigate('/login', { replace: true })
    }
  }

  const displayName = user?.displayName || user?.username || ''
  // 未登录或匿名访客账号（登录名 guest_ 开头）都按体验身份展示
  const isGuest = !user || user.sysUserId === 0 || user.username.startsWith('guest_')

  return (
    <Layout className="home-layout">
      <Layout.Header className="home-header">
        <div className="home-brand">
          <img className="home-brand__logo" src="/paper-logo.svg" alt="" />
          <span className="home-brand__name">试卷助手</span>
          <span className="home-brand__divider" />
          <span className="home-brand__sub">PaperGen</span>
        </div>

        <Space size={16}>
          <span className="home-user">
            {displayName || '加载中'}
            {user && !isGuest && <em className="home-user__role">{ROLE_LABELS[user.role] ?? user.role}</em>}
          </span>
          {isGuest ? (
            <Button
              type="text"
              size="small"
              icon={<LoginOutlined />}
              onClick={() => navigate('/login')}
            >
              登录
            </Button>
          ) : (
            <Button type="text" size="small" icon={<LogoutOutlined />} onClick={handleLogout}>
              退出
            </Button>
          )}
        </Space>
      </Layout.Header>

      <Layout.Content className="home-content">
        <div className="home-intro">
          <p className="home-intro__eyebrow">工作台</p>
          <h1 className="home-intro__title">
            {isGuest ? '欢迎体验试卷助手' : `欢迎回来，${displayName || '同学'}`}
          </h1>
          <p className="home-intro__desc">
            从导入一份资料开始，剩下的交给它：生成试卷、在线作答、判分与错题归档。
          </p>
        </div>

        <ol className="home-modules">
          {MODULES.map((module, index) => (
            <li key={module.title}>
              <button
                type="button"
                className="home-module"
                disabled={!module.path}
                onClick={() => module.path && navigate(module.path)}
              >
                <span className="home-module__index">{String(index + 1).padStart(2, '0')}</span>
                <span className="home-module__title">{module.title}</span>
                <span className="home-module__desc">{module.desc}</span>
                <span className="home-module__note">{module.note}</span>
                <RightOutlined className="home-module__arrow" />
              </button>
            </li>
          ))}
        </ol>

        <p className="home-foot">
          {isGuest
            ? '当前为公共体验账号，数据由所有游客共用；登录后数据归属个人账号。'
            : '试卷、答题记录与错题均保存在你的账号下，换设备登录可继续。'}
        </p>
      </Layout.Content>
    </Layout>
  )
}
