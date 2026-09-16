import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CategorySelect } from './CategorySelect'
import { ProductImagePicker } from './ProductImagePicker'
import { useCreateInventoryItem } from './useInventory'
import { inventoryService } from '@/services/inventory.service'
import type { ProductCategory } from '@/types/inventory.types'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Package,
  IndianRupee,
  Layers,
  Barcode,
  Hash,
  ShoppingBag,
  Sparkles,
  Loader2,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from 'lucide-react'
import { toast } from 'sonner'

interface Props {
  isOpen: boolean
  onClose: () => void
  businessId: string
}

export function AddProductModal({ isOpen, onClose, businessId }: Props) {
  const createMutation = useCreateInventoryItem()

  // Form State
  const [productName, setProductName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<ProductCategory>('Home & Kitchen')
  const [price, setPrice] = useState<string>('')
  const [costPrice, setCostPrice] = useState<string>('')
  const [currentStock, setCurrentStock] = useState<string>('')
  const [sku, setSku] = useState('')
  const [hsnCode, setHsnCode] = useState('')
  const [asin, setAsin] = useState('')
  const [fsn, setFsn] = useState('')
  const [lowStockUnits, setLowStockUnits] = useState('5')
  const [unit, setUnit] = useState('unit')

  // Discard confirmation modal state
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false)

  // Image State
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isUploadingImage, setIsUploadingImage] = useState(false)

  // Accordion for advanced marketplace identifiers
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({})

  const isDirty =
    productName.trim().length > 0 ||
    description.trim().length > 0 ||
    price.trim().length > 0 ||
    costPrice.trim().length > 0 ||
    currentStock.trim().length > 0 ||
    sku.trim().length > 0 ||
    hsnCode.trim().length > 0 ||
    asin.trim().length > 0 ||
    fsn.trim().length > 0 ||
    imageFile !== null

  function requestClose() {
    if (isDirty) {
      setShowDiscardConfirm(true)
    } else {
      resetForm()
      onClose()
    }
  }

  function confirmDiscard() {
    setShowDiscardConfirm(false)
    resetForm()
    onClose()
  }

  // Auto-generate SKU helper
  function handleGenerateSku() {
    const prefix = category.substring(0, 3).toUpperCase()
    const namePart = productName
      ? productName.replace(/[^a-zA-Z0-9]/g, '').substring(0, 4).toUpperCase()
      : 'ITEM'
    const random = Math.floor(1000 + Math.random() * 9000)
    setSku(`${prefix}-${namePart}-${random}`)
  }

  function resetForm() {
    setProductName('')
    setDescription('')
    setCategory('Home & Kitchen')
    setPrice('')
    setCostPrice('')
    setCurrentStock('')
    setSku('')
    setHsnCode('')
    setAsin('')
    setFsn('')
    setLowStockUnits('5')
    setUnit('unit')
    setImageFile(null)
    setImagePreview(null)
    setErrors({})
    setShowAdvanced(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const newErrors: Record<string, string> = {}

    if (!productName.trim()) {
      newErrors.productName = 'Product name is required'
    }

    if (!price || isNaN(Number(price)) || Number(price) < 0) {
      newErrors.price = 'Valid selling price (₹) is required'
    }

    if (currentStock === '' || isNaN(Number(currentStock)) || Number(currentStock) < 0) {
      newErrors.currentStock = 'Initial stock quantity is required (0 or greater)'
    }

    // Auto-generate SKU if blank
    let finalSku = sku.trim()
    if (!finalSku) {
      const prefix = category.substring(0, 3).toUpperCase()
      const namePart = productName
        ? productName.replace(/[^a-zA-Z0-9]/g, '').substring(0, 4).toUpperCase()
        : 'SKU'
      finalSku = `${prefix}-${namePart}-${Date.now().toString().slice(-4)}`
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    try {
      let uploadedImageUrl: string | undefined = undefined

      if (imageFile) {
        setIsUploadingImage(true)
        try {
          uploadedImageUrl = await inventoryService.uploadProductImage(businessId, imageFile)
        } catch (uploadErr: any) {
          toast.error(uploadErr.message || 'Image upload failed, proceeding without image')
        } finally {
          setIsUploadingImage(false)
        }
      }

      await createMutation.mutateAsync({
        business_id: businessId,
        product_name: productName.trim(),
        sku: finalSku,
        category,
        description: description.trim() || undefined,
        price: Number(price),
        cost_price: costPrice ? Number(costPrice) : undefined,
        current_stock: Number(currentStock),
        image_url: uploadedImageUrl,
        hsn_code: hsnCode.trim() || undefined,
        platform_ids: {
          asin: asin.trim() || undefined,
          fsn: fsn.trim() || undefined,
        },
        unit: unit || 'piece',
        low_stock_units: Number(lowStockUnits) || 5,
      })

      resetForm()
      onClose()
    } catch (err: any) {
      console.error('Failed to create product:', err)
      // Error handling is also surfaced in useCreateInventoryItem toast
    }
  }

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open && !showDiscardConfirm) {
            requestClose()
          }
        }}
      >
        <DialogContent
          onEscapeKeyDown={(e) => {
            if (showDiscardConfirm) return
            e.preventDefault()
            requestClose()
          }}
          onPointerDownOutside={(e) => {
            if (showDiscardConfirm) return
            const target = e.target as HTMLElement | null
            if (
              target?.closest('[role="alertdialog"]') ||
              target?.closest('[data-radix-portal]')
            ) {
              return
            }
            e.preventDefault()
            requestClose()
          }}
          className="sm:max-w-3xl max-h-[92vh] overflow-y-auto bg-card/95 backdrop-blur-xl border-border/70 shadow-2xl p-0 gap-0"
        >
        {/* Header */}
        <div className="p-6 border-b border-border/50 bg-background/40 backdrop-blur-md">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Package className="h-4 w-4" />
              </div>
              <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
                Add New Product
              </DialogTitle>
            </div>
            <DialogDescription className="text-muted-foreground text-sm">
              Create a product master record with SKU, pricing, and initial stock to start tracking inventory across Flipkart, Amazon, and Meesho.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Top Row: Product Name & Category */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-7 space-y-1.5">
              <Label htmlFor="product-name" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Product Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="product-name"
                placeholder="e.g. Ergonomic Memory Foam Pillow"
                value={productName}
                onChange={(e) => {
                  setProductName(e.target.value)
                  if (errors.productName) setErrors((prev) => ({ ...prev, productName: '' }))
                }}
                className={errors.productName ? 'border-destructive focus-visible:ring-destructive' : ''}
              />
              {errors.productName && (
                <p className="text-xs text-destructive mt-1">{errors.productName}</p>
              )}
            </div>

            <div className="md:col-span-5 space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Category <span className="text-destructive">*</span>
              </Label>
              <CategorySelect value={category} onValueChange={setCategory} />
            </div>
          </div>

          {/* Pricing & Stock Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Selling Price */}
            <div className="space-y-1.5">
              <Label htmlFor="price" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <IndianRupee className="h-3 w-3 text-primary" />
                Selling Price (₹) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value)
                  if (errors.price) setErrors((prev) => ({ ...prev, price: '' }))
                }}
                className={errors.price ? 'border-destructive focus-visible:ring-destructive' : ''}
              />
              {errors.price && (
                <p className="text-xs text-destructive mt-1">{errors.price}</p>
              )}
            </div>

            {/* Cost / Purchase Price */}
            <div className="space-y-1.5">
              <Label htmlFor="cost-price" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <IndianRupee className="h-3 w-3 text-muted-foreground" />
                Cost Price (Optional)
              </Label>
              <Input
                id="cost-price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
              />
            </div>

            {/* Current Stock */}
            <div className="space-y-1.5">
              <Label htmlFor="current-stock" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <Layers className="h-3 w-3 text-emerald-400" />
                Current Stock <span className="text-destructive">*</span>
              </Label>
              <Input
                id="current-stock"
                type="number"
                step="1"
                min="0"
                placeholder="e.g. 50"
                value={currentStock}
                onChange={(e) => {
                  setCurrentStock(e.target.value)
                  if (errors.currentStock) setErrors((prev) => ({ ...prev, currentStock: '' }))
                }}
                className={errors.currentStock ? 'border-destructive focus-visible:ring-destructive' : ''}
              />
              {errors.currentStock && (
                <p className="text-xs text-destructive mt-1">{errors.currentStock}</p>
              )}
            </div>
          </div>

          {/* Description (Optional) */}
          <div className="space-y-1.5">
            <Label htmlFor="description" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Description (Optional)</span>
              <span className="text-[11px] font-normal text-muted-foreground">Product overview & details</span>
            </Label>
            <textarea
              id="description"
              rows={2}
              placeholder="Brief details about product specifications, packaging, or seller notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-none"
            />
          </div>

          {/* Product Image File Picker */}
          <div className="pt-1">
            <ProductImagePicker
              value={imageFile}
              previewUrl={imagePreview}
              onChange={(file, preview) => {
                setImageFile(file)
                setImagePreview(preview)
              }}
            />
          </div>

          {/* Advanced / Marketplace Identifiers Toggle */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center justify-between w-full p-3 rounded-lg border border-border/50 bg-secondary/30 hover:bg-secondary/50 text-xs font-medium text-foreground transition-all"
            >
              <span className="flex items-center gap-2">
                <Barcode className="h-4 w-4 text-primary" />
                SKU, Marketplace IDs & Alerts (Flipkart FSN, Amazon ASIN, HSN)
              </span>
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            {showAdvanced && (
              <div className="mt-3 p-4 rounded-xl border border-border/50 bg-secondary/15 space-y-4 animate-in fade-in slide-in-from-top-2">
                {/* SKU */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="sku" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                      <Barcode className="h-3 w-3 text-primary" />
                      SKU / Seller SKU
                    </Label>
                    <button
                      type="button"
                      onClick={handleGenerateSku}
                      className="text-[11px] text-primary hover:underline flex items-center gap-1 font-medium"
                    >
                      <Sparkles className="h-3 w-3" />
                      Auto-generate
                    </button>
                  </div>
                  <Input
                    id="sku"
                    placeholder="e.g. HOM-PILL-9402"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Matches order items in Amazon and Flipkart reports. If blank, one will be generated automatically.
                  </p>
                </div>

                {/* Marketplace IDs Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="asin" className="text-xs text-muted-foreground">Amazon ASIN</Label>
                    <Input
                      id="asin"
                      placeholder="e.g. B08N5WRWNW"
                      value={asin}
                      onChange={(e) => setAsin(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="fsn" className="text-xs text-muted-foreground">Flipkart FSN</Label>
                    <Input
                      id="fsn"
                      placeholder="e.g. ACCGY53HQZZJ"
                      value={fsn}
                      onChange={(e) => setFsn(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="hsn" className="text-xs text-muted-foreground">HSN Code (GST)</Label>
                    <Input
                      id="hsn"
                      placeholder="e.g. 94049000"
                      value={hsnCode}
                      onChange={(e) => setHsnCode(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                {/* Unit and Low stock alert */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <Label htmlFor="low-stock" className="text-xs text-muted-foreground">Low Stock Alert Threshold (Units)</Label>
                    <Input
                      id="low-stock"
                      type="number"
                      min="1"
                      placeholder="5"
                      value={lowStockUnits}
                      onChange={(e) => setLowStockUnits(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="unit" className="text-xs text-muted-foreground">Measurement Unit</Label>
                    <Input
                      id="unit"
                      placeholder="piece, pack, set..."
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border/50">
            <Button
              type="button"
              variant="outline"
              onClick={requestClose}
              disabled={createMutation.isPending || isUploadingImage}
              className="px-5 h-10 border-border/60 hover:bg-secondary/60 text-muted-foreground hover:text-foreground"
            >
              Discard
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending || isUploadingImage}
              className="px-6 h-10 gap-2 shadow-lg shadow-primary/20 bg-primary hover:bg-primary/90 text-primary-foreground font-medium transition-all"
            >
              {(createMutation.isPending || isUploadingImage) && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Add Product
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

    {/* Discard Confirmation Warning Modal */}
    <AlertDialog open={showDiscardConfirm} onOpenChange={setShowDiscardConfirm}>
      <AlertDialogContent className="max-w-md bg-card/95 backdrop-blur-xl border-border/80 shadow-2xl">
        <AlertDialogHeader>
          <div className="flex items-center gap-2.5 text-amber-400 mb-1">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
            </div>
            <AlertDialogTitle className="text-lg font-bold text-foreground">
              Discard Unsaved Product?
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-sm text-muted-foreground leading-relaxed">
            You have entered information for this product. If you leave now, all your changes and uploaded media will be permanently discarded.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-4 gap-2">
          <AlertDialogCancel
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setShowDiscardConfirm(false)
            }}
            className="border-border/60 hover:bg-secondary/60 text-muted-foreground hover:text-foreground"
          >
            Keep Editing
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              confirmDiscard()
            }}
            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground font-medium"
          >
            Discard Changes
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>
  )
}
