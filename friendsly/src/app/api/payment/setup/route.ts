import { NextRequest, NextResponse } from 'next/server';
import { sb } from '@/app/supabase';
import { createStripeCustomer, attachPaymentMethod, getPaymentMethod } from '@/lib/stripe';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, paymentMethodId, email, name } = body;

    if (!userId || !paymentMethodId || !email) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Check if user already has a Stripe customer
    const { data: existingPayment } = await sb
      .from('user_payment_methods')
      .select('stripe_customer_id')
      .eq('user_id', userId)
      .limit(1)
      .single();

    let customerId: string;

    if (existingPayment) {
      customerId = existingPayment.stripe_customer_id;
    } else {
      // Create new Stripe customer
      const customerResult = await createStripeCustomer(userId, email, name);
      if (!customerResult.success || !customerResult.customerId) {
        return NextResponse.json(
          { success: false, error: 'Failed to create Stripe customer' },
          { status: 500 }
        );
      }
      customerId = customerResult.customerId;
    }

    // Attach payment method to customer
    const attachResult = await attachPaymentMethod(customerId, paymentMethodId);
    if (!attachResult.success) {
      return NextResponse.json(
        { success: false, error: attachResult.error },
        { status: 500 }
      );
    }

    // Get payment method details
    const pmResult = await getPaymentMethod(paymentMethodId);
    if (!pmResult.success || !pmResult.paymentMethod) {
      return NextResponse.json(
        { success: false, error: 'Failed to retrieve payment method details' },
        { status: 500 }
      );
    }

    const card = pmResult.paymentMethod.card;

    // Save to database
    const { error: dbError } = await sb
      .from('user_payment_methods')
      .upsert({
        user_id: userId,
        stripe_customer_id: customerId,
        stripe_payment_method_id: paymentMethodId,
        card_brand: card?.brand,
        card_last4: card?.last4,
        card_exp_month: card?.exp_month,
        card_exp_year: card?.exp_year,
        is_default: true,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id,stripe_payment_method_id'
      });

    if (dbError) {
      console.error('Error saving payment method to database:', dbError);
      return NextResponse.json(
        { success: false, error: 'Failed to save payment method' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      customerId,
      paymentMethodId
    });

  } catch (error: any) {
    console.error('Error in payment setup:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

