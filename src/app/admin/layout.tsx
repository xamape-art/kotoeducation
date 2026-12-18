import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { isAdmin } from '@/lib/admin'
import AdminSidebar from '@/components/admin/AdminSidebar'
import HeaderUserMenu from '@/components/admin/HeaderUserMenu'
import MobileNav from '@/components/admin/MobileNav'
import AvisoVersion from '@/components/admin/AvisoVersion'
import Novedades from '@/components/admin/Novedades'
import Link from 'next/link'
import { BookOpen } from 'lucide-react'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user || !isAdmin(user)) {
    redirect('/login')
  }

  return (
    <div className="flex min-h-screen bg-muted/30 print:bg-white">
      <div className="contents print:hidden">
        <AdminSidebar />
      </div>
      <div className="flex-1 flex flex-col min-w-0 pb-16 md:pb-0 print:pb-0">
        <header className="print:hidden h-14 border-b bg-background px-6 flex items-center justify-between shrink-0">
          <div className="text-sm text-muted-foreground">
            <span className="font-display text-base text-foreground">Panel de administración</span>
          </div>
          <div className="flex items-center gap-1">
            <Novedades />
            <Link
              href="/admin/manual"
              title="Manual del panel"
              className="inline-flex items-center h-8 px-2.5 rounded-lg gap-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Manual</span>
            </Link>
            <HeaderUserMenu email={user.email || ''} />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 overflow-auto print:p-0 print:overflow-visible">{children}</main>
      </div>
      <div className="print:hidden">
        <MobileNav />
      </div>
      <AvisoVersion />
    </div>
  )
}
