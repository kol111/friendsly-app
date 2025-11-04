import React, { useState } from 'react';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { X, CreditCard, Lock } from 'lucide-react';
import { Button } from '../ui';
import { sb } from '@/app/supabase';

interface PaymentSetupModalProps {
  userId: string;
  userEmail: string;
  userName: string;
  onSuccess: () => void;
  onClose: () => void;
}

export function PaymentSetupModal({
  userId,
  userEmail,
  userName,
  onSuccess,
  onClose
}: PaymentSetupModalProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        throw new Error('Card element not found');
      }

      // Create payment method
      const { error: pmError, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardElement,
        billing_details: {
          email: userEmail,
          name: userName
        }
      });

      if (pmError || !paymentMethod) {
        throw new Error(pmError?.message || 'Failed to create payment method');
      }

      // Save payment method to database via API route
      const response = await fetch('/api/payment/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          paymentMethodId: paymentMethod.id,
          email: userEmail,
          name: userName
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to save payment method');
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="glass-card rounded-3xl p-8 max-w-md w-full border-purple-400/40 shadow-2xl relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-900 smooth-transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-500/50">
            <CreditCard className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Add Payment Method</h2>
          <p className="text-gray-600">
            Required to join paid calls with creators
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Stripe Card Element */}
          <div className="glass-input rounded-2xl p-4">
            <CardElement
              options={{
                style: {
                  base: {
                    fontSize: '16px',
                    color: '#1f2937',
                    '::placeholder': {
                      color: '#9ca3af',
                    },
                  },
                  invalid: {
                    color: '#ef4444',
                  },
                },
              }}
            />
          </div>

          {error && (
            <div className="glass-card rounded-2xl p-3 border-red-400/50 bg-red-50/50">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Security notice */}
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Lock className="w-4 h-4" />
            <span>Your payment info is securely stored with Stripe</span>
          </div>

          {/* Submit button */}
          <Button
            type="submit"
            disabled={!stripe || loading}
            isLoading={loading}
            className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border-0 shadow-lg shadow-purple-500/50"
          >
            {loading ? 'Saving...' : 'Save Payment Method'}
          </Button>

          <p className="text-xs text-center text-gray-500">
            You won't be charged until you join a call. You can remove this card anytime.
          </p>
        </form>
      </div>
    </div>
  );
}

