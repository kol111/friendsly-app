import { NextRequest, NextResponse } from 'next/server';
import { sb } from '@/app/supabase';
import { capturePaymentIntent } from '@/lib/stripe';
import { calculateCallCost } from '@/lib/billingManager';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { callSessionId } = body;

    if (!callSessionId) {
      return NextResponse.json(
        { success: false, error: 'Missing callSessionId' },
        { status: 400 }
      );
    }

    // Get call session details
    const { data: callSession, error: fetchError } = await sb
      .from('call_sessions')
      .select('*')
      .eq('id', callSessionId)
      .single();

    if (fetchError || !callSession) {
      return NextResponse.json(
        { success: false, error: 'Call session not found' },
        { status: 404 }
      );
    }

    // Validate call times exist
    if (!callSession.call_started_at || !callSession.call_ended_at) {
      return NextResponse.json(
        { success: false, error: 'Call timing data incomplete' },
        { status: 400 }
      );
    }

    // Calculate duration
    const startTime = new Date(callSession.call_started_at).getTime();
    const endTime = new Date(callSession.call_ended_at).getTime();
    const durationSeconds = Math.floor((endTime - startTime) / 1000);

    // Calculate cost
    const { minutes, costInCents } = calculateCallCost(
      durationSeconds,
      callSession.rate_per_minute
    );

    console.log('📊 Call billing details:', {
      durationSeconds,
      minutesBilled: minutes,
      ratePerMinute: callSession.rate_per_minute,
      totalCost: costInCents / 100
    });

    // Capture payment
    if (!callSession.stripe_payment_intent_id) {
      return NextResponse.json(
        { success: false, error: 'No payment intent found' },
        { status: 400 }
      );
    }

    const captureResult = await capturePaymentIntent(
      callSession.stripe_payment_intent_id,
      costInCents
    );

    if (!captureResult.success) {
      // Update session as failed
      await sb
        .from('call_sessions')
        .update({ status: 'failed' })
        .eq('id', callSessionId);

      return NextResponse.json(
        { success: false, error: captureResult.error || 'Failed to capture payment' },
        { status: 500 }
      );
    }

    // Update call session with final billing info
    await sb
      .from('call_sessions')
      .update({
        duration_seconds: durationSeconds,
        duration_minutes_billed: minutes,
        amount_charged: costInCents,
        stripe_charge_id: captureResult.chargeId,
        status: 'completed',
        updated_at: new Date().toISOString()
      })
      .eq('id', callSessionId);

    return NextResponse.json({
      success: true,
      amountCharged: costInCents,
      durationMinutes: minutes
    });

  } catch (error: any) {
    console.error('Error in finalize-call:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}


