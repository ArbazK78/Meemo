import { useEffect, useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { AppShell } from '@/components/AppShell'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/misc'
import { useBusiness } from '@/features/business/BusinessContext'
import { useBusinesses, useUpdateBusiness } from '@/features/business/useBusinesses'

export function SettingsPage() {
  const { data: businesses = [] } = useBusinesses()
  const { activeBusiness, setActiveBusiness } = useBusiness()
  const updateBusiness = useUpdateBusiness()

  const biz = activeBusiness

  // Local state for the GST map editor
  const [gstRows, setGstRows] = useState<{ category: string; pct: number }[]>([])
  const [defaultMargin, setDefaultMargin] = useState(30)

  useEffect(() => {
    if (!biz) return
    setDefaultMargin(biz.default_margin)
    const map = (biz.gst_category_map ?? {}) as Record<string, number>
    setGstRows(Object.entries(map).map(([category, pct]) => ({ category, pct })))
  }, [biz])

  async function saveBusinessSettings() {
    if (!biz) return
    const gstMap = Object.fromEntries(gstRows.map((r) => [r.category, r.pct]))
    try {
      const updated = await updateBusiness.mutateAsync({
        id: biz.id,
        input: {
          default_margin: defaultMargin,
          gst_category_map: gstMap,
        },
      })
      setActiveBusiness(updated)
      toast.success('Settings saved')
    } catch {
      toast.error('Failed to save settings')
    }
  }

  function addGstRow() {
    setGstRows((prev) => [...prev, { category: '', pct: 0 }])
  }

  function removeGstRow(i: number) {
    setGstRows((prev) => prev.filter((_, idx) => idx !== i))
  }

  if (!biz) {
    return (
      <AppShell>
        <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
          Select a business to view settings.
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-6 py-8 w-full space-y-8">
        <div>
          <h1 className="text-xl font-semibold">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure defaults for <span className="font-medium text-foreground">{biz.name}</span>
          </p>
        </div>

        {/* ── Business defaults ────────────────────────────── */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Business defaults</CardTitle>
            <CardDescription>Default values applied when adding new products.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Business name</Label>
              <p className="text-sm font-medium">{biz.name}</p>
              <p className="text-xs text-muted-foreground">Edit via the business switcher in the nav.</p>
            </div>
            <Separator />
            <div className="space-y-2">
              <Label htmlFor="default-margin">Default target margin (%)</Label>
              <div className="flex gap-2 items-center">
                <Input
                  id="default-margin"
                  type="number"
                  className="w-28"
                  value={defaultMargin}
                  onChange={(e) => setDefaultMargin(Number(e.target.value))}
                  step="0.5"
                  min="0"
                />
                <span className="text-sm text-muted-foreground">%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── GST Category Map ─────────────────────────────── */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">GST category mapping</CardTitle>
            <CardDescription>
              Map product categories to their applicable GST rates. Changing a category on a product
              will auto-fill the GST% from this table.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-[1fr_100px_40px] gap-2 text-xs font-medium text-muted-foreground px-1">
              <span>Category</span>
              <span>GST %</span>
              <span />
            </div>

            {gstRows.map((row, i) => (
              <div key={i} className="grid grid-cols-[1fr_100px_40px] gap-2 items-center">
                <Input
                  value={row.category}
                  placeholder="Category name"
                  onChange={(e) =>
                    setGstRows((prev) =>
                      prev.map((r, idx) => (idx === i ? { ...r, category: e.target.value } : r))
                    )
                  }
                  className="h-8 text-sm"
                />
                <div className="flex items-center gap-1">
                  <Input
                    type="number"
                    value={row.pct}
                    min={0}
                    max={100}
                    step={0.5}
                    onChange={(e) =>
                      setGstRows((prev) =>
                        prev.map((r, idx) => (idx === i ? { ...r, pct: Number(e.target.value) } : r))
                      )
                    }
                    className="h-8 text-sm w-16"
                  />
                  <span className="text-xs text-muted-foreground">%</span>
                </div>
                <button
                  onClick={() => removeGstRow(i)}
                  className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

            <Button variant="outline" size="sm" className="gap-1.5 mt-2" onClick={addGstRow}>
              <Plus className="h-3.5 w-3.5" />
              Add category
            </Button>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button
            onClick={saveBusinessSettings}
            disabled={updateBusiness.isPending}
            className="gap-2"
          >
            <Save className="h-4 w-4" />
            Save settings
          </Button>
        </div>
      </div>
    </AppShell>
  )
}
