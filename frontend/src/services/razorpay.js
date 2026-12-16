let scriptReady;

export async function loadCheckout() {
  if (window.Razorpay) return;
  if (!scriptReady) {
    scriptReady = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = resolve;
      script.onerror = () => {
        scriptReady = null;
        script.remove();
        reject(new Error('Razorpay Checkout could not load. Check your connection and retry.'));
      };
      document.head.appendChild(script);
    });
  }
  await scriptReady;
}

export function openCheckout(order, user, booking) {
  return new Promise((resolve, reject) => {
    const testMode = order.key.startsWith('rzp_test_');
    const checkout = new window.Razorpay({
      key: order.key,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: 'CINESTHETIC',
      description: testMode ? 'Test payment · ' + booking.eventTitle : booking.eventTitle,
      // Real UPI apps cannot settle a test QR. Keep the other enabled methods.
      ...(testMode && {
        config: {
          display: {
            hide: [{ method: 'upi' }],
            preferences: { show_default_blocks: true },
          },
        },
      }),
      prefill: { name: user.fullName, email: user.email, contact: user.phone || undefined },
      theme: { color: '#e54712' },
      handler: resolve,
      modal: {
        ondismiss() {
          reject(new Error('Checkout closed. Retry before your seats expire or go back to release them.'));
        },
      },
    });
    checkout.open();
  });
}
