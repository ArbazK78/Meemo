import type { Product, ProductCalculated } from '@/types/product.types'

/**
 * Input GST = Purchase Price × (GST% / 100)
 */
export function calcInputGST(p: Product): number {
  return p.purchase_price * (p.purchase_gst_pct / 100)
}

/**
 * Total Purchase Cost = (Purchase Price × Quantity) + Input GST
 *                       + Transportation + Packaging + Misc
 */
export function calcTotalPurchaseCost(p: Product): number {
  const inputGST = calcInputGST(p)
  return (
    p.purchase_price * p.quantity +
    inputGST +
    p.transportation_cost +
    p.packaging_cost +
    p.misc_cost
  )
}

/**
 * Suggested Listing Price = Total Purchase Cost × (1 + Margin% / 100)
 */
export function calcSuggestedListingPrice(p: Product): number {
  const total = calcTotalPurchaseCost(p)
  return total * (1 + p.target_margin_pct / 100)
}

/**
 * Output GST = Actual Listing Price × (GST% / 100)
 * Uses actual_listing_price if set, otherwise falls back to suggested
 */
export function calcOutputGST(p: Product): number {
  const listingPrice =
    p.actual_listing_price > 0 ? p.actual_listing_price : calcSuggestedListingPrice(p)
  return listingPrice * (p.purchase_gst_pct / 100)
}

/**
 * Final GST Payable = Output GST - Input GST
 */
export function calcFinalGSTPayable(p: Product): number {
  return calcOutputGST(p) - calcInputGST(p)
}

/**
 * Expected Profit = Actual (or Suggested) Listing Price - Total Purchase Cost
 */
export function calcExpectedProfit(p: Product): number {
  const listingPrice =
    p.actual_listing_price > 0 ? p.actual_listing_price : calcSuggestedListingPrice(p)
  return listingPrice - calcTotalPurchaseCost(p)
}

/**
 * Margin % = (Profit / Total Purchase Cost) × 100
 */
export function calcMarginPct(p: Product): number {
  const total = calcTotalPurchaseCost(p)
  if (total === 0) return 0
  return (calcExpectedProfit(p) / total) * 100
}

/**
 * Compute all calculated fields for a product row
 */
export function calcAll(p: Product): ProductCalculated {
  return {
    input_gst: calcInputGST(p),
    total_purchase_cost: calcTotalPurchaseCost(p),
    suggested_listing_price: calcSuggestedListingPrice(p),
    output_gst: calcOutputGST(p),
    final_gst_payable: calcFinalGSTPayable(p),
    expected_profit: calcExpectedProfit(p),
    margin_pct: calcMarginPct(p),
  }
}

/**
 * Aggregate summary across all products
 */
export interface DashboardSummary {
  totalProducts: number
  totalInputGST: number
  totalOutputGST: number
  totalGSTPayable: number
  totalEstimatedProfit: number
}

export function calcDashboardSummary(products: Product[]): DashboardSummary {
  return products.reduce<DashboardSummary>(
    (acc, p) => ({
      totalProducts: acc.totalProducts + 1,
      totalInputGST: acc.totalInputGST + calcInputGST(p),
      totalOutputGST: acc.totalOutputGST + calcOutputGST(p),
      totalGSTPayable: acc.totalGSTPayable + calcFinalGSTPayable(p),
      totalEstimatedProfit: acc.totalEstimatedProfit + calcExpectedProfit(p),
    }),
    {
      totalProducts: 0,
      totalInputGST: 0,
      totalOutputGST: 0,
      totalGSTPayable: 0,
      totalEstimatedProfit: 0,
    }
  )
}
