/**
 * Stripe Utility Functions
 * Handles Stripe customer, payment method, and payment intent operations
 */

import Stripe from 'stripe';

// Initialize Stripe with secret key (server-side only)
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia',
});

export interface CreateCustomerResult {
  success: boolean;
  customerId?: string;
  error?: string;
}

export interface PaymentIntentResult {
  success: boolean;
  paymentIntentId?: string;
  clientSecret?: string;
  error?: string;
}

/**
 * Create a Stripe customer for a user
 */
export async function createStripeCustomer(
  userId: string,
  email: string,
  name: string
): Promise<CreateCustomerResult> {
  try {
    const customer = await stripe.customers.create({
      email,
      name,
      metadata: {
        userId
      }
    });

    return {
      success: true,
      customerId: customer.id
    };
  } catch (error: any) {
    console.error('Error creating Stripe customer:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Attach a payment method to a customer
 */
export async function attachPaymentMethod(
  customerId: string,
  paymentMethodId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await stripe.paymentMethods.attach(paymentMethodId, {
      customer: customerId,
    });

    // Set as default payment method
    await stripe.customers.update(customerId, {
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });

    return { success: true };
  } catch (error: any) {
    console.error('Error attaching payment method:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Create a payment intent for pre-authorization
 * Uses manual capture to authorize first, then capture later
 */
export async function createPaymentIntent(
  amount: number, // Amount in cents
  customerId: string,
  metadata: {
    callSessionId: string;
    creatorId: string;
    fanId: string;
    sessionType: string;
  }
): Promise<PaymentIntentResult> {
  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: 'usd',
      customer: customerId,
      capture_method: 'manual', // Pre-authorize, capture later
      metadata,
      description: `Call with creator - Max ${Math.ceil(amount / 100)} USD authorized`,
    });

    return {
      success: true,
      paymentIntentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret!
    };
  } catch (error: any) {
    console.error('Error creating payment intent:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Capture a payment intent with the final amount
 * If finalAmount < authorized amount, only captures what's needed
 */
export async function capturePaymentIntent(
  paymentIntentId: string,
  finalAmount: number // Amount in cents
): Promise<{ success: boolean; chargeId?: string; error?: string }> {
  try {
    const paymentIntent = await stripe.paymentIntents.capture(paymentIntentId, {
      amount_to_capture: finalAmount
    });

    const chargeId = paymentIntent.charges.data[0]?.id;

    return {
      success: true,
      chargeId
    };
  } catch (error: any) {
    console.error('Error capturing payment intent:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Cancel a payment intent (if call is cancelled before starting)
 */
export async function cancelPaymentIntent(
  paymentIntentId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await stripe.paymentIntents.cancel(paymentIntentId);
    return { success: true };
  } catch (error: any) {
    console.error('Error cancelling payment intent:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Issue a refund for a charge
 */
export async function refundCharge(
  chargeId: string,
  amount?: number // Optional partial refund amount in cents
): Promise<{ success: boolean; refundId?: string; error?: string }> {
  try {
    const refund = await stripe.refunds.create({
      charge: chargeId,
      ...(amount && { amount })
    });

    return {
      success: true,
      refundId: refund.id
    };
  } catch (error: any) {
    console.error('Error creating refund:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get payment method details
 */
export async function getPaymentMethod(
  paymentMethodId: string
): Promise<{ success: boolean; paymentMethod?: Stripe.PaymentMethod; error?: string }> {
  try {
    const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);
    return {
      success: true,
      paymentMethod
    };
  } catch (error: any) {
    console.error('Error retrieving payment method:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

export default stripe;

