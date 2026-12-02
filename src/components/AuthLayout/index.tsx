import type { ReactNode } from 'react'
import './index.scss'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

const HIGHLIGHTS = [
  '导入 PDF、Word、图片，自动抽取成题',
  '在线作答，交卷即出分与逐题解析',
  '错题自动归档，按学科重组成复习卷',
]

/**
 * 登录/注册页共用布局：左侧产品说明，右侧表单。
 * 窄屏下隐藏左侧，只留表单。
 */
export default function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <div className="auth-aside__brand">
          <span className="auth-aside__mark" aria-hidden="true" />
          <span>试卷助手</span>
        </div>

        <div className="auth-aside__body">
          <p className="auth-aside__eyebrow">PaperGen</p>
          <h1 className="auth-aside__title">
            把一份资料
            <br />
            变成一份能作答的试卷
          </h1>
          <ul className="auth-aside__list">
            {HIGHLIGHTS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <p className="auth-aside__foot">智能组卷 · 在线作答 · 错题复盘</p>
      </aside>

      <main className="auth-main">
        <div className="auth-form">
          <div className="auth-form__head">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
          {children}
          {footer && <div className="auth-footer">{footer}</div>}
        </div>
      </main>
    </div>
  )
}
