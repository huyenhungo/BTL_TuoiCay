// Xoá một tài khoản web. Chạy: npm run delete-user
import { createInterface } from 'node:readline'
import { loadConfig } from './config.js'
import { createPgDb, createRepo, migrate } from './db.js'

const config = loadConfig(process.env)
if (!config.databaseUrl) {
  console.error('Thiếu DATABASE_URL trong file .env.')
  process.exit(1)
}

const db = createPgDb(config.databaseUrl, { ssl: config.databaseSsl })
await migrate(db)
const repo = createRepo(db)
const users = await repo.listUsers()

console.log('Các tài khoản hiện có:')
for (const user of users) console.log(`  - ${user.username} (${user.role}${user.active ? '' : ', đã khoá'})`)

const rl = createInterface({ input: process.stdin, output: process.stdout })
const ask = question => new Promise(resolve => rl.question(question, resolve))
const username = (await ask('\nNhập tên tài khoản cần xoá: ')).trim().toLowerCase()
const target = users.find(user => user.username === username)

async function main() {
  if (!target) return console.error('Không có tài khoản này.')
  if (target.role === 'admin' && target.active && (await repo.countActiveAdmins()) <= 1) {
    return console.error('Đây là quản trị viên cuối cùng. Hãy tạo quản trị viên khác (npm run create-admin) trước khi xoá.')
  }
  const sure = (await ask(`Xoá "${target.username}"? Không hoàn tác được. Gõ "xoa" để xác nhận: `)).trim().toLowerCase()
  if (sure !== 'xoa') return console.log('Đã huỷ, không xoá gì.')
  await repo.deleteUser(target.id)
  console.log(`Đã xoá tài khoản "${target.username}".`)
}
await main()
rl.close()
await db.end()
