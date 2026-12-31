import { json } from './supabase.js'

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const phonePattern = /^[+\d][\d\s()-]{6,}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const squareIdPattern = /^[A-Za-z0-9_-]{1,64}$/
const datePattern = /^\d{4}-\d{2}-\d{2}$/
const timeZone = 'America/New_York'
const paymentPolicyVersion = '2026-08-28'
const paymentPolicyConsent =
  'I authorize ORA to securely store this payment method with Square and charge 15% of the booked service price for cancellations or changes within 24 hours, or 50% for a no-show.'
const providerColors = [
  '#8c6a3f',
  '#6f7d5a',
  '#9a6b5b',
  '#5f7486',
  '#8a6f8f',
  '#a07a45',
]

let statusCache = { key: '', expires: 0, value: null }
let catalogCache = { key: '', expires: 0, value: null }

export function squareAppointmentsSettings() {
  const environment =
    process.env.SQUARE_ENVIRONMENT === 'production' ? 'production' : 'sandbox'

  return {
    accessToken: process.env.SQUARE_ACCESS_TOKEN ?? '',
    applicationId: process.env.VITE_SQUARE_APPLICATION_ID ?? '',
    locationId:
      process.env.SQUARE_LOCATION_ID ??
      process.env.VITE_SQUARE_LOCATION_ID ??
      '',
    environment,
    baseUrl:
      environment === 'production'
        ? 'https://connect.squareup.com'
        : 'https://connect.squareupsandbox.com',
    apiVersion: process.env.SQUARE_API_VERSION ?? '2026-07-15',
    enabledFlag: (process.env.SQUARE_APPOINTMENTS_ENABLED ?? '').toLowerCase(),
  }
}

function cacheKey(settings) {
  return [
    settings.baseUrl,
    settings.locationId,
    settings.accessToken.slice(-8),
    settings.apiVersion,
  ].join('|')
}

async function squareRequest(settings, path, { method = 'GET', body } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)

  try {
    const response = await fetch(`${settings.baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${settings.accessToken}`,
        'Content-Type': 'application/json',
        'Square-Version': settings.apiVersion,
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
    let data = {}
    try {
      data = await response.json()
    } catch {
      data = {}
    }
    return { ok: response.ok, status: response.status, data }
  } catch (error) {
    return {
      ok: false,
      status: 0,
      data: {
        errors: [{ code: 'NETWORK_ERROR', detail: error?.message ?? 'network' }],
      },
    }
  } finally {
    clearTimeout(timer)
  }
}

function firstErrorCode(result) {
  return result?.data?.errors?.[0]?.code ?? null
}

function timeZoneOffsetMs(timestamp, zone) {
  const date = new Date(timestamp)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const get = (type) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0)
  const representedAsUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  )
  return representedAsUtc - Math.floor(date.getTime() / 1000) * 1000
}

function zonedMidnightUtc(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const target = Date.UTC(year, month - 1, day)
  let timestamp = target - timeZoneOffsetMs(target, timeZone)
  timestamp = target - timeZoneOffsetMs(timestamp, timeZone)
  return new Date(timestamp)
}

function nextDateKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + 1))
    .toISOString()
    .slice(0, 10)
}

