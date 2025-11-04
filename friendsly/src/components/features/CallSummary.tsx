import React from 'react';
import { CheckCircle, Clock, DollarSign, User, Calendar } from 'lucide-react';
import { Button } from '../ui';

interface CallSummaryProps {
  creatorName?: string;
  fanName?: string;
  durationMinutes: number;
  ratePerMinute: number;
  totalCharged: number;
  callStartedAt: string;
  callEndedAt: string;
  onClose: () => void;
  onViewHistory?: () => void;
}

export function CallSummary({
  creatorName,
  fanName,
  durationMinutes,
  ratePerMinute,
  totalCharged,
  callStartedAt,
  callEndedAt,
  onClose,
  onViewHistory
}: CallSummaryProps) {
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="glass-card glass-card-shimmer rounded-3xl p-8 max-w-md w-full border-green-400/40 shadow-2xl relative">
        {/* Success Icon */}
        <div className="text-center mb-6">
          <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-green-500/50 animate-scale-in">
            <CheckCircle className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Call <span className="text-gradient">Complete</span>
          </h2>
          <p className="text-gray-600">
            Thanks for connecting{creatorName && ` with ${creatorName}`}!
          </p>
        </div>

        {/* Call Details */}
        <div className="glass-card-light rounded-2xl p-6 mb-6 border-purple-300/30 space-y-4">
          {/* Participant */}
          {(creatorName || fanName) && (
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-gray-700">
                <User className="w-5 h-5 text-purple-500" />
                <span className="font-medium">With</span>
              </div>
              <span className="font-semibold text-gray-900">{creatorName || fanName}</span>
            </div>
          )}

          {/* Date */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-gray-700">
              <Calendar className="w-5 h-5 text-purple-500" />
              <span className="font-medium">Date</span>
            </div>
            <span className="font-semibold text-gray-900">{formatDate(callStartedAt)}</span>
          </div>

          {/* Time */}
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Time</span>
            <span className="font-medium text-gray-900">
              {formatTime(callStartedAt)} - {formatTime(callEndedAt)}
            </span>
          </div>

          {/* Duration */}
          <div className="flex items-center justify-between border-t border-purple-200/50 pt-4">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-purple-500" />
              <span className="font-medium text-gray-900">Duration</span>
            </div>
            <span className="text-2xl font-bold text-gradient-purple">
              {durationMinutes} {durationMinutes === 1 ? 'min' : 'mins'}
            </span>
          </div>

          {/* Rate */}
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Rate per minute</span>
            <span className="font-semibold text-gray-900">${ratePerMinute.toFixed(2)}</span>
          </div>

          {/* Total Charged */}
          <div className="flex items-center justify-between border-t border-purple-200/50 pt-4">
            <div className="flex items-center space-x-2">
              <DollarSign className="w-6 h-6 text-green-600" />
              <span className="font-bold text-gray-900 text-lg">Total Charged</span>
            </div>
            <span className="text-3xl font-bold text-gradient-purple">
              ${totalCharged.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Info Box */}
        <div className="glass-card rounded-2xl p-4 mb-6 border-purple-300/30 bg-purple-50/30">
          <p className="text-sm text-gray-700 text-center">
            A receipt has been sent to your email. You can view this call in your call history.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          {onViewHistory && (
            <Button
              onClick={onViewHistory}
              className="flex-1 glass-button text-purple-700 border-purple-400/30 font-medium"
            >
              View History
            </Button>
          )}
          <Button
            onClick={onClose}
            className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border-0 shadow-lg shadow-purple-500/50"
          >
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}

