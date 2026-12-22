import { createContext, useContext } from 'react'

export type WaitlistContextValue = {
  busy: boolean
  startWaitlist: () => void
}

export const WaitlistContext = createContext<WaitlistContextValue | null>(null)

export function useWaitlist() {
  const value = useContext(WaitlistContext)
  if (!value) {
    throw new Error('WaitlistProvider is required')
  }
  return value
}
