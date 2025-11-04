import { NextRequest, NextResponse } from 'next/server';
import { sb } from '@/app/supabase';
import { capturePaymentIntent } from '@/lib/stripe';
import { calculateCallCost } from '@/lib/billingManager';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    console.log('📡 Daily.co webhook received:', body);

    // Daily.co sends participant.left event when someone leaves
    if (body.event === 'participant.left') {
      const { participant, room } = body;
      
      // Extract room name from the event
      const roomName = room?.name;
      if (!roomName) {
        return NextResponse.json({ received: true });
      }

      // Find the queue entry for this participant in this room
      const { data: queueEntries } = await sb
        .from('queue')
        .select('user_id, id, creator_id')
        .eq('room_name', roomName)
        .eq('status', 'active')
        .limit(10);

      if (!queueEntries || queueEntries.length === 0) {
        return NextResponse.json({ received: true });
      }

      // For each active participant (could be creator or fan)
      for (const queueEntry of queueEntries) {
        // Check if this is a fan with an active call session
        const { data: callSession } = await sb
          .from('call_sessions')
          .select('*')
          .eq('queue_entry_id', queueEntry.id)
          .eq('status', 'active')
          .single();

        if (callSession) {
          console.log('💰 Finalizing billing for call session from webhook:', callSession.id);

          // Update call end time
          await sb
            .from('call_sessions')
            .update({ call_ended_at: new Date().toISOString() })
            .eq('id', callSession.id);

          // Calculate duration and capture payment
          const startTime = new Date(callSession.call_started_at).getTime();
          const endTime = new Date().getTime();
          const durationSeconds = Math.floor((endTime - startTime) / 1000);

          const { minutes, costInCents } = calculateCallCost(
            durationSeconds,
            callSession.rate_per_minute
          );

          if (callSession.stripe_payment_intent_id) {
            const captureResult = await capturePaymentIntent(
              callSession.stripe_payment_intent_id,
              costInCents
            );

            if (captureResult.success) {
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
                .eq('id', callSession.id);

              console.log('✅ Call billing finalized via webhook');
            } else {
              console.error('❌ Billing finalization failed:', captureResult.error);
              await sb
                .from('call_sessions')
                .update({ status: 'failed' })
                .eq('id', callSession.id);
            }
          }

          // Update queue status
          await sb
            .from('queue')
            .update({ status: 'done', left_at: new Date().toISOString() })
            .eq('id', queueEntry.id);
        }
      }
    }

    return NextResponse.json({ received: true });

  } catch (error: any) {
    console.error('Error processing Daily.co webhook:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