export function easternDateKey(value) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value))
  const get = (type) =>
    parts.find((part) => part.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

/**
 * Square 要求 availability 查询窗口至少 24 小时；
 * 这里取美东当天 0 点到次日 0 点，并至少延长到 25 小时，按返回结果再过滤当天。
 */
export function easternDayRange(dateKey) {
  const start = zonedMidnightUtc(dateKey)
  const nextMidnight = zonedMidnightUtc(nextDateKey(dateKey))
  const minEnd = start.getTime() + 24 * 60 * 60 * 1000
  const endMs =
    Math.max(nextMidnight.getTime(), minEnd) + 60 * 60 * 1000
  return {
    start_at: start.toISOString(),
    end_at: new Date(endMs).toISOString(),
  }
}

export function mapSquareServices(objects) {
  const services = []
  for (const object of objects ?? []) {
    if (object?.type !== 'ITEM' || object.is_deleted) continue
    const itemData = object.item_data ?? {}
    if (itemData.product_type !== 'APPOINTMENTS_SERVICE') continue
    const baseName = String(itemData.name ?? '').trim() || 'Service'
    const description = String(
      itemData.description ?? itemData.description_plaintext ?? '',
    ).trim()

    for (const variation of itemData.variations ?? []) {
      if (variation?.is_deleted || variation.type !== 'ITEM_VARIATION') continue
      const variationData = variation.item_variation_data ?? {}
      if (variationData.available_for_booking === false) continue

      const variationName = String(variationData.name ?? '').trim()
      const name =
        variationName &&
        variationName.toLowerCase() !== 'regular' &&
        variationName.toLowerCase() !== baseName.toLowerCase()
          ? `${baseName} — ${variationName}`
          : baseName
      const durationMs = Number(variationData.service_duration ?? 0)

      services.push({
        id: variation.id,
        code: variation.id,
        name,
        name_zh: null,
        description,
        description_zh: null,
        what_to_expect: [],
        duration_minutes:
          Number.isFinite(durationMs) && durationMs > 0
            ? Math.max(5, Math.round(durationMs / 60000))
            : 60,
        price_cents: Number(variationData.price_money?.amount ?? 0),
        display_order: services.length,
        square_variation_version: variation.version ?? null,
        _team_member_ids: Array.isArray(variationData.team_member_ids)
          ? variationData.team_member_ids.filter(Boolean)
          : [],
      })
    }
  }

  return services
    .sort((a, b) => a.display_order - b.display_order)
    .map((service, index) => ({ ...service, display_order: index }))
}

export function mapSquareProviders(profiles, services) {
  const providers = []
  const seen = new Set()

  for (const profile of profiles ?? []) {
    const id = String(profile?.team_member_id ?? '').trim()
    if (!id || seen.has(id)) continue
    if (profile.is_bookable === false) continue
    seen.add(id)
    providers.push({
      id,
      display_name:
        String(profile.display_name ?? '').trim() || 'ORA Specialist',
      bio: String(profile.description ?? '').trim() || null,
      profile_headline: null,
      profile_headline_zh: null,
      photo_url: profile.profile_image_url || null,
      specialties: [],
      specialties_zh: [],
      languages: [],
      experience_years: null,
      bio_zh: null,
      localizations: {},
      color: providerColors[providers.length % providerColors.length],
      service_ids: [],
    })
  }

  for (const provider of providers) {
    provider.service_ids = services
      .filter(
        (service) =>
          service._team_member_ids.length === 0 ||
          service._team_member_ids.includes(provider.id),
      )
      .map((service) => service.id)
  }

  return providers
}

async function fetchCatalogItems(settings) {
  const objects = []
  let cursor = ''

  for (let page = 0; page < 10; page += 1) {
    const query = new URLSearchParams({ types: 'ITEM' })
    if (cursor) query.set('cursor', cursor)
    const result = await squareRequest(
      settings,
      `/v2/catalog/list?${query.toString()}`,
    )
    if (!result.ok) return { error: result }
    objects.push(...(result.data.objects ?? []))
    cursor = result.data.cursor ?? ''
    if (!cursor) break
  }

  return { objects }
}

async function fetchTeamBookingProfiles(settings) {
  const profiles = []
  let cursor = ''

  for (let page = 0; page < 10; page += 1) {
    const query = new URLSearchParams({
      bookable_only: 'true',
      location_id: settings.locationId,
    })
    if (cursor) query.set('cursor', cursor)
    const result = await squareRequest(
      settings,
      `/v2/bookings/team-member-booking-profiles?${query.toString()}`,
    )
    if (!result.ok) return { error: result }
    profiles.push(...(result.data.team_member_booking_profiles ?? []))
    cursor = result.data.cursor ?? ''
    if (!cursor) break
  }

  return { profiles }
}

export async function loadSquareCatalog(settings, force = false) {
  const key = cacheKey(settings)
  if (
    !force &&
    catalogCache.key === key &&
    catalogCache.expires > Date.now()
  ) {
    return catalogCache.value
  }

  const [catalogResult, profilesResult] = await Promise.all([
    fetchCatalogItems(settings),
    fetchTeamBookingProfiles(settings),
  ])
  if (catalogResult.error || profilesResult.error) {
    const value = { error: true }
    catalogCache = { key, expires: Date.now() + 10000, value }
    return value
  }

  const internalServices = mapSquareServices(catalogResult.objects)
  const providers = mapSquareProviders(profilesResult.profiles, internalServices)
  const services = internalServices.map((service) => {
    const { _team_member_ids, ...publicService } = service
    void _team_member_ids
    return publicService
  })

  const value = {
    error: false,
    catalog: {
      settings: {
        business_name: 'ORA Head Spa',
        timezone: timeZone,
        location: 'ORA Head Spa',
        booking_window_days: 30,
        cancellation_policy: null,
      },
      services,
      providers,
    },
  }
  catalogCache = { key, expires: Date.now() + 30000, value }
  return value
}

export async function getSquareAppointmentsStatus() {
  const settings = squareAppointmentsSettings()

  if (settings.enabledFlag !== 'true') {
    return {
      ready: false,
      reason:
        settings.enabledFlag === 'false'
          ? 'disabled'
          : 'square_appointments_not_enabled',
    }
  }
  if (
    !settings.accessToken ||
    !settings.locationId ||
    !settings.applicationId
  ) {
    return { ready: false, reason: 'square_not_configured' }
  }

  const key = cacheKey(settings)
  if (statusCache.key === key && statusCache.expires > Date.now()) {
    return statusCache.value
  }

  let value
  const query = new URLSearchParams({
    bookable_only: 'true',
    limit: '1',
    location_id: settings.locationId,
  })
  const probe = await squareRequest(
    settings,
    `/v2/bookings/team-member-booking-profiles?${query.toString()}`,
  )

  if (!probe.ok) {
    const reason =
      probe.status === 401 || probe.status === 403
        ? 'square_appointments_not_authorized'
        : probe.status === 404
          ? 'square_appointments_unavailable'
          : 'square_appointments_unreachable'
    value = { ready: false, reason, errorCode: firstErrorCode(probe) }
  } else {
    const loaded = await loadSquareCatalog(settings)
    if (loaded.error) {
      value = { ready: false, reason: 'square_catalog_unavailable' }
    } else if (loaded.catalog.services.length === 0) {
      value = { ready: false, reason: 'square_appointments_no_services' }
    } else {
      value = { ready: true, reason: null }
    }
  }

  statusCache = { key, expires: Date.now() + 60000, value }
  return value
}

export async function handleSquareCatalog(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return json(response, 405, { error: 'method_not_allowed' })
  }

  const status = await getSquareAppointmentsStatus()
  if (!status.ready) {
    return json(response, 503, {
      error: 'square_appointments_unavailable',
      reason: status.reason,
    })
  }

  const settings = squareAppointmentsSettings()
  const loaded = await loadSquareCatalog(settings)
  if (loaded.error) {
    return json(response, 502, { error: 'square_catalog_unavailable' })
  }

  response.setHeader('Cache-Control', 'private, no-store, max-age=0')
  return json(response, 200, loaded.catalog)
}

