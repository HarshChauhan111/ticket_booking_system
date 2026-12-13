import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { SkeletonBox } from '../ui/Skeleton'
import { useAuth } from '../../context/AuthContext'

export function AdminRoute() {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="space-y-4 py-8" aria-label="Checking admin access">
        <SkeletonBox className="h-8 w-48" />
        <SkeletonBox className="h-32 w-full" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (user.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

