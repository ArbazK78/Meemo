import { useRef, useState } from 'react'
import { Upload, Download, CheckCircle2, AlertCircle, FileText } from 'lucide-react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/misc'
import { parseCSV, generateSampleCSV, type ParseResult } from './csvParser'
import { useBulkCreateProducts } from '@/features/products/useProducts'
import type { Business } from '@/types/business.types'
import { cn } from '@/lib/utils'

type Step = 'upload' | 'preview' | 'done'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  business: Business
}

export function CsvImportModal({ open, onOpenChange, business }: Props) {
  const [step, setStep] = useState<Step>('upload')
  const [parseResult, setParseResult] = useState<ParseResult | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const bulkCreate = useBulkCreateProducts()

  function reset() {
    setStep('upload')
    setParseResult(null)
  }

  function handleClose(open: boolean) {
    if (!open) reset()
    onOpenChange(open)
  }

  function handleFile(file: File) {
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      const result = parseCSV(text)
      setParseResult(result)
      setStep('preview')
    }
    reader.readAsText(file)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file?.name.endsWith('.csv')) handleFile(file)
  }

  async function handleImport() {
    if (!parseResult) return
    const validRows = parseResult.rows.filter((r) => r.errors.length === 0)
    const inputs = validRows.map((r) => ({
      ...r.mapped,
      business_id: business.id,
    }))
    await bulkCreate.mutateAsync(inputs as Parameters<typeof bulkCreate.mutateAsync>[0])
    setStep('done')
  }

  function downloadSample() {
    const csv = generateSampleCSV()
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'meeqo_sample_import.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Import products from CSV</DialogTitle>
        </DialogHeader>

        {/* ── Step: Upload ─────────────────────────────────── */}
        {step === 'upload' && (
          <div className="flex flex-col gap-4 py-2">
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
              className={cn(
                'border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors',
                isDragging
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50 hover:bg-muted/30'
              )}
            >
              <Upload className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
              <p className="text-sm font-medium mb-1">Drop your CSV here</p>
              <p className="text-xs text-muted-foreground">or click to browse</p>
              <input
                ref={fileRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleFile(file)
                }}
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <FileText className="h-3.5 w-3.5 flex-shrink-0" />
              <span>Not sure about the format?</span>
              <button onClick={downloadSample} className="text-foreground hover:underline flex items-center gap-1">
                <Download className="h-3 w-3" />
                Download sample CSV
              </button>
            </div>
          </div>
        )}

        {/* ── Step: Preview ────────────────────────────────── */}
        {step === 'preview' && parseResult && (
          <div className="flex flex-col gap-3 flex-1 min-h-0">
            <div className="flex items-center gap-3 text-sm">
              <Badge variant="success">{parseResult.validRows} valid</Badge>
              {parseResult.invalidRows > 0 && (
                <Badge variant="destructive">{parseResult.invalidRows} with errors</Badge>
              )}
              <span className="text-muted-foreground">{parseResult.totalRows} total rows</span>
            </div>

            <div className="flex-1 overflow-auto border rounded-lg text-xs">
              <table className="w-full border-collapse">
                <thead className="sticky top-0 bg-muted">
                  <tr>
                    <th className="px-2 py-1.5 text-left font-medium text-muted-foreground w-8">#</th>
                    <th className="px-2 py-1.5 text-left font-medium text-muted-foreground">Product Name</th>
                    <th className="px-2 py-1.5 text-left font-medium text-muted-foreground">Category</th>
                    <th className="px-2 py-1.5 text-right font-medium text-muted-foreground">Price</th>
                    <th className="px-2 py-1.5 text-right font-medium text-muted-foreground">GST%</th>
                    <th className="px-2 py-1.5 text-left font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {parseResult.rows.map((row) => (
                    <tr
                      key={row.rowIndex}
                      className={cn(
                        'border-t border-border/60',
                        row.errors.length > 0 ? 'bg-red-50' : 'bg-background'
                      )}
                    >
                      <td className="px-2 py-1 text-muted-foreground">{row.rowIndex}</td>
                      <td className="px-2 py-1 font-medium">{row.mapped.product_name || '—'}</td>
                      <td className="px-2 py-1 text-muted-foreground">{row.mapped.category || '—'}</td>
                      <td className="px-2 py-1 text-right">{row.mapped.purchase_price ?? '—'}</td>
                      <td className="px-2 py-1 text-right">{row.mapped.purchase_gst_pct ?? '—'}%</td>
                      <td className="px-2 py-1">
                        {row.errors.length === 0 ? (
                          <span className="flex items-center gap-1 text-emerald-600">
                            <CheckCircle2 className="h-3 w-3" /> OK
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-red-600" title={row.errors.join(', ')}>
                            <AlertCircle className="h-3 w-3" />
                            {row.errors[0]}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Step: Done ───────────────────────────────────── */}
        {step === 'done' && (
          <div className="flex flex-col items-center justify-center py-10 gap-3">
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
            <p className="text-base font-medium">Import complete!</p>
            <p className="text-sm text-muted-foreground">
              {parseResult?.validRows} products added to {business.name}
            </p>
          </div>
        )}

        <DialogFooter className="mt-2">
          {step === 'upload' && (
            <Button variant="outline" onClick={() => handleClose(false)}>Cancel</Button>
          )}
          {step === 'preview' && (
            <>
              <Button variant="outline" onClick={reset}>Back</Button>
              <Button
                onClick={handleImport}
                disabled={!parseResult?.validRows || bulkCreate.isPending}
              >
                Import {parseResult?.validRows} product{parseResult?.validRows !== 1 ? 's' : ''}
              </Button>
            </>
          )}
          {step === 'done' && (
            <Button onClick={() => handleClose(false)}>Done</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
