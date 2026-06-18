import { useState } from 'react'
import { Building2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BusinessForm } from '@/features/business/BusinessForm'

export function OnboardingPage() {
  const [open, setOpen] = useState(false)

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center px-4">
      <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-muted mb-5">
        <Building2 className="h-7 w-7 text-muted-foreground" />
      </div>
      <h2 className="text-xl font-semibold mb-2">Create your first business</h2>
      <p className="text-sm text-muted-foreground max-w-xs mb-6">
        A business groups your products, GST settings, and margin targets together. 
        You can create multiple businesses and switch between them.
      </p>
      <Button onClick={() => setOpen(true)} size="lg">
        Create business
      </Button>
      <BusinessForm open={open} onOpenChange={setOpen} />
    </div>
  )
}
