const GUEST_ID_KEY = 'papergen_guest_id'

/** 非安全上下文（http）下 crypto.randomUUID 不可用时的降级实现 */
function fallbackUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0
    const value = char === 'x' ? random : (random & 0x3) | 0x8
    return value.toString(16)
  })
}

/**
 * 匿名访客标识：每个浏览器生成并保存一个 UUID。
 * 未登录时随请求头 X-Guest-Id 发送，后端据此创建独立访客账号，实现数据隔离。
 */
export function getGuestId(): string {
  let id = localStorage.getItem(GUEST_ID_KEY)
  if (!id) {
    id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : fallbackUuid()
    localStorage.setItem(GUEST_ID_KEY, id)
  }
  return id
}
