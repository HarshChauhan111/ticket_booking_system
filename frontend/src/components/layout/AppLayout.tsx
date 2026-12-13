import { Outlet } from 'react-router-dom'
import { Navbar, type NavbarProps } from './Navbar'

export function AppLayout({ user, onLogout }: NavbarProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar user={user ?? null} {...(onLogout ? { onLogout } : {})} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>EventPass — Modern Event Ticket Booking Platform</p>
          <p>Built with React, TypeScript &amp; Tailwind CSS</p>
        </div>
      </footer>
    </div>
  )
}

