/** @jest-environment node */
import { NextRequest } from 'next/server'
import { GET, POST } from '../app/api/cron/pricing-signals/route'
import { createAdminClient } from '@/lib/supabase/admin-server'

jest.mock('@/lib/supabase/admin-server', () => ({ createAdminClient: jest.fn() }))

const URL = 'http://localhost/api/cron/pricing-signals'
const call = (method: 'GET' | 'POST', headers: Record<string, string>) =>
  (method === 'GET' ? GET : POST)(new NextRequest(URL, { method, headers }))

describe('pricing-signals cron auth', () => {
  beforeEach(() => {
    process.env.CRON_SECRET = 'test-secret'
    // Fails right after the auth check, so a 500 means the caller was let in
    jest.mocked(createAdminClient).mockReturnValue({
      from: () => ({ select: async () => ({ data: null, error: new Error('stub') }) }),
    } as never)
  })

  it('accepts the Vercel Cron GET request', async () => {
    expect((await call('GET', { authorization: 'Bearer test-secret' })).status).toBe(500)
  })

  it('accepts a manual POST with x-cron-secret', async () => {
    expect((await call('POST', { 'x-cron-secret': 'test-secret' })).status).toBe(500)
  })

  it.each([{}, { authorization: 'Bearer wrong' }, { authorization: 'test-secret' }])(
    'rejects GET with %j',
    async (headers) => {
      expect((await call('GET', headers as Record<string, string>)).status).toBe(401)
    },
  )

  it('rejects everything when no secret is configured', async () => {
    delete process.env.CRON_SECRET
    expect((await call('GET', { authorization: 'Bearer ' })).status).toBe(401)
  })
})
