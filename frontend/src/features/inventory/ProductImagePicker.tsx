import React, { useState, useRef } from 'react'
import { UploadCloud, X, Image as ImageIcon, AlertCircle, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Props {
  value: File | null
  previewUrl: string | null
  onChange: (file: File | null, previewUrl: string | null) => void
  error?: string
}

// Allowed extensions and MIME types
const ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'heic', 'heif', 'hevc']
const ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/pjpeg',
  'image/heic',
  'image/heif',
  'image/hevc',
]

export function ProductImagePicker({ value, previewUrl, onChange, error }: Props) {
  const [isDragging, setIsDragging] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function validateAndProcessFile(file: File) {
    setValidationError(null)

    // Check extension
    const extension = file.name.split('.').pop()?.toLowerCase() || ''
    const isExtensionAllowed = ALLOWED_EXTENSIONS.includes(extension)

    // Specifically reject webp, pdf, etc.
    if (extension === 'webp' || file.type === 'image/webp') {
      setValidationError('WebP format is not allowed. Please upload PNG, JPG, JPEG, or HEVC/HEIC images only.')
      return
    }
    if (extension === 'pdf' || file.type === 'application/pdf') {
      setValidationError('PDF files are not allowed for product images. Please select a valid photo file.')
      return
    }

    const isMimeAllowed = ALLOWED_MIME_TYPES.includes(file.type.toLowerCase()) || 
      extension === 'heic' || 
      extension === 'heif' || 
      extension === 'hevc'

    if (!isExtensionAllowed || !isMimeAllowed) {
      setValidationError(
        `Invalid file type ".${extension}". Only PNG, JPEG, JPG, and HEVC/HEIC files are accepted.`
      )
      return
    }

    // Check size limit: 10MB
    if (file.size > 10 * 1024 * 1024) {
      setValidationError('File size exceeds the 10MB limit. Please choose a smaller image.')
      return
    }

    // Create object URL for preview
    const objectUrl = URL.createObjectURL(file)
    onChange(file, objectUrl)
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      validateAndProcessFile(file)
    }
    // reset input value so re-selecting the same file triggers change
    if (e.target) {
      e.target.value = ''
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(false)

    const file = e.dataTransfer.files?.[0]
    if (file) {
      validateAndProcessFile(file)
    }
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(true)
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(false)
  }

  function handleRemove() {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }
    onChange(null, null)
    setValidationError(null)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <ImageIcon className="h-3.5 w-3.5 text-primary" />
          Product Image
        </label>
        <span className="text-[11px] text-muted-foreground">
          PNG, JPEG, JPG, HEVC only (Max 10MB)
        </span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.heic,.heif,.hevc,image/png,image/jpeg,image/heic,image/heif"
        onChange={handleFileChange}
        className="hidden"
      />

      {previewUrl ? (
        // Preview state
        <div className="relative group border border-border/80 rounded-xl overflow-hidden bg-card/40 backdrop-blur-sm p-3 flex items-center gap-4 transition-all duration-200 hover:border-primary/50">
          <div className="relative w-20 h-20 rounded-lg overflow-hidden border border-border/60 bg-muted/30 flex-shrink-0 flex items-center justify-center">
            <img
              src={previewUrl}
              alt="Product preview"
              className="w-full h-full object-cover"
              onError={(e) => {
                // If HEIC or browser can't render image, show fallback badge
                e.currentTarget.style.display = 'none'
              }}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-1 bg-secondary/80 pointer-events-none -z-10">
              <ImageIcon className="h-6 w-6 text-primary" />
              <span className="text-[10px] text-muted-foreground mt-1 uppercase">Image</span>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-foreground truncate">
                {value?.name || 'Selected product image'}
              </p>
              <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
            </div>
            {value && (
              <p className="text-xs text-muted-foreground mt-0.5">
                {formatFileSize(value.size)} • {value.name.split('.').pop()?.toUpperCase()}
              </p>
            )}
            <div className="flex items-center gap-2 mt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs px-2.5"
                onClick={() => fileInputRef.current?.click()}
              >
                Replace
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs px-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={handleRemove}
              >
                <X className="h-3.5 w-3.5 mr-1" />
                Remove
              </Button>
            </div>
          </div>
        </div>
      ) : (
        // Dropzone state
        <div
          onClick={() => fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={cn(
            'border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-2',
            isDragging
              ? 'border-primary bg-primary/10 scale-[0.99]'
              : 'border-border/60 hover:border-primary/50 hover:bg-muted/30 bg-muted/10',
            (validationError || error) && 'border-destructive/60 bg-destructive/5'
          )}
        >
          <div className="w-10 h-10 rounded-full bg-secondary/80 border border-border/40 flex items-center justify-center text-muted-foreground group-hover:text-primary transition-colors">
            <UploadCloud className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              <span className="text-primary hover:underline">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Strictly PNG, JPEG, JPG or HEVC/HEIC files only
            </p>
          </div>
        </div>
      )}

      {/* Validation Error Banner */}
      {(validationError || error) && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-xs animate-in fade-in">
          <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
          <span>{validationError || error}</span>
        </div>
      )}
    </div>
  )
}
