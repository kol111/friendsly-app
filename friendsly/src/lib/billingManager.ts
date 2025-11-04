/**
 * Billing Manager
 * Handles call billing logic, cost calculations, and payment flow coordination
 * Client-safe version - only includes functions that don't directly call Stripe
 */

import { sb } from '../app/supabase';

export interface CallCostEstimate {
  ratePerMinute: number;
  estimatedMaxMinutes: number;
  estimatedMaxCost: number;
  currency: string;
}

export interface PreAuthResult {
  success: boolean;
  callSessionId?: number;
  paymentIntentId?: string;
  clientSecret?: string;
  error?: string;
}

export interface BillingResult {
  success: boolean;
  amountCharged?: number;
  durationMinutes?: number;
  error?: string;
}

/**
 * Calculate call cost with round-up to nearest minute
 */
export function calculateCallCost(
  durationSeconds: number,
  ratePerMinute: number
): { minutes: number; cost: number; costInCents: number } {
  // Round up to nearest minute
  const minutes = Math.ceil(durationSeconds / 60);
  const cost = minutes * ratePerMinute;
  const costInCents = Math.round(cost * 100);

  return { minutes, cost, costInCents };
}

/**
 * Note: Pre-authorization and finalization are handled server-side via API routes
 * This file only contains client-safe utility functions
 */

/**
 * Get call history for a user (creator or fan)
 */
export async function getCallHistory(
  userId: string,
  role: 'creator' | 'fan',
  limit: number = 50
) {
  try {
    const filterColumn = role === 'creator' ? 'creator_id' : 'fan_id';
    
    const { data, error } = await sb
      .from('call_sessions')
      .select('*')
      .eq(filterColumn, userId)
      .in('status', ['completed', 'refunded'])
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching call history:', error);
      return { success: false, error: error.message };
    }

    return {
      success: true,
      calls: data || []
    };
  } catch (error: any) {
    console.error('Error in getCallHistory:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get total earnings for a creator
 */
export async function getCreatorEarnings(creatorId: string) {
  try {
    const { data, error } = await sb
      .from('call_sessions')
      .select('amount_charged, duration_minutes_billed')
      .eq('creator_id', creatorId)
      .eq('status', 'completed');

    if (error) {
      return { success: false, error: error.message };
    }

    const totalCents = data?.reduce((sum, call) => sum + (call.amount_charged || 0), 0) || 0;
    const totalMinutes = data?.reduce((sum, call) => sum + (call.duration_minutes_billed || 0), 0) || 0;

    return {
      success: true,
      totalEarnings: totalCents / 100,
      totalMinutes,
      totalCalls: data?.length || 0
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export default {
  calculateCallCost,
  getCallHistory,
  getCreatorEarnings
};