export async function findSquareAvailability({
  settings,
  serviceVariationId,
  teamMemberId,
  date,
  catalog = null,
}) {
  const range = easternDayRange(date)
  const segmentFilter = { service_variation_id: serviceVariationId }
  if (teamMemberId) {
    segmentFilter.team_member_id_filter = { any: [teamMemberId] }
  }

  const result = await squareRequest(
    settings,
    '/v2/bookings/availability/search',
    {
      method: 'POST',
      body: {
        query: {
          filter: {
            start_at_range: range,
            location_id: settings.locationId,
            segment_filters: [segmentFilter],
          },
        },
      },
    },
  )
  if (!result.ok) return { error: result }

  const teamNames = new Map()
  const durations = new Map()
  for (const provider of catalog?.providers ?? []) {
    teamNames.set(provider.id, provider.display_name)
  }
  for (const service of catalog?.services ?? []) {
    durations.set(service.id, service.duration_minutes)
  }

  const slotsByStart = new Map()
  const availabilities = []

  for (const availability of result.data.availabilities ?? []) {
    const startAt = availability?.start_at
    if (!startAt) continue
    const startDate = new Date(startAt)
    if (Number.isNaN(startDate.getTime())) continue
    if (easternDateKey(startDate) !== date) continue

    const segment = availability.appointment_segments?.[0] ?? {}
    const resolvedTeam =
      String(segment.team_member_id ?? '').trim() || teamMemberId || ''
    if (teamMemberId && resolvedTeam && resolvedTeam !== teamMemberId) continue

    const duration =
      Number(segment.duration_minutes) ||
      durations.get(serviceVariationId) ||
      60
    const isoStart = startDate.toISOString()
    const endsAt = new Date(
      startDate.getTime() + duration * 60000,
    ).toISOString()
    const provider = resolvedTeam
      ? {
          id: resolvedTeam,
          name: teamNames.get(resolvedTeam) || 'ORA Specialist',
        }
      : null

    availabilities.push({
      starts_at: isoStart,
      ends_at: endsAt,
      team_member_id: resolvedTeam,
      team_member_name: provider?.name || 'ORA Specialist',
      duration_minutes: duration,
      service_variation_id:
        segment.service_variation_id || serviceVariationId,
      service_variation_version: segment.service_variation_version ?? null,
    })

    const existing = slotsByStart.get(isoStart)
    if (existing) {
      if (
        provider &&
        !existing.providers.some((item) => item.id === provider.id)
      ) {
        existing.providers.push(provider)
      }
    } else {
      slotsByStart.set(isoStart, {
        starts_at: isoStart,
        ends_at: endsAt,
        providers: provider ? [provider] : [],
      })
    }
  }

  return {
    slots: [...slotsByStart.values()].sort((a, b) =>
      a.starts_at.localeCompare(b.starts_at),
    ),
    availabilities,
  }
}

