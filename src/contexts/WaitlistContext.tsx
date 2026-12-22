import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'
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

  const submitWaitlist = useCallback(
    async (currentSession: Session) => {
      if (submittingRef.current) return
      submittingRef.current = true
      setJoining(true)
      try {
        const response = await fetch('/api/waitlist', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${currentSession.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ locale }),
        })
        const result = (await response.json().catch(() => null)) as {
          waitlist?: { email?: string }
        } | null
        if (!response.ok || !result?.waitlist?.email) {
          throw new Error('waitlist_failed')
        }
        clearWaitlistQuery()
        setNotice({ kind: 'success', email: result.waitlist.email })
      } catch {
        setNotice({ kind: 'error' })
      } finally {
        submittingRef.current = false
        setJoining(false)
      }
    },
    [locale],
  )

  useEffect(() => {
    if (loading) return
    if (!hasWaitlistQuery()) {
      intentSubmittedRef.current = false
      intentAuthOpenedRef.current = false
      return
    }
    if (session && user) {
      if (intentSubmittedRef.current) return
      intentSubmittedRef.current = true
      void submitWaitlist(session)
      return
    }
    if (intentAuthOpenedRef.current) return
    intentAuthOpenedRef.current = true
    openAuth('sign-up')
  }, [loading, openAuth, session, submitWaitlist, user])

  const startWaitlist = useCallback(() => {
    if (loading) return
    if (session && user) {
      void submitWaitlist(session)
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
