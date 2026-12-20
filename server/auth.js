import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const SCRYPT = { N: 16384, r: 8, p: 1 }
const KEY_LENGTH = 64
export const SESSION_HOURS = 12

const derive = (password, salt) => new Promise((resolve, reject) => {
  scrypt(password, salt, KEY_LENGTH, SCRYPT, (error, key) => (error ? reject(error) : resolve(key)))
})

// Mật khẩu chỉ được lưu dưới dạng băm một chiều có muối: scrypt$N$muối$băm
export async function hashPassword(password) {
  const salt = randomBytes(16)
  const key = await derive(password, salt)
  return `scrypt$${SCRYPT.N}$${salt.toString('base64')}$${key.toString('base64')}`
}

const DUMMY_HASH = await hashPassword('khong-co-nguoi-dung-nay')

export async function verifyPassword(password, stored) {
  const [scheme, n, salt, hash] = String(stored).split('$')
  if (scheme !== 'scrypt' || Number(n) !== SCRYPT.N || !salt || !hash) return false
  const expected = Buffer.from(hash, 'base64')
  const actual = await derive(password, Buffer.from(salt, 'base64'))
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

// Người dùng không tồn tại vẫn tốn thời gian tính băm như bình thường, tránh lộ tên tài khoản.
export async function checkLogin(repo, username, password) {
  const row = await repo.findUserForLogin(username)
  const ok = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH)
  if (!row || !ok || !row.active) return null
  return { id: row.id, username: row.username, role: row.role, active: row.active }
}

export const USERNAME_PATTERN = /^[a-z0-9_.-]{3,32}$/
export const validPassword = password => typeof password === 'string' && password.length >= 8 && password.length <= 100

export const sessionHash = id => createHash('sha256').update(id).digest('hex')
export const newSessionId = () => randomBytes(32).toString('hex')

export function parseCookies(header = '') {
  const cookies = {}
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index > 0) cookies[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim())
  }
  return cookies
}

export function sessionCookie(id, { secure, maxAgeSeconds }) {
  return `sid=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}${secure ? '; Secure' : ''}`
}

// Giới hạn đăng nhập sai: 5 lần trong 5 phút cho mỗi địa chỉ.
export class LoginLimiter {
  constructor(now = Date.now) {
    this.now = now
    this.attempts = new Map()
  }

  blocked(key) {
    const entry = this.attempts.get(key)
    if (!entry) return false
    if (this.now() > entry.resetAt) {
      this.attempts.delete(key)
      return false
    }
    return entry.count >= 5
  }

  fail(key) {
    const entry = this.attempts.get(key)
    if (!entry || this.now() > entry.resetAt) this.attempts.set(key, { count: 1, resetAt: this.now() + 5 * 60 * 1000 })
    else entry.count += 1
  }

  clear(key) {
    this.attempts.delete(key)
  }
}
