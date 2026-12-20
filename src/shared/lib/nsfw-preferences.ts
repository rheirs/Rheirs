/**
 * NSFW Preferences Management
 *
 * Handles persistent site-wide NSFW content preferences with age verification.
 * Uses localStorage for persistence and provides React hooks for easy integration.
 */

import { useEffect, useState } from 'react'

const NSFW_PREF_KEY = 'rheirs_nsfw_enabled'
const AGE_VERIFIED_KEY = 'rheirs_age_verified'

// Names used before the rename. Existing visitors keep their saved choices: a value found
// under an old name is copied to the new name once, then the old one is removed.
const LEGACY_NSFW_PREF_KEY = 'roomlet_nsfw_enabled'
const LEGACY_AGE_VERIFIED_KEY = 'roomlet_age_verified'

function readPref(key: string, legacyKey: string): string | null {
  const value = localStorage.getItem(key)
  if (value !== null) return value
  const legacy = localStorage.getItem(legacyKey)
  if (legacy !== null) {
    localStorage.setItem(key, legacy)
    localStorage.removeItem(legacyKey)
  }
  return legacy
}

export interface NSFWPreferences {
  enabled: boolean
  ageVerified: boolean
}

export function getNSFWPreferences(): NSFWPreferences {
  if (typeof window === 'undefined') {
    return { enabled: false, ageVerified: false }
  }

  try {
    const enabled = readPref(NSFW_PREF_KEY, LEGACY_NSFW_PREF_KEY) === 'true'
    const ageVerified = readPref(AGE_VERIFIED_KEY, LEGACY_AGE_VERIFIED_KEY) === 'true'
    
    return { enabled, ageVerified }
  } catch {
    return { enabled: false, ageVerified: false }
  }
}

export function isNSFWEnabled(): boolean {
  const prefs = getNSFWPreferences()
  return prefs.enabled && prefs.ageVerified
}

export function enableNSFW(): void {
  if (typeof window === 'undefined') return

  try {
    localStorage.setItem(NSFW_PREF_KEY, 'true')
    window.dispatchEvent(new Event('nsfw-preference-changed'))
  } catch (err) {
    console.error('Failed to enable NSFW:', err)
  }
}

export function disableNSFW(): void {
  if (typeof window === 'undefined') return

  try {
    localStorage.setItem(NSFW_PREF_KEY, 'false')
    window.dispatchEvent(new Event('nsfw-preference-changed'))
  } catch (err) {
    console.error('Failed to disable NSFW:', err)
  }
}

export function setAgeVerified(): void {
  if (typeof window === 'undefined') return

  try {
    localStorage.setItem(AGE_VERIFIED_KEY, 'true')
  } catch (err) {
    console.error('Failed to set age verified:', err)
  }
}

export function clearNSFWPreferences(): void {
  if (typeof window === 'undefined') return

  try {
    localStorage.removeItem(NSFW_PREF_KEY)
    localStorage.removeItem(AGE_VERIFIED_KEY)
    localStorage.removeItem(LEGACY_NSFW_PREF_KEY)
    localStorage.removeItem(LEGACY_AGE_VERIFIED_KEY)
    window.dispatchEvent(new Event('nsfw-preference-changed'))
  } catch (err) {
    console.error('Failed to clear NSFW preferences:', err)
  }
}

/**
 * React hook for NSFW preferences with live updates.
 * Starts from the safe default and reads localStorage after mount, so server
 * and first client render match.
 */
export function useNSFWPreferences() {
  const [prefs, setPrefs] = useState<NSFWPreferences>({ enabled: false, ageVerified: false })

  useEffect(() => {
    const sync = () => setPrefs(getNSFWPreferences())

    sync()
    window.addEventListener('nsfw-preference-changed', sync)
    return () => window.removeEventListener('nsfw-preference-changed', sync)
  }, [])

  return {
    enabled: prefs.enabled,
    ageVerified: prefs.ageVerified,
    isEnabled: prefs.enabled && prefs.ageVerified,
    enable: enableNSFW,
    disable: disableNSFW,
    verifyAge: setAgeVerified,
  }
}
