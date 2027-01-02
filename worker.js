// The public dashboard changes independently of the versioned site package.
const source = 'https://raw.githubusercontent.com/panda-prime/panda/progress-data/progress.json'

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/progress')
      return env.ASSETS.fetch(request)
    if (!['GET', 'HEAD'].includes(request.method))
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })

    try {
      // Share a short cache window across readers, independent of URL parameters.
      const bucket = Math.floor(Date.now() / 60000)
      const response = await fetch(source + '?minute=' + bucket, {
        redirect: 'manual', signal: AbortSignal.timeout(10000),
        cf: { cacheEverything: true, cacheTtl: 60 },
      })
      if (!response.ok) throw Error('Dashboard unavailable')
      const data = await response.json()
      if (data.format !== 1 || !/^[0-9a-f]{40}$/.test(data.sha)) throw Error('Invalid dashboard')
      return new Response(request.method === 'GET' ? JSON.stringify(data) : null, {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=15',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    } catch (error) {
      console.error('Progress feed unavailable', error.message)
      return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } })
    }
  },
}
