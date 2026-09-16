# Flipkart Report Schema Reference
> Extracted from real Flipkart seller report files
> Last updated: September 2026
> Status: CONFIRMED — from actual downloaded files

---

## Report Types (Flipkart provides two distinct files)

### File 1: Fulfillment Report

**Sheet: "Orders"** — 39 columns

Primary use: Inventory deduction, return/cancellation detection

| # | Column Name | Our Field | Type | Notes |
|---|---|---|---|---|
| 0 | order_item_id | order_item_id | string | Unique per line item |
| 1 | order_id | order_id | string | Parent order |
| 2 | fulfilment_source | fulfilment_source | string | FK/seller |
| 3 | fulfilment_type | fulfilment_type | string | FBF / Self-ship |
| 4 | order_date | order_date | datetime | When order placed |
| 5 | order_approval_date | approval_date | datetime | |
| 6 | order_item_status | status | string | **Key field** — see statuses below |
| 7 | sku | sku | string | **PRIMARY MATCH KEY** |
| 8 | fsn | platform_product_id | string | Flipkart Serial Number |
| 9 | product_title | product_name | string | |
| 10 | quantity | quantity | int | Units in this line |
| 11 | serial_no_imei | serial_no | string | Electronics only |
| 12 | delivery_logistics_partner | logistics_partner | string | |
| 13 | pickup_logistics_partner | pickup_partner | string | |
| 14 | delivery_tracking_id | tracking_id | string | |
| 17 | order_cancellation_date | cancellation_date | datetime | Non-null = CANCELLED |
| 18 | cancellation_reason | cancellation_reason | string | |
| 19 | cancellation_sub_reason | cancellation_sub_reason | string | |
| 20 | order_return_approval_date | return_approval_date | datetime | Non-null = RETURN |
| 21 | return_id | return_id | string | Non-null = RETURN |
| 22 | return_reason | return_reason | string | |
| 23 | return_sub_reason | return_sub_reason | string | |
| 28 | dispatched_date | dispatched_date | datetime | |
| 33 | order_delivery_date | delivery_date | datetime | |

**Transaction classification logic:**
```
IF return_id IS NOT NULL → transaction_type = 'return'
ELSE IF order_cancellation_date IS NOT NULL → SKIP (cancelled, no inventory impact)
ELSE → transaction_type = 'sale', quantity = -quantity (deduct from stock)
```

---

### File 2: Sales Report

**Sheet: "Sales Report"** — 60 columns

Primary use: Revenue tracking, GST reconciliation, invoice matching

| # | Column Name | Our Field | Notes |
|---|---|---|---|
| 0 | Seller GSTIN | seller_gstin | |
| 1 | Order ID | order_id | |
| 2 | Order Item ID | order_item_id | |
| 3 | Product Title/Description | product_name | |
| 4 | FSN | platform_product_id | |
| 5 | SKU | sku | **PRIMARY MATCH KEY** |
| 6 | HSN Code | hsn_code | For GST module |
| 7 | Event Type | event_type | Sale / Return / Cancellation |
| 8 | Event Sub Type | event_sub_type | Granular status |
| 9 | Order Type | order_type | |
| 10 | Fulfilment Type | fulfilment_type | |
| 11 | Order Date | order_date | |
| 12 | Order Approval Date | approval_date | |
| 13 | Item Quantity | quantity | |
| 16 | Price before discount | mrp | |
| 17 | Total Discount | discount | |
| 18 | Seller Share | seller_revenue | **Net amount to seller** |
| 20 | Price after discount | sale_price | |
| 21 | Shipping Charges | shipping_charges | |
| 22 | Final Invoice Amount | invoice_amount | |
| 23 | Type of tax | tax_type | |
| 24 | Taxable Value | taxable_value | |
| 31 | IGST Rate | igst_rate | % |
| 32 | IGST Amount | igst_amount | ₹ |
| 33 | CGST Rate | cgst_rate | % |
| 34 | CGST Amount | cgst_amount | ₹ |
| 35 | SGST Rate (or UTGST) | sgst_rate | % |
| 36 | SGST Amount (or UTGST) | sgst_amount | ₹ |
| 37 | TCS IGST Rate | tcs_igst_rate | |
| 38 | TCS IGST Amount | tcs_igst_amount | |
| 39 | TCS CGST Rate | tcs_cgst_rate | |
| 40 | TCS CGST Amount | tcs_cgst_amount | |
| 41 | TCS SGST Rate | tcs_sgst_rate | |
| 42 | TCS SGST Amount | tcs_sgst_amount | |
| 43 | Total TCS Deducted | tcs_total | |
| 44 | Buyer Invoice ID | invoice_id | |
| 45 | Buyer Invoice Date | invoice_date | |
| 46 | Buyer Invoice Amount | buyer_invoice_amount | |
| 47 | Customer's Billing Pincode | billing_pincode | |
| 48 | Customer's Billing State | billing_state | |
| 49 | Customer's Delivery Pincode | delivery_pincode | |
| 50 | Customer's Delivery State | delivery_state | |
| 51 | Usual Price | usual_price | |
| 52 | Is Shopsy Order? | is_shopsy | Boolean |
| 53 | TDS Rate | tds_rate | |
| 54 | TDS Amount | tds_amount | |
| 55 | IRN | irn | Invoice Reference Number |
| 56 | Business Name | business_name | |
| 57 | Business GST Number | business_gstin | |

