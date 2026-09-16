import React from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PRODUCT_CATEGORIES, type ProductCategory } from '@/types/inventory.types'
import {
  Cpu,
  Shirt,
  Home,
  Sparkles,
  Dumbbell,
  Smile,
  BookOpen,
  ShoppingBag,
  Car,
  Gem,
  Package,
} from 'lucide-react'

interface Props {
  value: ProductCategory
  onValueChange: (val: ProductCategory) => void
  disabled?: boolean
}

const CATEGORY_ICONS: Record<ProductCategory, React.ReactNode> = {
  Electronics: <Cpu className="h-4 w-4 text-cyan-400" />,
  Fashion: <Shirt className="h-4 w-4 text-pink-400" />,
  'Home & Kitchen': <Home className="h-4 w-4 text-amber-400" />,
  'Beauty & Personal Care': <Sparkles className="h-4 w-4 text-purple-400" />,
  'Sports & Fitness': <Dumbbell className="h-4 w-4 text-emerald-400" />,
  'Toys & Baby Products': <Smile className="h-4 w-4 text-yellow-400" />,
  'Books & Stationery': <BookOpen className="h-4 w-4 text-blue-400" />,
  'Grocery & Gourmet Foods': <ShoppingBag className="h-4 w-4 text-orange-400" />,
  'Automotive & Accessories': <Car className="h-4 w-4 text-red-400" />,
  'Jewelry & Accessories': <Gem className="h-4 w-4 text-indigo-400" />,
  Other: <Package className="h-4 w-4 text-slate-400" />,
}

export function CategorySelect({ value, onValueChange, disabled }: Props) {
  return (
    <Select value={value} onValueChange={(v) => onValueChange(v as ProductCategory)} disabled={disabled}>
      <SelectTrigger className="w-full h-10 bg-muted/20 border-border/70 hover:border-primary/50 focus:border-primary transition-colors text-sm">
        <SelectValue placeholder="Select Category">
          <div className="flex items-center gap-2">
            {CATEGORY_ICONS[value] || <Package className="h-4 w-4 text-primary" />}
            <span className="font-medium text-foreground">{value}</span>
          </div>
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-60 bg-popover/95 backdrop-blur-md border border-border shadow-xl">
        {PRODUCT_CATEGORIES.map((cat) => (
          <SelectItem
            key={cat}
            value={cat}
            className="cursor-pointer py-2 px-3 text-sm focus:bg-primary/15 focus:text-foreground transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1 rounded-md bg-secondary/80 flex items-center justify-center">
                {CATEGORY_ICONS[cat]}
              </div>
              <span className="font-medium">{cat}</span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
