import React, { useState } from 'react';
import { Eye, EyeOff, Mail, Lock, User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, Button, Input } from '../ui';

interface AuthFormProps {
  isLogin?: boolean;
  loading?: boolean;
  onSubmit?: (data: {
    email: string;
    password: string;
    displayName?: string;
    role?: 'creator' | 'fan';
  }) => void;
  onToggleMode?: () => void;
}

export function AuthForm({ 
  isLogin = true, 
  loading = false, 
  onSubmit, 
  onToggleMode 
}: AuthFormProps) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    displayName: '',
    role: 'fan' as 'creator' | 'fan'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (!isLogin && !formData.displayName) {
      newErrors.displayName = 'Name is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit?.(formData);
    }
  };

  const handleInputChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-mesh relative overflow-hidden py-12 px-4 sm:px-6 lg:px-8">
      {/* Floating Gradient Orbs - Lighter */}
      <div className="gradient-orb w-[450px] h-[450px] bg-purple-400 top-0 left-0" />
      <div className="gradient-orb w-[400px] h-[400px] bg-pink-400 bottom-0 right-0" />
      
      <div className="max-w-md w-full space-y-8 relative z-10">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto w-24 h-24 glass-card rounded-3xl flex items-center justify-center mb-4 shadow-xl shadow-purple-300/50">
            <span className="text-gradient font-bold text-4xl">F</span>
          </div>
          <h2 className="text-5xl font-bold text-gradient mb-2">Friendsly</h2>
          <p className="mt-2 text-gray-700">
            Connect with creators and book personalized sessions
          </p>
        </div>

        <div className="glass-card glass-card-shimmer rounded-3xl p-8 border-purple-400/40 animate-fade-in shadow-2xl shadow-purple-200/50">
          <h3 className="text-2xl font-bold text-center text-gray-900 mb-6">
            {isLogin ? 'Welcome back!' : 'Create your account'}
          </h3>
          
          <form onSubmit={handleSubmit} className="space-y-6">
              {/* Name field for signup */}
              {!isLogin && (
                <Input
                  label="Full Name"
                  type="text"
                  placeholder="Enter your full name"
                  value={formData.displayName}
                  onChange={handleInputChange('displayName')}
                  error={errors.displayName}
                  icon={<User className="w-4 h-4" />}
                />
              )}

              {/* Email field */}
              <Input
                label="Email Address"
                type="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleInputChange('email')}
                error={errors.email}
                icon={<Mail className="w-4 h-4" />}
              />

              {/* Password field */}
              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleInputChange('password')}
                  error={errors.password}
                  icon={<Lock className="w-4 h-4" />}
                />
                <button
                  type="button"
                  className="absolute right-3 top-9 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Role selection for signup */}
              {!isLogin && (
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    I want to join as a:
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      className={`p-3 border-2 rounded-lg text-sm font-medium transition-all ${
                        formData.role === 'fan'
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setFormData(prev => ({ ...prev, role: 'fan' }))}
                    >
                      <div className="text-center">
                        <div className="text-lg mb-1">👥</div>
                        <div>Fan</div>
                        <div className="text-xs text-gray-500 mt-1">
                          Book sessions with creators
                        </div>
                      </div>
                    </button>
                    
                    <button
                      type="button"
                      className={`p-3 border-2 rounded-lg text-sm font-medium transition-all ${
                        formData.role === 'creator'
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setFormData(prev => ({ ...prev, role: 'creator' }))}
                    >
                      <div className="text-center">
                        <div className="text-lg mb-1">⭐</div>
                        <div>Creator</div>
                        <div className="text-xs text-gray-500 mt-1">
                          Share your expertise
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* Submit button */}
              <Button
                type="submit"
                size="lg"
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white rounded-2xl shadow-lg shadow-purple-500/50 smooth-hover transform hover:scale-105 border-0"
                isLoading={loading}
              >
                {isLogin ? 'Sign In' : 'Create Account'}
              </Button>

              {/* Toggle mode */}
              <div className="text-center">
                <button
                  type="button"
                  onClick={onToggleMode}
                  className="text-sm text-purple-600 hover:text-purple-700 font-medium smooth-transition"
                >
                  {isLogin 
                    ? "Don't have an account? Sign up" 
                    : "Already have an account? Sign in"
                  }
                </button>
              </div>
            </form>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-gray-500">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </div>
      </div>
    </div>
  );
}
