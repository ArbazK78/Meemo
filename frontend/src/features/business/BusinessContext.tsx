import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { Business } from '@/types/business.types'

interface BusinessContextValue {
  activeBusiness: Business | null
  setActiveBusiness: (business: Business | null) => void
  activeBusinessId: string | null
}

const BusinessContext = createContext<BusinessContextValue | null>(null)

const STORAGE_KEY = 'meeqo_active_business_id'

export function BusinessProvider({ children }: { children: React.ReactNode }) {
  const [activeBusiness, setActiveBusinessState] = useState<Business | null>(null)

  // Restore from localStorage on mount
  const storedId = localStorage.getItem(STORAGE_KEY)

  const setActiveBusiness = useCallback((business: Business | null) => {
    setActiveBusinessState(business)
    if (business) {
      localStorage.setItem(STORAGE_KEY, business.id)
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }, [])

  return (
    <BusinessContext.Provider
      value={{
        activeBusiness,
        setActiveBusiness,
        activeBusinessId: activeBusiness?.id ?? storedId ?? null,
      }}
    >
      {children}
    </BusinessContext.Provider>
  )
}

export function useBusiness() {
  const ctx = useContext(BusinessContext)
  if (!ctx) throw new Error('useBusiness must be used within BusinessProvider')
  return ctx
}

export { STORAGE_KEY as BUSINESS_STORAGE_KEY }
