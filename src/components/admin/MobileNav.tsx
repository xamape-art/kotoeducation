'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Wallet,
  FileText,
  Package,
  ShoppingBag,
  Tag,
  Images,
  DatabaseBackup,
  BookOpen,
  LayoutGrid,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'

const navItems = [
  { href: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/admin/clientes', icon: Users, label: 'Clientes' },
  { href: '/admin/calendario', icon: CalendarDays, label: 'Calendario' },
  { href: '/admin/contabilidad', icon: Wallet, label: 'Finanzas' },
  { href: '/admin/facturas', icon: FileText, label: 'Facturas' },
]

// Everything else, behind "Más" (the bar only fits a few buttons)
const moreItems = [
  { href: '/admin/pedidos', icon: Package, label: 'Pedidos' },
  { href: '/admin/tienda', icon: ShoppingBag, label: 'Tienda' },
  { href: '/admin/tarifas', icon: Tag, label: 'Tarifas' },
  { href: '/admin/galeria', icon: Images, label: 'Galería' },
  { href: '/admin/copias', icon: DatabaseBackup, label: 'Copias de seguridad' },
  { href: '/admin/manual', icon: BookOpen, label: 'Manual' },
]

export default function MobileNav() {
  const pathname = usePathname()
  const [moreOpen, setMoreOpen] = useState(false)
  const moreActive = moreItems.some((i) => pathname.startsWith(i.href))

  const itemClass = (active: boolean) =>
    cn(
      'flex flex-col items-center justify-center flex-1 h-full gap-1 text-[10px] font-medium transition-colors',
      active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
    )

  return (
    <>
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-background border-t border-border flex items-center justify-around px-2 z-40 pb-safe shadow-[0_-2px_10px_rgba(0,0,0,0.03)]">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href} className={itemClass(pathname.startsWith(item.href))}>
            <item.icon className="h-5 w-5 shrink-0" />
            <span>{item.label}</span>
          </Link>
        ))}
        <button type="button" onClick={() => setMoreOpen(true)} className={itemClass(moreActive)}>
          <LayoutGrid className="h-5 w-5 shrink-0" />
          <span>Más</span>
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="md:hidden rounded-t-2xl pb-6">
          <SheetHeader>
            <SheetTitle>Más secciones</SheetTitle>
          </SheetHeader>
          <div className="grid grid-cols-3 gap-2 px-4">
            {moreItems.map((item) => {
              const active = pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  className={cn(
                    'flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-medium text-center transition-colors',
                    active ? 'border-primary/40 bg-primary/5 text-primary' : 'hover:bg-muted'
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </Link>
              )
            })}
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
