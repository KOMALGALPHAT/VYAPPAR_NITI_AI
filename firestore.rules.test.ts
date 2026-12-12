/**
 * Phase 0 Security Test Specification for VyapaarNiti AI Firestore Rules.
 * Verifies the "Dirty Dozen" adversarial payloads against the Eight Pillars.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'anonymous' | 'unverified_admin_spoof' | 'customer_a' | 'customer_b' | 'admin';
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unverified Admin Email Spoof',
    collection: 'pricingRecords/prod_basmati',
    operation: 'get',
    actor: 'unverified_admin_spoof',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isAdmin() requires request.auth.token.email_verified == true',
  },
  {
    id: 2,
    name: 'Customer Reading Confidential Purchase Cost',
    collection: 'pricingRecords/prod_basmati',
    operation: 'get',
    actor: 'customer_a',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'pricingRecords strictly restricted to isAdmin()',
  },
  {
    id: 3,
    name: 'Shadow Ghost Field Injection on Product',
    collection: 'products/prod_shadow',
    operation: 'create',
    actor: 'admin',
    payload: { name: 'Atta', ghostField: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidProduct() enforces keys().hasAll(...) && keys().hasOnly(...)',
  },
  {
    id: 4,
    name: 'Document ID Poisoning',
    collection: 'products/' + 'a'.repeat(180),
    operation: 'create',
    actor: 'admin',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(productId) restricts length <= 128 and regex ^[a-zA-Z0-9_\\-]+$',
  },
  {
    id: 5,
    name: 'Customer Tampering Product Selling Price',
    collection: 'products/prod_basmati',
    operation: 'update',
    actor: 'customer_a',
    payload: { sellingPrice: 1 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'Action-based affectedKeys().hasOnly() blocks sellingPrice for non-admins',
  },
  {
    id: 6,
    name: 'Customer Inflating Views Count',
    collection: 'products/prod_basmati',
    operation: 'update',
    actor: 'customer_a',
    payload: { viewsCount: 9999 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().viewsCount == existing().viewsCount + 1',
  },
  {
    id: 7,
    name: 'Cross-Customer PII Read on Order',
    collection: 'orders/ord_customer_b',
    operation: 'get',
    actor: 'customer_a',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'existing().customerUid == request.auth.uid || isAdmin()',
  },
  {
    id: 8,
    name: 'Unfiltered Order List Scraping',
    collection: 'orders',
    operation: 'list',
    actor: 'customer_a',
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'allow list enforces resource.data.customerUid == request.auth.uid || isAdmin()',
  },
  {
    id: 9,
    name: 'Order Identity Spoofing',
    collection: 'orders/ord_spoof',
    operation: 'create',
    actor: 'customer_a',
    payload: { customerUid: 'customer_b_uid', status: 'new' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().customerUid == request.auth.uid',
  },
  {
    id: 10,
    name: 'Order Status Shortcutting & Terminal Lock Bypass',
    collection: 'orders/ord_customer_a',
    operation: 'update',
    actor: 'customer_a',
    payload: { status: 'delivered' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'Customer update restricted to existing().status == "new" -> incoming().status == "cancelled"',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery',
    collection: 'demandEvents/evt_1',
    operation: 'create',
    actor: 'customer_a',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == request.time',
  },
  {
    id: 12,
    name: 'Empty / Oversized Cart Items Array Poisoning',
    collection: 'orders/ord_poison',
    operation: 'create',
    actor: 'customer_a',
    payload: { items: [], customerName: 'X'.repeat(250) },
    expectedResult: 'PERMISSION_DENIED',
    enforcedBy: 'isValidOrder() requires items.size() >= 1 && items.size() <= 30 && customerName.size() <= 100',
  },
];