**Transaction classification logic:**
```
Event Type = 'Sale' OR Event Sub Type indicates delivery → transaction_type = 'sale'
Event Type = 'Return' → transaction_type = 'return'
Event Type = 'Cancellation' → SKIP
```

---

**Sheet: "Cash Back Report"** — 32 columns

| Key columns | Notes |
|---|---|
| Order ID, Order Item ID | Links back to main orders |
| Document Type | Credit Note / Debit Note |
| Document Sub Type | Specific reason |
| Credit Note ID / Debit Note ID | Reference |
| Invoice Amount | Adjusted amount |
| IGST/CGST/SGST amounts | GST on adjustment |
| Total TCS Deducted | |

---

## Platform Column Fingerprints (for auto-detection)

```java
// FlipkartFulfillmentDetector — matches if these columns exist
REQUIRED: ["order_item_id", "sku", "fsn", "order_item_status"]

// FlipkartSalesDetector — matches if these columns exist  
REQUIRED: ["Seller GSTIN", "FSN", "SKU", "Event Type", "Seller Share"]

// FlipkartCashbackDetector
REQUIRED: ["Credit Note ID/ Debit Note ID", "Document Type"]
```

---

## Pending Schemas

| Platform | Status |
|---|---|
| Amazon | ⏳ Files being processed by Rizwan |
| Meesho | ⏳ To be provided |

**Amazon known columns (from API docs):**
`amazon-order-id`, `sku`, `product-name`, `quantity-purchased`, `purchase-date`, `order-status`, `item-price`, `ASIN`

---

## Amazon Report Schema (confirmed from real file)

**Format:** TSV (.txt extension, tab-separated) — 35 columns
**Detection:** Tab-delimited, first column = `amazon-order-id`

| # | Column Name | Our Field | Notes |
|---|---|---|---|
| 00 | amazon-order-id | order_id | Platform order ID |
| 01 | merchant-order-id | merchant_order_id | Seller's own reference |
| 02 | purchase-date | order_date | When order placed |
| 03 | last-updated-date | last_updated_date | Last status change |
| 04 | order-status | status | **Key field** — see statuses below |
| 05 | fulfillment-channel | fulfillment_channel | AFN (FBA) / MFN (self-ship) |
| 06 | sales-channel | sales_channel | Amazon.in etc. |
| 07 | order-channel | order_channel | |
| 08 | url | url | Product URL |
| 09 | ship-service-level | ship_service_level | Standard / Expedited |
| 10 | product-name | product_name | |
| 11 | sku | sku | **PRIMARY MATCH KEY** |
| 12 | asin | platform_product_id | Amazon Standard ID |
| 13 | item-status | item_status | Shipped / Cancelled / Pending |
| 14 | quantity | quantity | Units in this line |
| 15 | currency | currency | INR |
| 16 | item-price | sale_price | Total price for quantity |
| 17 | item-tax | item_tax | |
| 18 | shipping-price | shipping_price | |
| 19 | shipping-tax | shipping_tax | |
| 20 | gift-wrap-price | gift_wrap_price | |
| 21 | gift-wrap-tax | gift_wrap_tax | |
| 22 | item-promotion-discount | promotion_discount | |
| 23 | ship-promotion-discount | ship_discount | |
| 24 | ship-city | ship_city | |
| 25 | ship-state | ship_state | |
| 26 | ship-postal-code | ship_pincode | |
| 27 | ship-country | ship_country | |
| 28 | promotion-ids | promotion_ids | |
| 29 | is-business-order | is_business_order | B2B flag |
| 30 | purchase-order-number | purchase_order_number | B2B PO number |
| 31 | price-designation | price_designation | |
| 32 | fulfilled-by | fulfilled_by | Amazon / Seller |
| 33 | is-iba | is_iba | |
| 34 | order-item-id | order_item_id | Unique per line |

**Transaction classification logic:**
```
order-status = 'Shipped'   → transaction_type = 'sale', quantity = -quantity
order-status = 'Cancelled' → SKIP (no inventory impact)
order-status = 'Pending'   → SKIP (not confirmed yet)
order-status = 'Returned'  → transaction_type = 'return', quantity = +quantity

item-status = 'Shipped'    → same as above (use either column, prefer order-status)
```

**Important Amazon-specific notes:**
- Amazon report is TSV not CSV — delimiter is `\t` not `,`
- File extension is `.txt` not `.csv` — format detection must sniff delimiter, not trust extension
- `item-price` is the TOTAL price for the quantity (not unit price) — divide by quantity for unit price
- Returns appear as separate rows with `order-status = 'Returned'` — NOT in the same file as sales in all report types; seller may need to download the returns report separately
- `fulfillment-channel`: AFN = Fulfilled by Amazon (FBA), MFN = Merchant Fulfilled

**Platform fingerprint for auto-detection:**
```java
// AmazonOrderDetector — tab-separated + these columns present
DELIMITER: '\t'
REQUIRED: ["amazon-order-id", "sku", "asin", "item-status", "purchase-date"]
```
