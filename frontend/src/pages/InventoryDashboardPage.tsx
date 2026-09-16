import { useState } from 'react'
import { AppShell } from '@/components/AppShell'
import { InventoryDashboard } from '@/features/inventory/InventoryDashboard'

export function InventoryDashboardPage() {
  const [globalFilter, setGlobalFilter] = useState('')

  return (
    <AppShell onSearchChange={setGlobalFilter} searchPlaceholder="Search inventory...">
      <InventoryDashboard globalFilter={globalFilter} />
    </AppShell>
  )
}
