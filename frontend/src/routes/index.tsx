import { createBrowserRouter } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { InventoryDashboardPage } from '@/pages/InventoryDashboardPage'
import { ReturnsPage } from '@/pages/ReturnsPage'
import { GstDashboardPage } from '@/pages/GstDashboardPage'
import { SettingsPage } from '@/pages/SettingsPage'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        element: <InventoryDashboardPage />,
      },
      {
        path: '/returns',
        element: <ReturnsPage />,
      },
      {
        path: '/gst-calculator',
        element: <GstDashboardPage />,
      },
      {
        path: '/settings',
        element: <SettingsPage />,
      },
    ],
  },
])
