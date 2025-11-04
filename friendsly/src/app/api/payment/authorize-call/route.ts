import { NextRequest, NextResponse } from 'next/server';
import { sb } from '@/app/supabase';
import { createPaymentIntent, createStripeCustomer } from '@/lib/stripe';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { fanId, creatorId, sessionType, ratePerMinute, estimatedMaxMinutes, scheduledSessionId, queueEntryId } = body;

    if (!fanId || !creatorId || !sessionType || !ratePerMinute) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get fan's email and name for Stripe customer creation
    const { data: fanData, error: fanError } = await sb.auth.admin.getUserById(fanId);
    
    if (fanError || !fanData.user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    const fanEmail = fanData.user.email!;
    const fanName = fanData.user.user_metadata?.name || fanEmail.split('@')[0];

    // Get or create Stripe customer
    const { data: existingMethod } = await sb
      .from('user_payment_methods')
      .select('stripe_customer_id')
      .eq('user_id', fanId)
      .limit(1)
      .single();

    let customerId: string;
    if (existingMethod) {
      customerId = existingMethod.stripe_customer_id;
    } else {
      const customerResult = await createStripeCustomer(fanId, fanEmail, fanName);
      if (!customerResult.success || !customerResult.customerId) {
        return NextResponse.json(
          { success: false, error: 'Failed to create Stripe customer' },
          { status: 500 }
        );
      }
      customerId = customerResult.customerId;
    }

    // Calculate max authorization amount
    const maxCostInCents = Math.round((estimatedMaxMinutes || 30) * ratePerMinute * 100);

    // Create call session record
    const { data: callSession, error: sessionError } = await sb
      .from('call_sessions')
      .insert({
        creator_id: creatorId,
        fan_id: fanId,
        session_type: sessionType,
        queue_entry_id: queueEntryId,
        scheduled_session_id: scheduledSessionId,
        rate_per_minute: ratePerMinute,
        amount_authorized: maxCostInCents,
        status: 'pending_auth'
      })
      .select()
      .single();

    if (sessionError || !callSession) {
      return NextResponse.json(
        { success: false, error: 'Failed to create call session record' },
        { status: 500 }
      );
    }

    // Create Stripe payment intent
    const paymentResult = await createPaymentIntent(
      maxCostInCents,
      customerId,
      {
        callSessionId: callSession.id.toString(),
        creatorId,
        fanId,
        sessionType
      }
    );

    if (!paymentResult.success || !paymentResult.paymentIntentId) {
      // Clean up call session
      await sb
        .from('call_sessions')
        .update({ status: 'failed' })
        .eq('id', callSession.id);

      return NextResponse.json(
        { success: false, error: paymentResult.error || 'Payment authorization failed' },
        { status: 500 }
      );
    }

    // Update call session with payment intent ID
    await sb
      .from('call_sessions')
      .update({
        stripe_payment_intent_id: paymentResult.paymentIntentId,
        status: 'authorized'
      })
      .eq('id', callSession.id);

    return NextResponse.json({
      success: true,
      callSessionId: callSession.id,
      paymentIntentId: paymentResult.paymentIntentId
    });

  } catch (error: any) {
    console.error('Error in authorize-call:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

