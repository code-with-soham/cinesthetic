import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { openCheckout } from '../services/razorpay.js';

const order = { key: 'rzp_test_example', orderId: 'order_example', amount: 15450, currency: 'INR' };
const booking = { eventTitle: 'Ramayana' };
const user = { fullName: 'Customer', email: 'customer@example.org' };

function mockCheckout(onOpen) {
  globalThis.window = {
    Razorpay: class {
      constructor(options) { this.options = options; }
      open() { onOpen(this.options); }
    },
  };
}

afterEach(() => { delete globalThis.window; });

test('test checkout hides UPI while preserving other methods and the gateway proof', async () => {
  const proof = { razorpay_order_id: order.orderId, razorpay_payment_id: 'pay_example', razorpay_signature: 'example' };
  mockCheckout(options => {
    assert.deepEqual(options.config.display.hide, [{ method: 'upi' }]);
    assert.equal(options.config.display.preferences.show_default_blocks, true);
    assert.match(options.description, /Test payment/);
    assert.equal(options.order_id, order.orderId);
    assert.equal(options.amount, 15450);
    assert.equal(options.currency, 'INR');
    options.handler(proof);
  });
  assert.deepEqual(await openCheckout(order, user, booking), proof);
});

test('closing checkout does not produce payment proof', async () => {
  mockCheckout(options => options.modal.ondismiss());
  await assert.rejects(openCheckout(order, user, booking), /Checkout closed/);
});
