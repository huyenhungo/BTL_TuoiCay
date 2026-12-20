import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { wrapClient } from '../server/db.js'

const flaky = (failures, message = 'Connection terminated unexpectedly') => {
  let calls = 0
  return {
    get calls() { return calls },
    async query() {
      calls += 1
      if (calls <= failures) throw new Error(message)
      return { rows: [{ ok: 1 }], rowCount: 1 }
    },
  }
}

describe('tự thử lại khi kết nối database bị ngắt', () => {
  it('lỗi mạng tạm thời được thử lại và thành công', async () => {
    const client = flaky(2)
    const db = wrapClient(client, { retries: 2 })
    assert.deepEqual((await db.query('select 1')).rows, [{ ok: 1 }])
    assert.equal(client.calls, 3)
  })
  it('quá số lần thử thì báo lỗi', async () => {
    const client = flaky(5)
    await assert.rejects(() => wrapClient(client, { retries: 2 }).query('select 1'), /Connection terminated/)
    assert.equal(client.calls, 3)
  })
  it('lỗi SQL thật (không phải mạng) không bị thử lại', async () => {
    const client = flaky(5, 'relation "x" does not exist')
    await assert.rejects(() => wrapClient(client, { retries: 2 }).query('select 1'), /does not exist/)
    assert.equal(client.calls, 1)
  })
})
