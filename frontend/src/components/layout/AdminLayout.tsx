import { CalendarPlus, LayoutDashboard } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-indigo-50 text-indigo-700'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`

export function AdminLayout() {
  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:self-start">
        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Admin Console
        </p>
        <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col" aria-label="Admin navigation">
          <NavLink to="/admin" end className={sidebarLinkClass}>
            <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
            Manage Events
          </NavLink>
          <NavLink to="/admin/events/new" className={sidebarLinkClass}>
            <CalendarPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
            Create Event
          </NavLink>
        </nav>
      </aside>
      <section className="min-w-0">
        <Outlet />
      </section>
    </div>
  )
}

