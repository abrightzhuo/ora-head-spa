import { getAuthenticatedUser, json } from './_lib/supabase.js'

const supportedLocales = new Set([
  'en',
  'zh',
  'zh-TW',
  'es',
  'fr',
  'ja',
  'ko',
  'de',
  'ru',
])

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return json(response, 405, { error: 'method_not_allowed' })
  }

  const auth = await getAuthenticatedUser(request)
  if (auth.error) {
    return json(response, auth.status, { error: auth.error })
  }

  const requestedLocale = String(request.body?.locale ?? 'en')
  const locale = supportedLocales.has(requestedLocale) ? requestedLocale : 'en'

  const { data, error } = await auth.adminClient
    .from('waitlist_entries')
    .upsert(
      {
        email: auth.email,
        user_id: auth.user.id,
        locale,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'email' },
    )
    .select('email, created_at')
    .single()

  if (error || !data) {
    return json(response, 500, { error: 'waitlist_join_failed' })
  }

  return json(response, 200, {
    waitlist: {
      email: data.email,
      createdAt: data.created_at,
    },
  })
}
