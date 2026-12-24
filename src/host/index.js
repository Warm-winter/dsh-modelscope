import { ModelScopeService } from './service.js'

export const inject = ['connection']

function failure(error) {
  return {
    ok: false,
    error: {
      code: error?.code || 'modelscope/internal',
      message: error?.message || String(error),
      details: error?.details && typeof error.details === 'object' ? error.details : {},
    },
  }
}

export function apply(ctx, config = {}) {
  const service = new ModelScopeService(ctx, config)
  const ready = service.init()
  ctx.effect(() => ctx.connection.fetch.register({
    path: '/api/modelscope',
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      try {
        await ready
        const body = await request.json()
        if (!body || typeof body !== 'object' || typeof body.method !== 'string') {
          return Response.json({ ok: false, error: { code: 'modelscope/bad-request', message: '请求格式无效。', details: {} } }, { status: 400 })
        }
        const value = await service.call(body.method, body.payload ?? {}, request.signal)
        return Response.json({ ok: true, value })
      } catch (error) {
        ctx.logger?.warn?.('dsh-modelscope request failed:', error?.message || error)
        return Response.json(failure(error), { status: 200 })
      }
    },
  }))
}