export async function handleSquareAvailability(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return json(response, 405, { error: 'method_not_allowed' })
  }

  const serviceId = String(request.query?.serviceId ?? '')
  const providerId = String(request.query?.providerId ?? '')
  const date = String(request.query?.date ?? '')

  if (
    !squareIdPattern.test(serviceId) ||
    (providerId && !squareIdPattern.test(providerId)) ||
    !datePattern.test(date)
  ) {
    return json(response, 400, { error: 'invalid_input' })
  }

  const status = await getSquareAppointmentsStatus()
  if (!status.ready) {
    return json(response, 503, {
      error: 'square_appointments_unavailable',
      reason: status.reason,
    })
  }

  const settings = squareAppointmentsSettings()
  const loaded = await loadSquareCatalog(settings)
  if (loaded.error) {
    return json(response, 502, { error: 'square_catalog_unavailable' })
  }

  const availability = await findSquareAvailability({
    settings,
    serviceVariationId: serviceId,
    teamMemberId: providerId,
    date,
    catalog: loaded.catalog,
  })
  if (availability.error) {
    return json(response, 502, { error: 'availability_unavailable' })
  }

  response.setHeader('Cache-Control', 'private, no-store, max-age=0')
  return json(response, 200, { slots: availability.slots })
}

function requestIp(request) {
  const forwarded = request.headers?.['x-forwarded-for']
  return typeof forwarded === 'string'
    ? forwarded.split(',')[0].trim().slice(0, 100)
    : null
}

async function createSquareCustomer(settings, { customerId, name, email }) {
  const result = await squareRequest(settings, '/v2/customers', {
    method: 'POST',
    body: {
      idempotency_key: `cust-${customerId}`,
      given_name: name,
      email_address: email,
      reference_id: customerId,
    },
  })
  if (!result.ok || !result.data?.customer?.id) {
    return { error: true }
  }
  return { customerId: result.data.customer.id }
}

async function saveSquareCard(
  settings,
  { sourceId, idempotencyKey, squareCustomerId, customerId, name },
) {
  const result = await squareRequest(settings, '/v2/cards', {
    method: 'POST',
    body: {
      idempotency_key: idempotencyKey,
      source_id: sourceId,
      card: {
        cardholder_name: name,
        customer_id: squareCustomerId,
        reference_id: customerId,
      },
    },
  })
  if (!result.ok || !result.data?.card?.id) {
    return { error: true }
  }
  return { card: result.data.card }
}

async function disableSquareCard(settings, cardId) {
  if (!cardId) return
  try {
    await squareRequest(
      settings,
      `/v2/cards/${encodeURIComponent(cardId)}/disable`,
      { method: 'POST', body: {} },
    )
  } catch {
    // Best-effort cleanup; the local payment method still gets disabled.
  }
}

async function cleanupCard(adminClient, settings, cardId, paymentMethodId) {
  await Promise.allSettled([
    disableSquareCard(settings, cardId),
    adminClient
      .from('customer_payment_methods')
      .update({ status: 'disabled', updated_at: new Date().toISOString() })
      .eq('id', paymentMethodId),
  ])
}

