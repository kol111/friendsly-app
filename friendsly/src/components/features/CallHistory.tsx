import React, { useEffect, useState } from 'react';
import { Clock, DollarSign, Calendar, User, Download, X } from 'lucide-react';
import { Button, Badge } from '../ui';
import { getCallHistory } from '@/lib/billingManager';

interface CallHistoryProps {
  userId: string;
  userRole: 'creator' | 'fan';
  onClose: () => void;
}

interface CallRecord {
  id: number;
  creator_id: string;
  fan_id: string;
  session_type: string;
  call_started_at: string;
  call_ended_at: string;
  duration_minutes_billed: number;
  rate_per_minute: number;
  amount_charged: number;
  status: string;
  created_at: string;
}

export function CallHistory({ userId, userRole, onClose }: CallHistoryProps) {
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCallHistory();
  }, [userId, userRole]);

  const loadCallHistory = async () => {
    setLoading(true);
    setError(null);

    const result = await getCallHistory(userId, userRole);
    
    if (result.success && result.calls) {
      setCalls(result.calls);
    } else {
      setError(result.error || 'Failed to load call history');
    }

    setLoading(false);
  };

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  const totalEarnings = calls.reduce((sum, call) => sum + (call.amount_charged || 0), 0) / 100;
  const totalMinutes = calls.reduce((sum, call) => sum + (call.duration_minutes_billed || 0), 0);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="glass-card glass-card-shimmer rounded-3xl p-8 max-w-4xl w-full border-purple-400/40 shadow-2xl relative my-8">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-900 smooth-transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Call <span className="text-gradient">History</span>
          </h2>
          <p className="text-gray-600">
            View all your {userRole === 'creator' ? 'earnings' : 'calls'} and call details
          </p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="glass-card-light rounded-2xl p-4 border-purple-300/30 text-center">
            <div className="text-3xl font-bold text-gradient-purple">{calls.length}</div>
            <div className="text-sm text-gray-600 font-medium">Total Calls</div>
          </div>
          <div className="glass-card-light rounded-2xl p-4 border-cyan-300/30 text-center">
            <div className="text-3xl font-bold text-gradient-purple">{totalMinutes}</div>
            <div className="text-sm text-gray-600 font-medium">Total Minutes</div>
          </div>
          <div className="glass-card-light rounded-2xl p-4 border-green-300/30 text-center">
            <div className="text-3xl font-bold text-gradient-purple">${totalEarnings.toFixed(2)}</div>
            <div className="text-sm text-gray-600 font-medium">
              {userRole === 'creator' ? 'Total Earned' : 'Total Spent'}
            </div>
          </div>
        </div>

        {/* Call List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="spinner mx-auto mb-4"></div>
            <p className="text-gray-600">Loading call history...</p>
          </div>
        ) : error ? (
          <div className="glass-card rounded-2xl p-6 border-red-400/40 bg-red-50/30 text-center">
            <p className="text-red-700">{error}</p>
          </div>
        ) : calls.length === 0 ? (
          <div className="glass-card rounded-2xl p-12 text-center border-purple-300/30">
            <Clock className="w-16 h-16 text-purple-400 mx-auto mb-4" />
            <p className="text-gray-600">No calls yet</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {calls.map((call) => (
              <div
                key={call.id}
                className="glass-card-light rounded-2xl p-4 border-purple-300/20 hover:border-purple-400/40 smooth-transition"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-md shadow-purple-500/30">
                      <User className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">
                        {userRole === 'creator' ? 'Fan' : 'Creator'} Call
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDate(call.call_started_at)}
                      </p>
                    </div>
                  </div>
                  <Badge 
                    variant={call.status === 'completed' ? 'success' : 'default'}
                    className="text-xs"
                  >
                    {call.session_type}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-4 mt-3 pt-3 border-t border-purple-200/30">
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-1 text-purple-600 mb-1">
                      <Clock className="w-4 h-4" />
                      <span className="text-lg font-bold">{call.duration_minutes_billed}</span>
                    </div>
                    <p className="text-xs text-gray-500">minutes</p>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-gray-700">${call.rate_per_minute.toFixed(2)}</div>
                    <p className="text-xs text-gray-500">per min</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center space-x-1 text-green-600 mb-1">
                      <DollarSign className="w-4 h-4" />
                      <span className="text-lg font-bold">${(call.amount_charged / 100).toFixed(2)}</span>
                    </div>
                    <p className="text-xs text-gray-500">total</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 mt-6">
          {calls.length > 0 && (
            <Button
              onClick={() => {
                // Export to CSV
                const csvContent = calls.map(c => 
                  `${formatDate(c.call_started_at)},${c.session_type},${c.duration_minutes_billed},${c.rate_per_minute},${(c.amount_charged / 100).toFixed(2)}`
                ).join('\n');
                const blob = new Blob([`Date,Type,Minutes,Rate,Total\n${csvContent}`], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `friendsly-calls-${new Date().toISOString().split('T')[0]}.csv`;
                a.click();
              }}
              className="flex-1 glass-button text-gray-800 border-purple-400/30 font-medium"
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          )}
          <Button
            onClick={onClose}
            className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border-0 shadow-lg shadow-purple-500/50"
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

