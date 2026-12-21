import { describe, it, expect, afterEach, vi } from 'vitest';
import { screen, fireEvent, render, waitFor } from '@testing-library/react';
import { StripeCheckoutModal } from './StripeCheckoutModal';
import { AllProviders } from '../test/test-utils';
import { useCart } from '../context/CartContext';
import { ACCESSORY_PRODUCTS } from '../catalog';
import { signInMockUser } from '../test/authClientMock';

function CheckoutTestHost() {
  const { addStandardItem, openCheckoutModal } = useCart();
  return (
    <div>
      <button
        onClick={() => {
          const { sku, name } = ACCESSORY_PRODUCTS.copperMicroLeds;
          addStandardItem({ type: 'hardware', sku, name });
          openCheckoutModal();
        }}
      >
        Start Checkout
      </button>
      <StripeCheckoutModal />
    </div>
  );
}

function renderCheckout() {
  signInMockUser();
  render(
    <AllProviders>
      <CheckoutTestHost />
    </AllProviders>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Start Checkout' }));
}

describe('StripeCheckoutModal', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('opens as a labeled demo checkout without card fields', () => {
    renderCheckout();

    expect(screen.getByRole('dialog', { name: /Demo \/ Simulated Checkout/ })).toBeInTheDocument();
    expect(screen.getByText(/No real charge/)).toBeInTheDocument();
    expect(screen.getByText(/do not ask for credit card numbers/i)).toBeInTheDocument();

    // Signed-in shoppers get name/email prefilled from the account.
    expect(screen.getByLabelText('Full Name')).toHaveValue('Test Collector');
    expect(screen.getByLabelText('Email Address (Order Tracking)')).toHaveValue('collector@example.test');
    for (const label of ['Phone Number', 'Street Address', 'City', 'State', 'ZIP Code']) {
      expect(screen.getByLabelText(label)).toHaveValue('');
    }

    expect(screen.queryByLabelText('Card Number')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Expires (MM/YY)')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('CVC')).not.toBeInTheDocument();
    expect(screen.queryByText(/TLS 1\.3/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Stripe Embedded Checkout/)).not.toBeInTheDocument();
  });

  it('asks for the missing shipping details instead of placing a demo order', () => {
    renderCheckout();

    fireEvent.click(screen.getByRole('button', { name: /Place demo order/ }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please add your street address, city, state, ZIP code.'
    );
    expect(screen.getByRole('dialog', { name: /Demo \/ Simulated Checkout/ })).toBeInTheDocument();
  });

  it('asks for no address on studio pickup, and places a demo order without card fields', async () => {
    renderCheckout();
    fireEvent.change(screen.getByLabelText('Street Address'), { target: { value: '1 Typed Before Switching' } });

    fireEvent.click(screen.getByRole('radio', { name: /Studio pickup · Los Angeles, CA/ }));

    for (const label of ['Street Address', 'City', 'State', 'ZIP Code']) {
      expect(screen.queryByLabelText(label)).not.toBeInTheDocument();
    }
    expect(screen.getByText(/No address needed/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Place demo order/ }));
    // Name/email already filled from the signed-in account; pickup needs no address or card.
    await waitFor(
      () => {
        expect(screen.queryByRole('dialog', { name: /Demo \/ Simulated Checkout/ })).not.toBeInTheDocument();
      },
      { timeout: 5000 }
    );
  });

  it('asks for the address again on courier and nationwide shipping', () => {
    renderCheckout();
    fireEvent.click(screen.getByRole('radio', { name: /Studio pickup/ }));
    fireEvent.click(screen.getByRole('radio', { name: /Nationwide shipping/ }));
    expect(screen.getByLabelText('Street Address')).toBeInTheDocument();
    expect(screen.getByLabelText('ZIP Code')).toBeInTheDocument();
  });
});
