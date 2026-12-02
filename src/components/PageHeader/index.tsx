import type { ReactNode } from 'react'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import './index.scss'

interface PageHeaderProps {
  title: string
  desc?: string
  /** 右侧操作区 */
  extra?: ReactNode
  /** 返回目标，默认回工作台 */
  backTo?: string
}

/**
 * 内页统一的页眉：返回、标题、说明与操作区。
 * 顶部一条细线收口，代替到处堆叠的标题卡片。
 */
export default function PageHeader({ title, desc, extra, backTo = '/' }: PageHeaderProps) {
  const navigate = useNavigate()

  return (
    <header className="page-header">
      <div className="page-header__main">
        <button
          type="button"
          className="page-header__back"
          aria-label="返回"
          onClick={() => navigate(backTo)}
        >
          <ArrowLeftOutlined />
        </button>
        <div className="page-header__text">
          <h1>{title}</h1>
          {desc && <p>{desc}</p>}
        </div>
      </div>
      {extra && <div className="page-header__extra">{extra}</div>}
    </header>
  )
}
