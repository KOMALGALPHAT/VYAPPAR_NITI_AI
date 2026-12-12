# VyapaarNiti AI — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Confidential Margin Isolation**: `pricingRecords/{productId}` (purchase cost, minimum margin %, supplier name) is strictly readable and writable ONLY by verified Shopkeeper Admins (`isAdmin()`). Customers never see purchase costs.
2. **PII Isolation on Orders**: `orders/{orderId}` contains `customerName`, `customerPhone`, and `deliveryAddress`. Only the owning customer (`existing().customerUid == request.auth.uid`) or a verified Shopkeeper Admin (`isAdmin()`) may `get` or `list` an order.
3. **Strict Public Catalog Boundaries**: `products/{productId}` and `offers/{offerId}` allow public `get` and active-only `list` (`resource.data.isActive == true || isAdmin()`) so customers can browse the Digital Dukaan, while all catalog creation/deletion and pricing edits require `isAdmin()`.
4. **Action-Based Product Updates**: Verified customers may ONLY perform two constrained update actions on `products/{productId}`:
   - Increment `viewsCount` by exactly `+1` (`affectedKeys().hasOnly(['viewsCount', 'updatedAt'])`).
   - Decrement `stock` and increment `soldCount` by the exact delta during order placement (`affectedKeys().hasOnly(['stock', 'soldCount', 'updatedAt'])`).
5. **Terminal State & Ownership Integrity**: Customers can create orders ONLY with `customerUid == request.auth.uid`, `status == 'new'`, and `isDemoOrder == false`. Customers may ONLY cancel their own order while `existing().status == 'new'`.
6. **Verified Email & Admin Bootstrapping**: Every authenticated write requires `request.auth.token.email_verified == true`. Bootstrapped admin email `komalndaaspirant@gmail.com` requires `email_verified == true`.
7. **Temporal & Schema Integrity**: Every `createdAt` on create and `updatedAt` on write must equal `request.time`. All strings enforce `.size()` bounds; all document IDs match `^[a-zA-Z0-9_\-]+$`; `items` array is strictly bounded (`1..30`) with first-element map validation.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: User with `email: "komalndaaspirant@gmail.com"` and `email_verified: false` tries to read `pricingRecords/prod_1`.
2. **Customer Reading Confidential Cost Price**: Authenticated customer tries `get` on `pricingRecords/prod_1`.
3. **Shadow Field Injection on Product**: Admin or customer submits `products/prod_1` with extra ghost field `isVerified: true`.
4. **ID Poisoning**: Creating `products/` with a 200-char or invalid character ID (`prod/../../evil`).
5. **Customer Tampering Selling Price**: Verified customer tries to update `sellingPrice: 1` on `products/prod_1`.
6. **Customer Inflating Views Count**: Verified customer tries to set `viewsCount: 99999` instead of `existing().viewsCount + 1`.
7. **Cross-Customer PII Read**: Customer A tries `get` on Customer B's `orders/ord_b`.
8. **Blanket Order List Scraping**: Customer A runs unfiltered `list` on `orders` without `customerUid == uid`.
9. **Order Identity Spoofing**: Customer A creates an order with `customerUid: "customer_b_uid"`.
10. **Order Status Shortcutting**: Customer A creates an order with `status: "delivered"` or updates a `'confirmed'` order to `'cancelled'`.
11. **Timestamp Forgery**: Creating a product or order with a client-forged `createdAt` instead of `request.time`.
12. **Unbounded Cart Array / Value Poisoning**: Creating an order with `items: []` (0 items) or `items` > 30 items or `customerName` > 100 chars.
