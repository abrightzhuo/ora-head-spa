import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import {
  clearWaitlistQuery,
  hasWaitlistQuery,
  waitlistAuthPath,
} from '../lib/waitlist'
import { useSiteStore } from '../store/useSiteStore'
import { waitlistCopy } from '../waitlistCopy'
import { useCustomerAuth } from './customerAuth'
import { WaitlistContext } from './waitlist'

type WaitlistNotice =
  | { kind: 'success'; email: string }
  | { kind: 'error' }

export function WaitlistProvider({ children }: { children: ReactNode }) {
  const locale = useSiteStore((state) => state.locale)
  const { session, user, loading, openAuth } = useCustomerAuth()
  const copy = waitlistCopy[locale]
  const [joining, setJoining] = useState(false)
  const [notice, setNotice] = useState<WaitlistNotice | null>(null)
  const submittingRef = useRef(false)
  const intentSubmittedRef = useRef(false)
  const intentAuthOpenedRef = useRef(false)

  const clearPendingFlag = user?.user_metadata?.waitlist_pending === true

  const submitWaitlist = useCallback(async () => {
    if (submittingRef.current) return
    submittingRef.current = true
    setJoining(true)
    try {
      if (!supabase) throw new Error('waitlist_unavailable')
      const { data, error } = await supabase.rpc('join_waitlist', {
        p_locale: locale,
      })
      const joined = (Array.isArray(data) ? data[0] : data) as {
        joined_email?: string
      } | null
      if (error || !joined?.joined_email) {
        throw new Error('waitlist_failed')
      }
      clearWaitlistQuery()
      if (clearPendingFlag) {
        await supabase.auth.updateUser({
          data: { waitlist_pending: false },
        })
      }
      setNotice({ kind: 'success', email: joined.joined_email })
    } catch {
      setNotice({ kind: 'error' })
    } finally {
      submittingRef.current = false
      setJoining(false)
    }
  }, [clearPendingFlag, locale])

  useEffect(() => {
    if (loading) return
    const queryIntent = hasWaitlistQuery()
    if (!session || !user) {
      intentSubmittedRef.current = false
      if (!queryIntent) {
        intentAuthOpenedRef.current = false
        return
      }
      if (intentAuthOpenedRef.current) return
      intentAuthOpenedRef.current = true
      openAuth('sign-up')
      return
    }
    intentAuthOpenedRef.current = false
    const pendingIntent =
      queryIntent || user.user_metadata?.waitlist_pending === true
    if (!pendingIntent) {
      intentSubmittedRef.current = false
      return
    }
    if (intentSubmittedRef.current) return
    intentSubmittedRef.current = true
    void submitWaitlist()
  }, [loading, openAuth, session, submitWaitlist, user])

  const startWaitlist = useCallback(() => {
    if (loading) return
    if (session && user) {
      void submitWaitlist()
      return
    }
    window.location.assign(waitlistAuthPath(locale))
  }, [loading, locale, session, submitWaitlist, user])

  const value = useMemo(
    () => ({ busy: loading || joining, startWaitlist }),
    [joining, loading, startWaitlist],
  )

  useEffect(() => {
    if (!notice) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotice(null)
    }
    document.body.classList.add('waitlist-modal-open')
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.classList.remove('waitlist-modal-open')
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [notice])

  return (
    <WaitlistContext.Provider value={value}>
      {children}
      {notice && (
        <div
          className="waitlist-dialog-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setNotice(null)
          }}
        >
          <section
            className="waitlist-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="waitlist-dialog-title"
          >
            <button
              className="waitlist-dialog__close"
              type="button"
              onClick={() => setNotice(null)}
              aria-label={copy.close}
              title={copy.close}
            >
              <X size={19} />
            </button>
            <span
              className={`waitlist-dialog__icon is-${notice.kind}`}
              aria-hidden="true"
            >
              {notice.kind === 'success' ? (
                <CheckCircle2 size={28} />
              ) : (
                <AlertCircle size={28} />
              )}
            </span>
            <h2 id="waitlist-dialog-title">
              {notice.kind === 'success'
                ? copy.successTitle
                : copy.errorTitle}
            </h2>
            <p>
              {notice.kind === 'success'
                ? copy.successMessage.replace('{email}', notice.email)
                : copy.errorMessage}
            </p>
            <button
              className="waitlist-dialog__action"
              type="button"
              onClick={() => setNotice(null)}
            >
              {copy.confirm}
            </button>
          </section>
        </div>
      )}
    </WaitlistContext.Provider>
  )
}
