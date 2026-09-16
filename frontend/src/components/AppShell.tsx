import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Settings, LogOut, Search, User } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { BusinessSwitcher } from './BusinessSwitcher'
import { useAuth } from '@/features/auth/AuthContext'
import { cn } from '@/lib/utils'

interface Props {
  children: React.ReactNode
  onSearchChange?: (q: string) => void
  searchPlaceholder?: string
}

export function AppShell({ children, onSearchChange, searchPlaceholder = 'Search products…' }: Props) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [search, setSearch] = useState('')

  async function handleSignOut() {
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch {
      toast.error('Failed to sign out')
    }
  }

  function handleSearch(q: string) {
    setSearch(q)
    onSearchChange?.(q)
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Top Nav ──────────────────────────────────────────── */}
      <header className="h-14 border-b border-border bg-background/95 backdrop-blur-sm sticky top-0 z-50 flex items-center px-4 gap-3">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 mr-2 flex-shrink-0">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground text-xs font-bold">M</span>
          </div>
          <span className="text-sm font-semibold text-foreground tracking-tight">Meeqo</span>
        </Link>

        {/* Business switcher */}
        <BusinessSwitcher />

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-1.5 ml-2">
          <Link
            to="/"
            className={cn(
              'px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200',
              location.pathname === '/'
                ? 'bg-primary/10 text-primary shadow-sm shadow-primary/5'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
            )}
          >
            Inventory
          </Link>
          <Link
            to="/returns"
            className={cn(
              'px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200',
              location.pathname.startsWith('/returns')
                ? 'bg-primary/10 text-primary shadow-sm shadow-primary/5'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
            )}
          >
            Returns
          </Link>
          <Link
            to="/gst-calculator"
            className={cn(
              'px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200',
              location.pathname.startsWith('/gst-calculator')
                ? 'bg-primary/10 text-primary shadow-sm shadow-primary/5'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
            )}
          >
            GST & Margins
          </Link>
          <Link
            to="/settings"
            className={cn(
              'px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200',
              location.pathname.startsWith('/settings')
                ? 'bg-primary/10 text-primary shadow-sm shadow-primary/5'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
            )}
          >
            Settings
          </Link>
        </nav>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Search */}
        <div className="relative hidden sm:block w-56">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-8 h-8 text-sm bg-muted/40 border-border/60"
          />
        </div>

        {/* Settings icon link */}
        <Button variant="ghost" size="icon" asChild className="h-8 w-8">
          <Link to="/settings">
            <Settings className="h-4 w-4 text-muted-foreground" />
          </Link>
        </Button>

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
              <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center">
                <User className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="font-normal">
              <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/settings" className="gap-2 cursor-pointer">
                <Settings className="h-3.5 w-3.5" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleSignOut}
              className="gap-2 text-destructive focus:text-destructive cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* ── Main content ─────────────────────────────────────── */}
      <main className="flex-1 flex flex-col min-h-0">
        {children}
      </main>
    </div>
  )
}
