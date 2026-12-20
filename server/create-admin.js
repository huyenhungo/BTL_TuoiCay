// Tạo (hoặc đổi mật khẩu) tài khoản quản trị. Chạy: npm run create-admin
import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'
import { USERNAME_PATTERN, hashPassword, validPassword } from './auth.js'
import { checkConfigOrExit, loadConfig } from './config.js'
import { createPgDb, createRepo, migrate } from './db.js'

const config = loadConfig(process.env)
if (!config.databaseUrl) {
  console.error('Thiếu DATABASE_URL trong file .env.')
  process.exit(1)
}

let muted = false
const output = new Writable({
  write(chunk, encoding, callback) {
    if (!muted) process.stdout.write(chunk, encoding)
    callback()
  },
})
const rl = createInterface({ input: process.stdin, output, terminal: true })
const ask = (question, hidden = false) => new Promise(resolve => {
  process.stdout.write(question)
  muted = hidden
  rl.question('', answer => {
    muted = false
    if (hidden) process.stdout.write('\n')
    resolve(answer)
  })
})

const username = (await ask('Tên đăng nhập quản trị (chữ thường, số, . _ -): ')).trim().toLowerCase()
if (!USERNAME_PATTERN.test(username)) {
  console.error('Tên đăng nhập không hợp lệ.')
  process.exit(1)
}
const password = await ask('Mật khẩu (ít nhất 8 ký tự, không hiện khi gõ): ', true)
const again = await ask('Nhập lại mật khẩu: ', true)
rl.close()
if (password !== again || !validPassword(password)) {
  console.error('Mật khẩu không khớp hoặc dưới 8 ký tự.')
  process.exit(1)
}

const db = createPgDb(config.databaseUrl, { ssl: config.databaseSsl })
await migrate(db)
const repo = createRepo(db)
const hash = await hashPassword(password)
const created = await repo.createUser(username, hash, 'admin')
if (created) console.log(`Đã tạo quản trị viên "${username}".`)
else {
  const existing = (await repo.listUsers()).find(user => user.username === username)
  await repo.updateUser(existing.id, { role: 'admin', active: true, passwordHash: hash })
  console.log(`Tài khoản "${username}" đã có. Đã đặt lại mật khẩu và quyền quản trị.`)
}
await db.end()
