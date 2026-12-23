import { createContext, useContext, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../hooks/useApi.js'
import { settingsApi } from '../services/api/resources.js'

const SiteSettingsContext = createContext(null)

export function SiteSettingsProvider({ children }) {
  const query = useQuery({
    queryKey: queryKeys.siteSettings,
    queryFn: settingsApi.getPublic,
    staleTime: 60_000,
  })

  const settings = query.data || {}

  useEffect(() => {
    if (settings.siteTitle) {
      document.title = settings.siteTitle
    }
    if (settings.siteDescription) {
      let meta = document.querySelector('meta[name="description"]')
      if (!meta) {
        meta = document.createElement('meta')
        meta.setAttribute('name', 'description')
        document.head.appendChild(meta)
      }
      meta.setAttribute('content', settings.siteDescription)
    }
    if (settings.logoType === 'image' && settings.logoUrl) {
      let icon = document.querySelector('link[rel="icon"]')
      if (!icon) {
        icon = document.createElement('link')
        icon.setAttribute('rel', 'icon')
        document.head.appendChild(icon)
      }
      icon.setAttribute('href', settings.logoUrl)
    }
  }, [settings.siteTitle, settings.siteDescription, settings.logoType, settings.logoUrl])

  return (
    <SiteSettingsContext.Provider value={{ settings, isLoading: query.isLoading, refetch: query.refetch }}>
      {children}
    </SiteSettingsContext.Provider>
  )
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext)
  if (!context) {
    return { settings: {}, isLoading: false, refetch: () => {} }
  }
  return context
}
