'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/services/supabase/client';

interface SubscriptionPlan {
  id: string;
  name: string;
  display_name: string;
  price_monthly: number;
  features: Record<string, any>;
  limits: Record<string, any>;
}

interface SubscriptionUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlan: string;
  userId: string;
}

export default function SubscriptionUpgradeModal({
  isOpen,
  onClose,
  currentPlan,
  userId,
}: SubscriptionUpgradeModalProps) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchPlans();
    }
  }, [isOpen]);

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('is_active', true)
        .order('price_monthly', { ascending: true });

      if (error) throw error;
      setPlans(data || []);
    } catch (error) {
      console.error('Error fetching plans:', error);
    }
  };

  const handleUpgrade = async (planName: string) => {
    if (planName === 'free') return;

    setLoading(true);
    try {
      const plan = plans.find((p) => p.name === planName);
      if (!plan) throw new Error('Plan not found');

      const response = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: plan.id }),
      });

      if (!response.ok) throw new Error('Failed to create checkout session');

      const { url } = await response.json();
      if (url) window.location.href = url;
    } catch (error) {
      console.error('Error upgrading plan:', error);
      alert('Failed to upgrade plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getPlanIcon = (planName: string) => {
    switch (planName) {
      case 'free':
        return (
          <div className='flex h-12 w-12 items-center justify-center rounded-full bg-gray-100'>
            <svg className='h-6 w-6 text-gray-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
                d='M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z'
              />
            </svg>
          </div>
        );
      case 'standard':
        return (
          <div className='flex h-12 w-12 items-center justify-center rounded-full bg-blue-100'>
            <svg className='h-6 w-6 text-blue-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
              <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M13 10V3L4 14h7v7l9-11h-7z' />
            </svg>
          </div>
        );
      case 'family':
        return (
          <div className='flex h-12 w-12 items-center justify-center rounded-full bg-purple-100'>
            <svg className='h-6 w-6 text-purple-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
                d='M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z'
              />
            </svg>
          </div>
        );
      default:
        return null;
    }
  };

  const getPlanColor = (planName: string) => {
    switch (planName) {
      case 'free':
        return 'border-gray-200';
      case 'standard':
        return 'border-blue-200';
      case 'family':
        return 'border-purple-200';
      default:
        return 'border-gray-200';
    }
  };

  const getButtonColor = (planName: string) => {
    switch (planName) {
      case 'free':
        return 'bg-gray-100 text-gray-600 cursor-not-allowed';
      case 'standard':
        return 'bg-blue-600 text-white hover:bg-blue-700';
      case 'family':
        return 'bg-purple-600 text-white hover:bg-purple-700';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  if (!isOpen) return null;

  return (
    <div className='bg-opacity-50 fixed inset-0 z-50 flex items-center justify-center bg-black'>
      <div className='relative m-4 max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-lg bg-white shadow-xl'>
        <div className='flex items-center justify-between border-b border-gray-200 p-6'>
          <div>
            <h2 className='text-2xl font-bold text-gray-900'>Choose Your Plan</h2>
            <p className='mt-1 text-gray-600'>Upgrade to unlock more features and remove limits</p>
          </div>
          <button onClick={onClose} className='text-gray-400 transition-colors hover:text-gray-600'>
            <svg className='h-6 w-6' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
              <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M6 18L18 6M6 6l12 12' />
            </svg>
          </button>
        </div>

        <div className='p-6'>
          <div className='grid grid-cols-1 gap-6 md:grid-cols-3'>
            {plans.map((plan) => {
              const isCurrentPlan = plan.name === currentPlan;
              const isPopular = plan.name === 'standard';

              return (
                <div
                  key={plan.id}
                  className={`relative rounded-lg border-2 p-6 ${isCurrentPlan ? 'border-green-500 bg-green-50' : getPlanColor(plan.name)} ${
                    isPopular ? 'ring-opacity-50 ring-2 ring-blue-500' : ''
                  }`}
                >
                  {isPopular && (
                    <div className='absolute -top-3 left-1/2 -translate-x-1/2 transform'>
                      <span className='rounded-full bg-blue-600 px-3 py-1 text-sm font-medium text-white'>
                        Most Popular
                      </span>
                    </div>
                  )}

                  {isCurrentPlan && (
                    <div className='absolute -top-3 left-1/2 -translate-x-1/2 transform'>
                      <span className='rounded-full bg-green-600 px-3 py-1 text-sm font-medium text-white'>
                        Current Plan
                      </span>
                    </div>
                  )}

                  <div className='text-center'>
                    {getPlanIcon(plan.name)}
                    <h3 className='mt-4 text-xl font-semibold text-gray-900'>{plan.display_name}</h3>
                    <div className='mt-2'>
                      <span className='text-3xl font-bold text-gray-900'>${plan.price_monthly}</span>
                      <span className='text-gray-600'>/month</span>
                    </div>
                  </div>

                  <div className='mt-6 space-y-3'>
                    {plan.features &&
                      Object.entries(plan.features).map(([key, value]) => (
                        <div key={key} className='flex items-start'>
                          <svg
                            className='mt-0.5 mr-3 h-5 w-5 flex-shrink-0 text-green-500'
                            fill='none'
                            stroke='currentColor'
                            viewBox='0 0 24 24'
                          >
                            <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M5 13l4 4L19 7' />
                          </svg>
                          <span className='text-sm text-gray-700'>{String(value)}</span>
                        </div>
                      ))}
                  </div>

                  <div className='mt-8'>
                    <button
                      onClick={() => handleUpgrade(plan.name)}
                      disabled={isCurrentPlan || plan.name === 'free' || loading}
                      className={`w-full rounded-lg px-4 py-3 font-medium transition-colors ${
                        isCurrentPlan || plan.name === 'free'
                          ? 'cursor-not-allowed bg-gray-100 text-gray-400'
                          : getButtonColor(plan.name)
                      }`}
                    >
                      {loading ? (
                        <div className='flex items-center justify-center'>
                          <div className='mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent'></div>
                          Processing...
                        </div>
                      ) : isCurrentPlan ? (
                        'Current Plan'
                      ) : plan.name === 'free' ? (
                        'Downgrade'
                      ) : (
                        `Upgrade to ${plan.display_name}`
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className='rounded-b-lg border-t border-gray-200 bg-gray-50 px-6 py-4'>
          <div className='text-center text-sm text-gray-600'>
            <p>All plans include 30-day money-back guarantee</p>
            <p className='mt-1'>Cancel anytime. No hidden fees.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
