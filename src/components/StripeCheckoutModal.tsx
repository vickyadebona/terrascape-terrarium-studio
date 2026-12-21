import React, { useState } from 'react';
import {
  X,
  Lock,
  ShieldCheck,
  CheckCircle2,
  Info,
  FlaskConical,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatCentsExact } from '../catalog/money';
import { TAX_RATE_LABEL } from '../catalog/delivery';
import { createStripeOrder, quoteOrder } from '../utils/stripeCheckoutEngine';
import { DeliveryOptionPicker } from './DeliveryOptionPicker';
import { useDialogFocus } from '../hooks/useDialogFocus';

const INPUT_CLASS =
  'w-full px-3 py-2 rounded-xl bg-white border border-[rgba(24,57,43,0.18)] text-[#18392b] text-xs outline-none focus-visible:border-[#18392b] focus-visible:ring-2 focus-visible:ring-[#18392b]/30';

export const StripeCheckoutModal: React.FC = () => {
  const { items, isCheckoutModalOpen, closeCheckoutModal, saveOrder, shippingOption, setShippingOption } =
    useCart();
  const { user } = useAuth();

  // Customer & Shipping Form State
  const [fullName, setFullName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');

  React.useEffect(() => {
    if (user) {
      setFullName(user.name);
      setEmail(user.email);
    }
  }, [user]);
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zip, setZip] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  // Processing & Simulation State
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Escape can't close the modal while a payment is processing (the close button is disabled then too).
  const dialogRef = useDialogFocus(isCheckoutModalOpen, () => {
    if (!isProcessing) closeCheckoutModal();
  });

  if (!isCheckoutModalOpen) return null;

  const quote = quoteOrder(items, shippingOption);
  const customBuildCount = items
    .filter((item) => item.type === 'custom_blueprint')
    .reduce((sum, item) => sum + item.quantity, 0);
  const total = formatCentsExact(quote.totalCents);
  const canPay = quote.valid && !isProcessing;
  // Pickup orders are collected from the studio, so they need no address.
  const isPickup = shippingOption === 'pickup';
  const checkoutProblem = !quote.valid
    ? items.length === 0
      ? 'Your greenhouse is empty. Add a design or an edition before checking out.'
      : `Some items in your greenhouse are no longer available (${quote.unknownSkus.join(', ')}). Remove them to continue.`
    : paymentError;

  // Returns what the shopper still has to fill in before we can place the demo order.
  const missingDetails = (): string[] => {
    const missing: string[] = [];
    if (!fullName.trim()) missing.push('full name');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) missing.push('email address');
    if (!isPickup) {
      if (!street.trim()) missing.push('street address');
      if (!city.trim()) missing.push('city');
      if (!state.trim()) missing.push('state');
      if (!/^\d{5}(-\d{4})?$/.test(zip.trim())) missing.push('ZIP code');
    }
    return missing;
  };

  const handlePlaceDemoOrder = () => {
    if (!quote.valid) return;
    const missing = missingDetails();
    if (missing.length > 0) {
      setPaymentError(`Please add your ${missing.join(', ')}.`);
      return;
    }
    setPaymentError(null);
    setIsProcessing(true);
    setProcessingStatus('Starting demo checkout…');

    setTimeout(() => {
      setProcessingStatus('Validating blueprint bill-of-materials…');
    }, 500);

    setTimeout(() => {
      setProcessingStatus('Recording simulated order (no charge)…');
    }, 1100);

    setTimeout(() => {
      setProcessingStatus('Queuing demo build with the studio tracker…');
    }, 1700);

    setTimeout(() => {
      try {
        const { order } = createStripeOrder({
          items,
          customer: { name: fullName, email, phone },
          shipping: {
            // Anything typed before switching to pickup stays off the order.
            street: isPickup ? '' : street,
            city: isPickup ? '' : city,
            state: isPickup ? '' : state,
            zip: isPickup ? '' : zip,
            shippingOption,
            deliveryNotes,
          },
          paymentMethod: {
            brand: 'Demo',
            last4: 'DEMO',
          },
        });
        saveOrder(order);
      } catch (err) {
        setPaymentError(err instanceof Error ? err.message : 'Demo order could not be completed.');
      } finally {
        setIsProcessing(false);
      }
    }, 2300);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#18392b]/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      ref={dialogRef}
      tabIndex={-1}
    >
      <div className="bg-[#f8f5ee] border border-[rgba(24,57,43,0.16)] rounded-2xl max-w-3xl w-full max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl text-[#18392b]">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[rgba(24,57,43,0.14)] bg-[#f0ede3] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[rgba(184,194,161,0.35)] border border-[rgba(24,57,43,0.16)] flex items-center justify-center text-[#18392b]">
              <FlaskConical className="w-4 h-4" />
            </div>
            <div>
              <h2 id="checkout-modal-title" className="text-base sm:text-lg font-serif font-normal text-[#18392b] flex items-center gap-2 flex-wrap">
                Demo / Simulated Checkout
                <span className="text-xs font-mono font-normal px-2 py-0.5 rounded-full bg-[rgba(184,194,161,0.3)] text-[#18392b] border border-[rgba(24,57,43,0.18)]">
                  No real charge
                </span>
              </h2>
              <p className="text-xs text-[#546358]">
                Practice order flow only — no payment is collected or processed
              </p>
            </div>
          </div>
          <button
            onClick={closeCheckoutModal}
            disabled={isProcessing}
            aria-label="Close checkout"
            className="p-2 rounded-xl text-[#546358] hover:text-[#18392b] hover:bg-[rgba(24,57,43,0.06)] transition cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs sm:text-sm">
          <div
            role="note"
            className="rounded-xl border border-[rgba(24,57,43,0.18)] bg-[rgba(184,194,161,0.22)] px-4 py-3 flex gap-3 text-xs text-[#18392b]"
          >
            <ShieldCheck className="w-4 h-4 text-[#657a4e] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">This is a simulated checkout for the TerraScape prototype.</p>
              <p className="text-[#546358]">
                We do not ask for credit card numbers, and nothing is charged. Tracking codes and
                receipt details on the order tracker are demo data only.
              </p>
            </div>
          </div>

          {/* One delivery choice for the whole order, shared with the cart */}
          <DeliveryOptionPicker
            name="checkout-delivery"
            value={shippingOption}
            onChange={setShippingOption}
            customBuildCount={customBuildCount}
          />

          {/* Customer & Address Form */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#546358] font-sans">
                {isPickup ? 'Your Details' : <>Customer &amp; Shipping Address</>}
              </label>
              {user && (
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[rgba(184,194,161,0.3)] text-[#18392b] border border-[rgba(24,57,43,0.16)] flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-[#657a4e]" />
                  <span>Signed in as {user.email}</span>
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="checkout-name" className="text-[11px] text-[#546358] block mb-1">Full Name</label>
                <input
                  id="checkout-name"
                  autoComplete="name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="checkout-email" className="text-[11px] text-[#546358] block mb-1">Email Address (Order Tracking)</label>
                <input
                  id="checkout-email"
                  autoComplete="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className={`grid grid-cols-1 gap-3 ${isPickup ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
              {!isPickup && (
                <div className="sm:col-span-2">
                  <label htmlFor="checkout-street" className="text-[11px] text-[#546358] block mb-1">Street Address</label>
                  <input
                    id="checkout-street"
                    autoComplete="street-address"
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              )}
              <div>
                <label htmlFor="checkout-phone" className="text-[11px] text-[#546358] block mb-1">Phone Number</label>
                <input
                  id="checkout-phone"
                  autoComplete="tel"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {!isPickup && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="checkout-city" className="text-[11px] text-[#546358] block mb-1">City</label>
                <input
                  id="checkout-city"
                  autoComplete="address-level2"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="checkout-state" className="text-[11px] text-[#546358] block mb-1">State</label>
                <input
                  id="checkout-state"
                  autoComplete="address-level1"
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="checkout-zip" className="text-[11px] text-[#546358] block mb-1">ZIP Code</label>
                <input
                  id="checkout-zip"
                  autoComplete="postal-code"
                  type="text"
                  value={zip}
                  onChange={(e) => setZip(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            )}

            {isPickup && (
              <p className="text-[11px] text-[#546358]">
                No address needed: you&apos;ll collect this order from our Los Angeles studio.
              </p>
            )}

            <div>
              <label htmlFor="checkout-notes" className="text-[11px] text-[#546358] block mb-1">
                {isPickup ? 'Workshop Assembly Notes' : 'Workshop Assembly Notes / Delivery Gate Codes'}
              </label>
              <input
                id="checkout-notes"
                type="text"
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
                placeholder={isPickup ? 'e.g. Please place taller fern on the right' : 'e.g. Please place taller fern on the right; call upon arrival'}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Itemized Order Breakdown */}
          <div className="bg-[#f0ede3] border border-[rgba(24,57,43,0.14)] rounded-xl p-4 space-y-2 text-xs">
            <div className="font-semibold text-[#18392b] pb-1 border-b border-[rgba(24,57,43,0.14)] flex justify-between">
              <span>Order Summary ({items.length} unique builds/items)</span>
              <span>Subtotal</span>
            </div>
            {items.map((i) => (
              <div key={i.id} className="flex justify-between text-[#546358]">
                <span className="truncate pr-2">
                  {i.quantity}x {i.name}
                </span>
                <span className="font-mono text-[#18392b] font-medium">
                  {formatCentsExact(i.unitPriceCents * i.quantity)}
                </span>
              </div>
            ))}
            <div className="border-t border-[rgba(24,57,43,0.14)] pt-2 space-y-1 text-[#546358]">
              {quote.assemblyCents > 0 && (
                <div className="flex justify-between">
                  <span>Studio assembly ({customBuildCount} {customBuildCount === 1 ? 'build' : 'builds'})</span>
                  <span className="font-mono text-[#18392b] font-medium">
                    {formatCentsExact(quote.assemblyCents)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="font-mono text-[#18392b] font-medium">
                  {quote.shippingCents === 0
                    ? 'Complimentary ($0)'
                    : formatCentsExact(quote.shippingCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Sales Tax (CA {TAX_RATE_LABEL})</span>
                <span className="font-mono text-[#18392b] font-medium">
                  {formatCentsExact(quote.taxCents)}
                </span>
              </div>
              <div className="border-t border-[rgba(24,57,43,0.14)] pt-2 flex justify-between text-base font-bold text-[#18392b] font-serif">
                <span>Demo total (not charged)</span>
                <span>{total} USD</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer / Submit Button */}
        <div className="px-5 py-4 bg-[#f0ede3] border-t border-[rgba(24,57,43,0.14)] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          {checkoutProblem ? (
            <p role="alert" className="text-xs font-semibold text-[#18392b]">
              {checkoutProblem}
            </p>
          ) : (
            <div className="flex items-center gap-2 text-xs text-[#546358]">
              <Info className="w-4 h-4 text-[#657a4e] shrink-0" />
              <span>
                Places a local demo order and opens the Live Assembly Tracker. No payment provider is contacted.
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handlePlaceDemoOrder}
            disabled={!canPay}
            className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[#18392b] hover:bg-[#11291f] text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 shadow-md"
          >
            {isProcessing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>{processingStatus}</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Place demo order · {total}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
