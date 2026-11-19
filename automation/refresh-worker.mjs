export default {
  async scheduled(_event, env) {
    const response = await fetch(env.DEPLOY_HOOK_URL, { method: 'POST' })
    if (!response.ok) throw new Error(`Cloudflare build hook failed: ${response.status}`)
    const { success, result } = await response.json()
    if (!success || !result?.build_uuid) throw new Error('Cloudflare did not queue a build')
    console.log('Queued data refresh build:', result.build_uuid)
  },
}
