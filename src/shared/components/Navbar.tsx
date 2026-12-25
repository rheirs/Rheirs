'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useState, useRef } from 'react'
import { getSupabaseBrowserClient } from '@/shared/lib/supabase-browser'
import { LogOut, Menu, X, User, Settings, FileText, ChevronDown, EyeOff, Heart } from 'lucide-react'
import MailLink from '@/features/mail/MailLink'
import { useRouter, usePathname } from 'next/navigation'
import { useToast } from './Toast'
import UpdatedBadge, { useUpdatedBookmarkCount } from '@/features/bookmarks/UpdatedBadge'

export default function Navbar() {
  const [user, setUser] = useState<any>(null)
  const [username, setUsername] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const pathname = usePathname()
  const { addToast } = useToast()
  const updatedCount = useUpdatedBookmarkCount(user?.id)

  useEffect(() => {
    const supabase = getSupabaseBrowserClient()
    
    checkUser(supabase)
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        // Deferred so no Supabase call runs while the auth callback holds the lock
        setTimeout(() => checkUser(supabase), 0)
      } else {
        setUser(null)
        setUsername(null)
        setIsAdmin(false)
        setIsLoading(false)
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDesktopMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const checkUser = async (supabase: ReturnType<typeof getSupabaseBrowserClient>) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const user = session?.user ?? null
      setUser(user)

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('is_admin, user_id, username')
          .eq('user_id', user.id)
          .single()

        // Only set admin to true if explicitly true, otherwise false
        setIsAdmin(profile?.is_admin === true)
        setUsername((profile?.username as string | undefined) ?? null)
      } else {
        setIsAdmin(false)
        setUsername(null)
      }
    } catch (err) {
      console.error('Failed to get user:', err)
      setIsAdmin(false)
      setUsername(null)
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      const supabase = getSupabaseBrowserClient()
      await supabase.auth.signOut()
      setUser(null)
      setUsername(null)
      setMobileMenuOpen(false)
      setDesktopMenuOpen(false)
      addToast('success', 'Logged out successfully', 2000)
      router.push('/')
    } catch {
      console.error('Failed to logout')
      addToast('error', 'Failed to log out')
    }
  }

  return (
    <>
    <nav className="bg-black border-b border-gray-800 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2 text-3xl font-handwriting text-white hover:text-gray-300 transition duration-200">
          <Image
            src="/logo.png"
            alt="Rheirs"
            width={24}
            height={24}
            className="w-6 h-6"
          />
          Rheirs
        </Link>

        <div className="hidden md:flex gap-4 items-center">
          <Link
            href="/creators"
            className="text-gray-300 hover:text-white font-medium transition text-sm duration-200"
          >
            Profiles
          </Link>
          {isLoading ? (
            <span aria-hidden="true" className="block h-9 w-32" />
          ) : user ? (
            <>
              <Link
                href="/dashboard"
                className="text-gray-300 hover:text-white font-medium transition text-sm duration-200"
              >
                Dashboard
              </Link>
              <MailLink className="text-gray-300 hover:text-white font-medium transition text-sm duration-200" />
              <Link
                href="/bookmarks"
                className="text-gray-300 hover:text-white font-medium transition text-sm duration-200"
              >
                Bookmarks
                <UpdatedBadge count={updatedCount} />
              </Link>
              {isAdmin && (
                <>
                  <Link
                    href="/admin/reports"
                    className="text-red-400 hover:text-red-300 font-medium transition text-sm duration-200 flex items-center gap-1"
                  >
                    <span className="text-xs bg-red-900 px-1.5 py-0.5 rounded">ADMIN</span>
                    Reports
                  </Link>
                </>
              )}
              
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setDesktopMenuOpen(!desktopMenuOpen)}
                  className="flex items-center gap-2 px-3 py-2 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white transition text-sm rounded-lg duration-200"
                >
                  <Menu size={16} />
                  <ChevronDown size={14} className={`transition-transform ${desktopMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                
                {desktopMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-gray-900 border border-gray-700 rounded-lg shadow-lg overflow-hidden z-50">
                    {username && (
                      <Link
                        href={`/${username}`}
                        className="flex items-center gap-2 px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white transition text-sm"
                        onClick={() => setDesktopMenuOpen(false)}
                      >
                        <User size={16} />
                        My Profile
                      </Link>
                    )}
                    <Link
                      href="/dashboard/settings"
                      className="flex items-center gap-2 px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white transition text-sm"
                      onClick={() => setDesktopMenuOpen(false)}
                    >
                      <Settings size={16} />
                      Account settings
                    </Link>
                    <Link
                      href="/terms"
                      className="flex items-center gap-2 px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white transition text-sm"
                      onClick={() => setDesktopMenuOpen(false)}
                    >
                      <FileText size={16} />
                      Terms of Service
                    </Link>
                    <div className="border-t border-gray-700"></div>
                    
                    <Link
                      href="/dashboard/settings#adult-content"
                      className="w-full flex items-center gap-2 px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white transition text-sm"
                      onClick={() => setDesktopMenuOpen(false)}
                    >
                      <EyeOff size={16} />
                      Adult content
                    </Link>
                    
                    <div className="border-t border-gray-700"></div>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-4 py-3 text-red-400 hover:bg-gray-800 hover:text-red-300 transition text-sm"
                    >
                      <LogOut size={16} />
                      Exit
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-gray-300 hover:text-white font-medium transition text-sm duration-200"
              >
                Enter
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 bg-white text-black hover:bg-gray-200 transition text-sm font-medium rounded-lg duration-200"
              >
                Begin
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden relative text-gray-300 hover:text-white transition"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          {!mobileMenuOpen && updatedCount > 0 && (
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-blue-600" />
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-800 bg-black">
          <div className="px-6 py-4 space-y-3">
            <Link
              href="/creators"
              className="block text-gray-300 hover:text-white font-medium transition text-sm duration-200 py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              Profiles
            </Link>
            {isLoading ? (
              <span aria-hidden="true" className="block h-9" />
            ) : user ? (
              <>
                <Link
                  href="/dashboard"
                  className="block text-gray-300 hover:text-white font-medium transition text-sm duration-200 py-2"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Dashboard
                </Link>
                <MailLink
                  className="block text-gray-300 hover:text-white font-medium transition text-sm duration-200 py-2"
                  onClick={() => setMobileMenuOpen(false)}
                />
                <Link
                  href="/bookmarks"
                  className="flex items-center gap-2 text-gray-300 hover:text-white font-medium transition text-sm duration-200 py-2"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Heart size={16} />
                  Bookmarks
                  <UpdatedBadge count={updatedCount} />
                </Link>
                {isAdmin && (
                  <>
                    <Link
                      href="/admin/reports"
                      className="block text-red-400 hover:text-red-300 font-medium transition text-sm duration-200 py-2"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <span className="text-xs bg-red-900 px-1.5 py-0.5 rounded mr-2">ADMIN</span>
                      Reports
                    </Link>
                  </>
                )}
                {username && (
                  <Link
                    href={`/${username}`}
                    className="flex items-center gap-2 text-gray-300 hover:text-white font-medium transition text-sm duration-200 py-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <User size={16} />
                    My Profile
                  </Link>
                )}
                <Link
                  href="/dashboard/settings"
                  className="flex items-center gap-2 text-gray-300 hover:text-white font-medium transition text-sm duration-200 py-2"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Settings size={16} />
                  Account settings
                </Link>
                <Link
                  href="/terms"
                  className="flex items-center gap-2 text-gray-300 hover:text-white font-medium transition text-sm duration-200 py-2"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <FileText size={16} />
                  Terms of Service
                </Link>
                <div className="border-t border-gray-700 my-2"></div>
                
                <Link
                      href="/dashboard/settings#adult-content"
                      className="w-full flex items-center gap-2 px-4 py-3 text-gray-300 hover:bg-gray-800 hover:text-white transition text-sm"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <EyeOff size={16} />
                      Adult content
                    </Link>
                
                <div className="border-t border-gray-700"></div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-2 border border-gray-700 text-red-400 hover:border-red-700 hover:text-red-300 transition text-sm rounded-lg duration-200"
                >
                  <LogOut size={16} />
                  Exit
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="block text-gray-300 hover:text-white font-medium transition text-sm duration-200 py-2"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Enter
                </Link>
                <Link
                  href="/signup"
                  className="block w-full text-center px-4 py-2 bg-white text-black hover:bg-gray-200 transition text-sm font-medium rounded-lg duration-200"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Begin
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
    </>
  )
}