import { startServer } from './app.js'
import { checkConfigOrExit, loadConfig } from './config.js'
import { createPgDb } from './db.js'
import { hashPassword, USERNAME_PATTERN, validPassword } from './auth.js'
import { createRepo } from './db.js'

const config = loadConfig(process.env)
checkConfigOrExit(config)

const db = createPgDb(config.databaseUrl, { ssl: config.databaseSsl })
const app = await startServer(config, { db })

// Dùng khi deploy lần đầu: tạo quản trị viên từ biến môi trường nếu chưa có ai.
const { ADMIN_USERNAME, ADMIN_PASSWORD } = process.env
if (ADMIN_USERNAME && ADMIN_PASSWORD && USERNAME_PATTERN.test(ADMIN_USERNAME) && validPassword(ADMIN_PASSWORD)) {
  const repo = createRepo(db)
  if ((await repo.countUsers()) === 0) {
    await repo.createUser(ADMIN_USERNAME, await hashPassword(ADMIN_PASSWORD), 'admin')
    console.log(`Đã tạo quản trị viên "${ADMIN_USERNAME}". Hãy xoá ADMIN_PASSWORD khỏi cấu hình.`)
  }
}

console.log(`Dashboard http://${config.host}:${app.port}`)
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await app.close()
    process.exit(0)
  })
}
