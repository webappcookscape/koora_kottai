const config = require('../config/env');
const { generatePaymentReference, roundMoney } = require('../utils/helpers');

/**
 * Payment Service Abstraction
 * Currently runs in DEMO mode.
 * To integrate Razorpay later, add createOrder/verifyPayment implementations
 * under mode === 'RAZORPAY' without rewriting booking controllers.
 */
function getPaymentMode() {
  return config.paymentMode === 'RAZORPAY' ? 'RAZORPAY' : 'DEMO';
}

async function initiatePayment({ booking, amount, paymentMethod = 'DEMO_CARD' }) {
  const mode = getPaymentMode();
  const paymentReference = generatePaymentReference(mode);

  if (mode === 'RAZORPAY') {
    throw new Error('Razorpay gateway is not yet configured. Set PAYMENT_MODE=DEMO for demo payments.');
  }

  return {
    paymentReference,
    gatewayOrderId: `DEMO_ORDER_${Date.now()}`,
    mode: 'DEMO',
    amount: roundMoney(amount),
    currency: 'INR',
    paymentMethod,
    status: 'PENDING',
    metadata: {
      demo: true,
      bookingReference: booking.reference,
      notice: 'DEMO PAYMENT MODE - No real money was charged.',
    },
  };
}

async function processDemoOutcome({ payment, outcome, paymentMethod }) {
  const normalized = String(outcome || '').toUpperCase();

  if (normalized === 'SUCCESS') {
    return {
      status: 'SUCCESSFUL',
      gatewayPaymentId: `DEMO_PAY_${Date.now()}`,
      paymentMethod: paymentMethod || payment.paymentMethod || 'DEMO_CARD',
      failureReason: '',
      paidAt: new Date(),
      bookingStatus: 'CONFIRMED',
      bookingPaymentStatus: 'SUCCESSFUL',
    };
  }

  if (normalized === 'FAILED') {
    return {
      status: 'FAILED',
      gatewayPaymentId: null,
      paymentMethod: paymentMethod || payment.paymentMethod || 'DEMO_CARD',
      failureReason: 'Simulated payment failure (Demo Mode).',
      paidAt: null,
      bookingStatus: 'PENDING_PAYMENT',
      bookingPaymentStatus: 'FAILED',
    };
  }

  // CANCELLED
  return {
    status: 'CANCELLED',
    gatewayPaymentId: null,
    paymentMethod: paymentMethod || payment.paymentMethod || 'DEMO_CARD',
    failureReason: 'Payment cancelled by customer (Demo Mode).',
    paidAt: null,
    bookingStatus: 'PENDING_PAYMENT',
    bookingPaymentStatus: 'CANCELLED',
  };
}

module.exports = {
  getPaymentMode,
  initiatePayment,
  processDemoOutcome,
};
