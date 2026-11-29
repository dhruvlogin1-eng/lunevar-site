import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_FLAVOUR, FLAVOURS, isFlavourKey, type Flavour, type FlavourKey } from './flavours'

interface FlavourContextValue {
  activeFlavour: FlavourKey
  flavour: Flavour
  setActiveFlavour: (key: FlavourKey) => void
}

const FlavourContext = createContext<FlavourContextValue | null>(null)

/** Initial flavour: ?flavour=<key> (handy for QA screenshots), else default. */
function initialFlavour(): FlavourKey {
  if (typeof window === 'undefined') return DEFAULT_FLAVOUR
  const param = new URLSearchParams(window.location.search).get('flavour')
  return isFlavourKey(param) ? param : DEFAULT_FLAVOUR
}

/**
 * The single source of truth for which colour world is active.
 * It writes html[data-flavour]; tokens.css maps that to CSS variables
 * that every section reads, and @property makes the change a wash.
 */
export function FlavourProvider({ children }: { children: ReactNode }) {
  const [activeFlavour, setActiveFlavour] = useState<FlavourKey>(initialFlavour)

  useEffect(() => {
    document.documentElement.dataset.flavour = activeFlavour
  }, [activeFlavour])

  const value = useMemo(
    () => ({ activeFlavour, flavour: FLAVOURS[activeFlavour], setActiveFlavour }),
    [activeFlavour],
  )

  return <FlavourContext.Provider value={value}>{children}</FlavourContext.Provider>
}

export function useFlavour(): FlavourContextValue {
  const ctx = useContext(FlavourContext)
  if (!ctx) throw new Error('useFlavour must be used inside <FlavourProvider>')
  return ctx
}
