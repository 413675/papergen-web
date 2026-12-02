import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App as AntdApp, ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import App from './App.tsx'
import './index.scss'

const FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif"

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          // 墨色骨架 + 朱砂链接，避免默认的靛蓝主色
          colorPrimary: '#2f2d2a',
          colorInfo: '#2f2d2a',
          colorLink: '#a8422f',
          colorLinkHover: '#8e3626',
          colorLinkActive: '#8e3626',
          colorSuccess: '#2f6b46',
          colorWarning: '#96661a',
          colorError: '#b23a2c',

          // 语义底色：主色改深墨后必须显式给，否则 Alert 会派生出一片深灰
          colorSuccessBg: '#e9f1ea',
          colorSuccessBorder: '#a9c8b5',
          colorWarningBg: '#f8f0dd',
          colorWarningBorder: '#e0cba0',
          colorErrorBg: '#f8eae6',
          colorErrorBorder: '#dba99f',
          colorInfoBg: '#faf9f6',
          colorInfoBorder: '#e5e0d6',

          colorTextBase: '#1f1d1a',
          colorText: '#1f1d1a',
          colorTextSecondary: '#6b665d',
          colorTextTertiary: '#948d81',
          colorTextQuaternary: '#b3aca0',

          colorBgBase: '#ffffff',
          colorBgLayout: '#f2f0eb',
          colorBgContainer: '#ffffff',
          colorBgElevated: '#ffffff',
          colorFillQuaternary: '#faf9f6',
          colorFillTertiary: '#f2f0eb',

          colorBorder: '#d5cec1',
          colorBorderSecondary: '#e5e0d6',

          borderRadius: 4,
          borderRadiusLG: 6,
          borderRadiusSM: 3,

          controlHeight: 34,
          controlHeightLG: 40,
          controlHeightSM: 26,

          fontSize: 14,
          fontFamily: FONT_FAMILY,

          boxShadow: '0 1px 3px rgb(31 29 26 / 5%), 0 8px 20px -16px rgb(31 29 26 / 22%)',
          boxShadowSecondary: '0 4px 16px -8px rgb(31 29 26 / 18%)',
          boxShadowTertiary: '0 1px 2px rgb(31 29 26 / 4%)',
        },
        components: {
          Layout: {
            headerBg: '#ffffff',
            bodyBg: '#f2f0eb',
            headerHeight: 56,
            headerPadding: '0 24px',
          },
          Button: {
            fontWeight: 500,
            primaryShadow: 'none',
            defaultShadow: 'none',
            dangerShadow: 'none',
          },
          Card: {
            paddingLG: 20,
            headerHeight: 48,
            headerFontSize: 14,
          },
          Table: {
            headerBg: '#faf9f6',
            headerColor: '#6b665d',
            headerSplitColor: '#e5e0d6',
            borderColor: '#e5e0d6',
            rowHoverBg: '#faf9f6',
            cellPaddingBlock: 12,
            headerBorderRadius: 0,
          },
          Tag: {
            defaultBg: '#f2f0eb',
            defaultColor: '#6b665d',
            borderRadiusSM: 3,
          },
          Modal: {
            borderRadiusLG: 6,
          },
          Input: {
            activeShadow: '0 0 0 2px rgb(47 45 42 / 8%)',
          },
          Select: {
            optionSelectedBg: '#f2f0eb',
          },
          Pagination: {
            itemActiveBg: '#2f2d2a',
          },
        },
      }}
    >
      <AntdApp>
        <App />
      </AntdApp>
    </ConfigProvider>
  </StrictMode>,
)
