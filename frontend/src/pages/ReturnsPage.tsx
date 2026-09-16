import React from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { Button } from '@/components/ui/button'
import {
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  PackageCheck,
  Truck,
} from 'lucide-react'
import returnsAssetImage from '@/assets/returns-preview.jpg'

export function ReturnsPage() {
  return (
    <AppShell searchPlaceholder="Search returns...">
      <div className="flex flex-col flex-1 min-h-0 bg-background">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/50 bg-background/50 backdrop-blur-md">
          <div>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-primary" />
              Returns & Reverse Logistics
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Customer returns, courier returns (RTO), and automated restock reconciliation
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-primary/10 border border-primary/20 text-primary">
              <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
              Sync Engine Preparing
            </span>
          </div>
        </div>

        {/* Centered Card Content */}
        <div className="flex-1 flex items-center justify-center p-6 md:p-12 overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl border border-border/70 bg-card/60 backdrop-blur-xl shadow-2xl p-6 sm:p-8 flex flex-col items-center text-center relative overflow-hidden group hover:border-primary/40 transition-all duration-300">
            {/* Subtle radial glow background */}
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Asset Image */}
            <div className="relative w-48 h-48 sm:w-56 sm:h-56 mb-6 rounded-2xl overflow-hidden border border-border/60 shadow-lg bg-black/40 flex items-center justify-center">
              <img
                src={returnsAssetImage}
                alt="Returns Module Preview"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent pointer-events-none" />
            </div>

            {/* Title */}
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight mb-3">
              Your returns will show here very soon
            </h2>

            {/* Description */}
            <p className="text-muted-foreground text-sm leading-relaxed max-w-md mb-6">
              We are finalizing the multi-channel reverse logistics pipeline for Flipkart, Amazon, and Meesho reports. Once active, all incoming customer returns, courier returns (RTO), and automated inventory restock entries will sync directly here.
            </p>

            {/* Highlights Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full mb-8 text-left">
              <div className="p-3 rounded-xl bg-secondary/40 border border-border/50">
                <PackageCheck className="h-4 w-4 text-emerald-400 mb-1.5" />
                <p className="text-xs font-semibold text-foreground">Auto-Restock</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Restock sellable returns back into available units
                </p>
              </div>

              <div className="p-3 rounded-xl bg-secondary/40 border border-border/50">
                <Truck className="h-4 w-4 text-cyan-400 mb-1.5" />
                <p className="text-xs font-semibold text-foreground">RTO Tracking</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Separate undelivered courier parcels from buyer claims
                </p>
              </div>

              <div className="p-3 rounded-xl bg-secondary/40 border border-border/50">
                <ShieldCheck className="h-4 w-4 text-purple-400 mb-1.5" />
                <p className="text-xs font-semibold text-foreground">Dispute Claims</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Flag damaged goods for SPF and SAFE-T claims
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button asChild className="gap-2 shadow-lg shadow-primary/20">
                <Link to="/">
                  Go to Inventory
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/gst-calculator">
                  GST & Margins Calculator
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
