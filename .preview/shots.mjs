// 校验答题卡跳转高亮：点击目录格子后立刻截图
import { chromium } from 'playwright-core'

const ROOT = 'D:/study/Java/内项目/全栈/试卷助手/frontend/papergen-web'
const BASE = 'http://127.0.0.1:5174'

const browser = await chromium.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true,
})

const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
})

await context.addCookies([
  { name: 'papergen_token', value: 'preview-token', domain: '127.0.0.1', path: '/' },
])

const page = await context.newPage()
await page.goto(`${BASE}/papers/1`, { waitUntil: 'networkidle' })
await page.waitForTimeout(800)

// 点第 7 格（简答题），页面需要滚动，能看清落点
const cell = page.locator('.paper-detail-page__toc-cell').nth(6)
await cell.click()
await page.waitForTimeout(420)
await page.screenshot({ path: `${ROOT}/.shots/flash-1.png` })

await page.waitForTimeout(1600)
await page.screenshot({ path: `${ROOT}/.shots/flash-2-after.png` })
console.log('done')

await browser.close()