function isUnavailableBookingError(result) {
  if (result?.status === 409) return true
  const errors = result?.data?.errors ?? []
  return errors.some((error) =>
    /UNAVAILABLE|NOT_AVAILABLE|CONFLICT|SLOT|OVERLAP|TAKEN|CAPACITY/i.test(
      `${error?.code ?? ''} ${error?.detail ?? ''}`,
    ),
  )
}

export async function handleSquareBooking(request, response, authenticated) {
  const { adminClient, user, email: accountEmail } = authenticated
  const body = request.body ?? {}

  const name = String(
    body.name ?? user.user_metadata?.full_name ?? '',
  ).trim()
  const phone = String(
    body.phone ?? user.user_metadata?.phone ?? '',
  ).trim()
  const email = String(
    body.email ?? user.user_metadata?.contact_email ?? accountEmail ?? '',
  )
    .trim()
    .toLowerCase()
  const serviceId = String(body.serviceId ?? '').trim()
  const providerId = String(body.providerId ?? '').trim()
  const notes = String(body.notes ?? '').trim().slice(0, 1000)
  const startsAt = String(body.startsAt ?? '').trim()
  const sourceId = String(body.sourceId ?? '').trim()
  const idempotencyKey = String(body.idempotencyKey ?? '').trim()
  const requestedStart = new Date(startsAt)

  if (
    name.length < 1 ||
    name.length > 100 ||
    !phonePattern.test(phone) ||
    !emailPattern.test(email) ||
    !squareIdPattern.test(serviceId) ||
    (providerId && !squareIdPattern.test(providerId)) ||
    !sourceId ||
    sourceId.length > 2048 ||
    body.paymentPolicyAccepted !== true ||
    !uuidPattern.test(idempotencyKey) ||
    Number.isNaN(requestedStart.getTime()) ||
    requestedStart.getTime() < Date.now() - 60000
  ) {
    return json(response, 400, { error: 'invalid_input' })
  }

  const status = await getSquareAppointmentsStatus()
  if (!status.ready) {
    return json(response, 503, {
      error: 'square_appointments_unavailable',
      reason: status.reason,
    })
  }

  const settings = squareAppointmentsSettings()
  const loaded = await loadSquareCatalog(settings)
  if (loaded.error) {
    return json(response, 503, { error: 'square_appointments_unavailable' })
  }
  const catalog = loaded.catalog
  const service = catalog.services.find((item) => item.id === serviceId)
  if (!service) {
    return json(response, 400, { error: 'service_unavailable' })
  }

  const { error: profileUpdateError } =
    await adminClient.auth.admin.updateUserById(user.id, {
      user_metadata: {
        ...user.user_metadata,
        full_name: name,
        phone,
        contact_email: email || accountEmail,
      },
    })
  if (profileUpdateError) {
    return json(response, 500, { error: 'customer_profile_update_failed' })
  }

  let { data: customer } = await adminClient
    .from('customers')
    .select('id, square_customer_id')
    .eq('auth_user_id', user.id)
    .maybeSingle()

  if (!customer) {
    const byEmail = await adminClient
      .from('customers')
      .select('id, square_customer_id')
      .eq('email', email)
      .order('created_at')
      .limit(1)
      .maybeSingle()
    customer = byEmail.data ?? null
  }

  if (customer) {
    const updated = await adminClient
      .from('customers')
      .update({
        auth_user_id: user.id,
        name,
        phone,
        email,
        updated_at: new Date().toISOString(),
      })
      .eq('id', customer.id)
      .select('id, square_customer_id')
      .single()
    if (updated.error || !updated.data) {
      return json(response, 500, { error: 'customer_save_failed' })
    }
    customer = updated.data
  } else {
    const created = await adminClient
      .from('customers')
      .insert({ auth_user_id: user.id, name, phone, email })
      .select('id, square_customer_id')
      .single()
    if (created.error || !created.data) {
      return json(response, 500, { error: 'customer_save_failed' })
    }
    customer = created.data
  }

  let squareCustomerId = customer.square_customer_id
  if (!squareCustomerId) {
    const created = await createSquareCustomer(settings, {
      customerId: customer.id,
      name,
      email,
    })
    if (created.error) {
      return json(response, 502, { error: 'square_customer_create_failed' })
    }
    squareCustomerId = created.customerId
    const { error: linkError } = await adminClient
      .from('customers')
      .update({
        square_customer_id: squareCustomerId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', customer.id)
    if (linkError) {
      return json(response, 500, { error: 'square_customer_link_failed' })
    }
  }

  const cardResult = await saveSquareCard(settings, {
    sourceId,
    idempotencyKey: `card-${idempotencyKey}`,
    squareCustomerId,
    customerId: customer.id,
    name,
  })
  if (cardResult.error) {
    return json(response, 402, { error: 'payment_failed' })
  }
  const card = cardResult.card

  const methodValues = {
    customer_id: customer.id,
    square_customer_id: squareCustomerId,
    square_card_id: card.id,
    card_brand: card.card_brand ?? null,
    card_last_four: card.last_4 ?? null,
    exp_month: card.exp_month ?? null,
    exp_year: card.exp_year ?? null,
    status: card.enabled === false ? 'disabled' : 'active',
    environment: settings.environment,
    consent_version: paymentPolicyVersion,
    consent_text: paymentPolicyConsent,
    consent_at: new Date().toISOString(),
    consent_ip: requestIp(request),
    consent_user_agent:
      typeof request.headers?.['user-agent'] === 'string'
        ? request.headers['user-agent'].slice(0, 500)
        : null,
  }

  let { data: paymentMethod, error: methodError } = await adminClient
    .from('customer_payment_methods')
    .insert(methodValues)
    .select('*')
    .single()

  if (methodError?.code === '23505') {
    const existing = await adminClient
      .from('customer_payment_methods')
      .select('*')
      .eq('square_card_id', card.id)
      .single()
    paymentMethod = existing.data
    methodError = existing.error
  }

  if (methodError || !paymentMethod) {
    await disableSquareCard(settings, card.id)
    return json(response, 500, { error: 'payment_method_save_failed' })
  }

  const dateKey = easternDateKey(requestedStart)
  const availability = await findSquareAvailability({
    settings,
    serviceVariationId: serviceId,
    teamMemberId: providerId,
    date: dateKey,
    catalog,
  })
  if (availability.error) {
    await cleanupCard(adminClient, settings, card.id, paymentMethod.id)
    return json(response, 502, { error: 'availability_unavailable' })
  }

  const requestedMs = requestedStart.getTime()
  const match = availability.availabilities.find(
    (item) =>
      new Date(item.starts_at).getTime() === requestedMs &&
      (!providerId || item.team_member_id === providerId),
  )
  const teamMemberId = match?.team_member_id || providerId
  if (!match || !teamMemberId) {
    await cleanupCard(adminClient, settings, card.id, paymentMethod.id)
    return json(response, 409, { error: 'slot_unavailable' })
  }

  const serviceVersion =
    match.service_variation_version ?? service.square_variation_version
  const bookingResult = await squareRequest(settings, '/v2/bookings', {
    method: 'POST',
    body: {
      idempotency_key: `bk-${idempotencyKey}`,
      booking: {
        location_id: settings.locationId,
        start_at: match.starts_at,
        customer_id: squareCustomerId,
        ...(notes ? { customer_note: notes } : {}),
        appointment_segments: [
          {
            duration_minutes: match.duration_minutes,
            service_variation_id: serviceId,
            ...(serviceVersion
              ? { service_variation_version: serviceVersion }
              : {}),
            team_member_id: teamMemberId,
          },
        ],
      },
    },
  })

  if (!bookingResult.ok || !bookingResult.data?.booking?.id) {
    await cleanupCard(adminClient, settings, card.id, paymentMethod.id)
    const unavailable = isUnavailableBookingError(bookingResult)
    return json(response, unavailable ? 409 : 502, {
      error: unavailable ? 'slot_unavailable' : 'booking_failed',
    })
  }

  const booking = bookingResult.data.booking
  const providerName =
    match.team_member_name ||
    catalog.providers.find((item) => item.id === teamMemberId)
      ?.display_name ||
    'ORA Specialist'

  return json(response, 201, {
    appointment: {
      id: booking.id,
      customer_name: name,
      service: service.name,
      provider_name: providerName,
      starts_at: booking.start_at ?? match.starts_at,
      ends_at: match.ends_at,
      price_cents: service.price_cents,
      location: 'ORA Head Spa',
      card_on_file: {
        card_brand: card.card_brand ?? null,
        card_last_four: card.last_4 ?? null,
      },
    },
    notifications_queued: true,
  })
}
