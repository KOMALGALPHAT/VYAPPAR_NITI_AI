import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Store, Truck } from 'lucide-react';
import { formatINR, round2 } from '../../lib/pricingEngine';
import type { Order, OrderStatus, PaymentStatus, ProductWithPricing } from '../../types';
import { CelebrationPopup, type ShopkeeperDeliveredPopupData } from '../CelebrationPopup';

interface OrdersViewProps {
  orders: Order[];
  products: ProductWithPricing[];
  onUpdateOrderStatus: (order: Order, nextStatus: OrderStatus, nextPay?: PaymentStatus) => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Naya Order',
  confirmed: 'Confirmed',
  packing: 'Packing Chal Rahi Hai',
  ready: 'Pickup / Delivery Ready',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const ORDER_STATUS_STEPS: OrderStatus[] = ['new', 'confirmed', 'packing', 'ready', 'delivered', 'cancelled'];

export function OrdersView({ orders, products, onUpdateOrderStatus, onNotify }: OrdersViewProps) {
  const [fulfillmentFilter, setFulfillmentFilter] = useState<'all' | 'delivery' | 'pickup'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deliveryCelebration, setDeliveryCelebration] = useState<ShopkeeperDeliveredPopupData | null>(null);

  const costMap = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      if (p.pricing?.purchasePrice) map.set(p.id, p.pricing.purchasePrice);
    });
    return map;
  }, [products]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (fulfillmentFilter !== 'all' && o.fulfillmentType !== fulfillmentFilter) return false;
      if (statusFilter === 'active' && (o.status === 'delivered' || o.status === 'cancelled')) return false;
      if (statusFilter === 'delivered' && o.status !== 'delivered') return false;
      if (statusFilter === 'cancelled' && o.status !== 'cancelled') return false;
      return true;
    });
  }, [orders, fulfillmentFilter, statusFilter]);

  async function handleStatusChange(order: Order, nextStatus: OrderStatus) {
    setUpdatingId(order.id);
    try {
      const wasAlreadyDelivered = order.status === 'delivered';
      const nextPay = nextStatus === 'delivered' && order.paymentStatus === 'pending' ? 'paid' : order.paymentStatus;
      await onUpdateOrderStatus(order, nextStatus, nextPay);
      onNotify(`Order ${order.orderNumber} ab "${ORDER_STATUS_LABELS[nextStatus]}" mark ho gaya.`, 'success');

      if (nextStatus === 'delivered' && !wasAlreadyDelivered) {
        const estCost = order.items.reduce(
          (sum, it) => sum + (costMap.get(it.productId) ?? Math.round(it.unitPrice * 0.82)) * it.quantity,
          0
        );
        const estProfit = round2(Math.max(0, order.totalAmount - estCost));
        const deliveredCount = orders.filter((o) => o.status === 'delivered').length + 1;
        setDeliveryCelebration({
          variant: 'shopkeeper_delivered',
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          totalAmount: order.totalAmount,
          estimatedProfit: estProfit,
          fulfillmentType: order.fulfillmentType,
          deliveredTotalCount: deliveredCount,
        });
      }
    } catch {
      onNotify('Order status update nahi ho paya.', 'error');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Orders Manage Karein
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Home delivery aur store pickup orders ka status update karein aur har order ka estimated munafa dekhein.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          {(
            [
              { key: 'all', label: `Sabhi (${orders.length})` },
              { key: 'active', label: 'Active' },
              { key: 'delivered', label: 'Delivered' },
              { key: 'cancelled', label: 'Cancelled' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab.key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          {(
            [
              { key: 'all', label: 'Delivery + Pickup' },
              { key: 'delivery', label: 'Home Delivery' },
              { key: 'pickup', label: 'Store Pickup' },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFulfillmentFilter(f.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                fulfillmentFilter === f.key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <p className="text-sm font-semibold text-slate-900">Is filter mein koi order nahi hai.</p>
          <p className="text-xs text-slate-500 mt-1">Jab grahak Digital Dukaan se order karenge, yahan turant dikhai dega.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order, i) => {
            const estCost = order.items.reduce(
              (sum, it) => sum + (costMap.get(it.productId) ?? Math.round(it.unitPrice * 0.82)) * it.quantity,
              0
            );
            const estProfit = round2(Math.max(0, order.totalAmount - estCost));

            return (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(i * 0.04, 0.2) }}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-slate-900">{order.orderNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#0F766E] font-semibold">
                        {order.fulfillmentType === 'delivery' ? (
                          <>
                            <Truck className="w-3.5 h-3.5" /> Home Delivery
                          </>
                        ) : (
                          <>
                            <Store className="w-3.5 h-3.5" /> Store Pickup
                          </>
                        )}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {order.paymentMethod === 'simulated_upi'
                          ? 'Simulated Online UPI (Demo)'
                          : order.paymentMethod === 'store_payment'
                          ? 'Dukaan par Cash/UPI'
                          : 'Cash on Delivery'}
                      </span>
                      {order.isDemoOrder && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 font-semibold">Demo Order</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900">
                      {order.customerName}{' '}
                      <span className="text-sm font-normal text-slate-500 font-mono">({order.customerPhone})</span>
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">{order.deliveryAddress}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="text-left lg:text-right">
                      <p className="text-xs text-slate-500">Bill Total / Est. Munafa</p>
                      <p className="font-mono tabular-nums text-base font-bold text-slate-900">
                        {formatINR(order.totalAmount)}{' '}
                        <span className="text-xs font-semibold text-emerald-700">(+{formatINR(estProfit)})</span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Payment: {order.paymentStatus === 'paid' ? 'Paid' : order.paymentStatus === 'simulated_paid' ? 'Simulated Paid' : 'Pending'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.status !== 'delivered' && order.status !== 'cancelled' && (
                        <button
                          type="button"
                          disabled={updatingId === order.id}
                          onClick={() => handleStatusChange(order, 'delivered')}
                          className="px-3 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#0F766E] to-[#0D9488] hover:from-[#0D655E] hover:to-[#0F766E] rounded-lg inline-flex items-center gap-1 transition-all whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Delivered
                        </button>
                      )}

                      <select
                        aria-label={`Order ${order.orderNumber} status`}
                        disabled={updatingId === order.id}
                        value={order.status}
                        onChange={(e) => handleStatusChange(order, e.target.value as OrderStatus)}
                        className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-900 cursor-pointer"
                      >
                        {ORDER_STATUS_STEPS.map((st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                  {order.items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 text-slate-700">
                      <span className="truncate pr-2">
                        {it.name} × <strong className="font-mono">{it.quantity}</strong>
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                        {formatINR(it.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
                {order.offerCode && (
                  <p className="mt-2.5 text-xs text-[#0F766E] font-medium">
                    Offer Applied: <span className="font-mono font-bold">{order.offerCode}</span> (−{formatINR(order.discountAmount)})
                  </p>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Center-Screen Shopkeeper Delivery Celebration Popup */}
      <CelebrationPopup
        data={deliveryCelebration}
        onClose={() => setDeliveryCelebration(null)}
      />
    </div>
  );
}
