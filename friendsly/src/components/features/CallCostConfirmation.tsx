import React, { useState } from 'react';
import { DollarSign, Clock, AlertCircle, X } from 'lucide-react';
import { Button } from '../ui';

interface CallCostConfirmationProps {
  creatorName: string;
  ratePerMinute: number;
  estimatedMaxMinutes: number;
  sessionType: 'live' | 'scheduled';
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function CallCostConfirmation({
  creatorName,
  ratePerMinute,
  estimatedMaxMinutes,
  sessionType,
  onConfirm,
  onCancel,
  loading = false
}: CallCostConfirmationProps) {
  const [agreed, setAgreed] = useState(false);
  
  const maxCost = ratePerMinute * estimatedMaxMinutes;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="glass-card glass-card-shimmer rounded-3xl p-8 max-w-lg w-full border-purple-400/40 shadow-2xl relative">
        {/* Close button */}
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-900 smooth-transition"
          disabled={loading}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-500/50">
            <DollarSign className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Confirm Call <span className="text-gradient">Payment</span>
          </h2>
          <p className="text-gray-700">
            {sessionType === 'live' ? 'Live Queue Call' : 'Scheduled 1:1 Session'} with <strong>{creatorName}</strong>
          </p>
        </div>

        {/* Pricing Details */}
        <div className="glass-card-light rounded-2xl p-6 mb-6 border-purple-300/30">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-gray-700">
                <Clock className="w-5 h-5 text-purple-500" />
                <span className="font-medium">Rate per minute</span>
              </div>
              <span className="text-2xl font-bold text-gradient-purple">
                ${ratePerMinute.toFixed(2)}
              </span>
            </div>

            <div className="border-t border-purple-200/50 pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Estimated max duration</span>
                <span className="font-semibold text-gray-900">{estimatedMaxMinutes} minutes</span>
              </div>
              <div className="flex items-center justify-between text-sm mt-2">
                <span className="text-gray-600">Maximum charge</span>
                <span className="font-semibold text-gray-900">${maxCost.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Important Info */}
        <div className="glass-card rounded-2xl p-4 mb-6 border-yellow-400/30 bg-yellow-50/30">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1 text-sm">
              <p className="font-semibold text-gray-900 mb-1">How billing works:</p>
              <ul className="text-gray-700 space-y-1 list-disc list-inside">
                <li>We'll authorize up to <strong>${maxCost.toFixed(2)}</strong> on your card</li>
                <li>You'll only be charged for actual call duration</li>
                <li>Duration is rounded up to the nearest minute</li>
                <li>Final charge appears after the call ends</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Consent Checkbox */}
        <label className="flex items-start space-x-3 mb-6 cursor-pointer group">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-1 w-5 h-5 rounded border-purple-300 text-purple-600 focus:ring-purple-500"
            disabled={loading}
          />
          <span className="text-sm text-gray-700 group-hover:text-gray-900">
            I authorize Friendsly to charge my card up to <strong className="text-gradient-purple">${maxCost.toFixed(2)}</strong> for this call. 
            I understand I'll only be charged for the actual call duration.
          </span>
        </label>

        {/* Error */}
        {error && (
          <div className="glass-card rounded-2xl p-3 mb-4 border-red-400/50 bg-red-50/50">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 glass-button text-gray-800 border-purple-400/30"
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={!agreed || loading}
            isLoading={loading}
            className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border-0 shadow-lg shadow-purple-500/50"
          >
            {loading ? 'Authorizing...' : 'Confirm & Join Call'}
          </Button>
        </div>
      </div>
    </div>
  );
}

