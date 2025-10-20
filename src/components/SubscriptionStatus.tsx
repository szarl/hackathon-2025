'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/services/supabase/client';
import SubscriptionUpgradeModal from '@/components/SubscriptionUpgradeModal';

interface SubscriptionPlan {
  id: string;
  name: string;
  display_name: string;
  price_monthly: number;
  features: Record<string, any>;
  limits: Record<string, any>;
}

interface UserSubscription {
  id: string;
  plan_id: string;
  status: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  subscription_plans: SubscriptionPlan | SubscriptionPlan[];
}

interface UserUsage {
  flowers_count: number;
  scans_count: number;
  chat_messages_count: number;
  month_year: string;
}

interface SubscriptionStatusProps {
  userId: string;
}

export default function SubscriptionStatus({ userId }: SubscriptionStatusProps) {
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [usage, setUsage] = useState<UserUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  useEffect(() => {
    const fetchSubscriptionData = async () => {
      try {
        const { data: subscriptionData, error: subError } = await supabase
          .from('user_subscriptions')
          .select(
            `
            id,
            plan_id,
            status,
            current_period_end,
            cancel_at_period_end,
            subscription_plans (
              id,
              name,
              display_name,
              price_monthly,
              features,
              limits
            )
          `,
          )
          .eq('user_id', userId)
          .eq('status', 'active')
          .single();

        if (subError && subError.code !== 'PGRST116') {
          throw subError;
        }

        const currentMonth = new Date().toISOString().slice(0, 7);
        const { data: usageData, error: usageError } = await supabase
          .from('user_usage')
          .select('flowers_count, scans_count, chat_messages_count, month_year')
          .eq('user_id', userId)
          .eq('month_year', currentMonth)
          .single();

        if (usageError && usageError.code !== 'PGRST116') {
          throw usageError;
        }

        setSubscription(subscriptionData);
        setUsage(
          usageData || {
            flowers_count: 0,
            scans_count: 0,
            chat_messages_count: 0,
            month_year: currentMonth,
          },
        );
      } catch (err) {
        console.error('Error fetching subscription data:', err);
        setError('Failed to load subscription information');
      } finally {
        setLoading(false);
      }
    };

    fetchSubscriptionData();
  }, [userId]);

  const handleUpgrade = () => {
    setShowUpgradeModal(true);
  };

  const handleManageBilling = async () => {
    try {
      const response = await fetch('/api/stripe/create-portal-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to create portal session');
      }

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      console.error('Error opening billing portal:', error);
      alert('Failed to open billing portal. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className='relative w-full shrink-0'>
        <div className='relative box-border flex w-full flex-col content-stretch items-start gap-[16px] border-0 border-solid border-[transparent] bg-clip-padding'>
          <div className='relative h-[24px] w-full shrink-0'>
            <div className='absolute top-[-0.5px] left-0 font-["Inter:Regular",_sans-serif] text-[16px] leading-[0] font-normal tracking-[-0.3125px] text-nowrap text-[#111111] not-italic'>
              <p className='leading-[24px] whitespace-pre'>Subscription</p>
            </div>
          </div>
          <div className='relative box-border flex w-full shrink-0 flex-col content-stretch items-center rounded-[12px] bg-white p-[24px]'>
            <div className='h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600'></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='relative w-full shrink-0'>
        <div className='relative box-border flex w-full flex-col content-stretch items-start gap-[16px] border-0 border-solid border-[transparent] bg-clip-padding'>
          <div className='relative h-[24px] w-full shrink-0'>
            <div className='absolute top-[-0.5px] left-0 font-["Inter:Regular",_sans-serif] text-[16px] leading-[0] font-normal tracking-[-0.3125px] text-nowrap text-[#111111] not-italic'>
              <p className='leading-[24px] whitespace-pre'>Subscription</p>
            </div>
          </div>
          <div className='relative box-border flex w-full shrink-0 flex-col content-stretch items-center rounded-[12px] bg-white p-[24px]'>
            <div className='text-center text-red-600'>
              <p>{error}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const plan = Array.isArray(subscription?.subscription_plans)
    ? subscription?.subscription_plans[0]
    : subscription?.subscription_plans;
  const isFree = plan?.name === 'free';
  const isStandard = plan?.name === 'standard';
  const isFamily = plan?.name === 'family';

  const getUsagePercentage = (current: number, limit: number) => {
    if (limit === -1) return 0;
    return Math.min((current / limit) * 100, 100);
  };

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-600 bg-red-50';
    if (percentage >= 70) return 'text-orange-600 bg-orange-50';
    return 'text-green-600 bg-green-50';
  };

  return (
    <div className='relative w-full shrink-0'>
      <div className='relative box-border flex w-full flex-col content-stretch items-start gap-[16px] border-0 border-solid border-[transparent] bg-clip-padding'>
        <div className='relative h-[24px] w-full shrink-0'>
          <div className='absolute top-[-0.5px] left-0 font-["Inter:Regular",_sans-serif] text-[16px] leading-[0] font-normal tracking-[-0.3125px] text-nowrap text-[#111111] not-italic'>
            <p className='leading-[24px] whitespace-pre'>Subscription</p>
          </div>
        </div>

        <div className='relative box-border flex w-full shrink-0 flex-col content-stretch items-center rounded-[12px] bg-white p-[24px]'>
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 rounded-[12px] border border-solid border-[rgba(17,17,17,0.1)]'
          />

          <div className='relative flex w-full shrink-0 flex-col content-stretch items-center gap-[16px]'>
            <div className='relative flex w-full shrink-0 content-stretch items-center justify-between'>
              <div className='relative flex shrink-0 flex-col content-stretch items-start gap-[4px]'>
                <div className='relative shrink-0 font-["Inter:Medium",_sans-serif] text-[18px] leading-[0] font-medium tracking-[-0.36px] text-nowrap text-[#111111] not-italic'>
                  <p className='leading-[24px] whitespace-pre'>{plan?.display_name || 'Free'} Plan</p>
                </div>
                <div className='relative shrink-0 font-["Inter:Regular",_sans-serif] text-[14px] leading-[0] font-normal tracking-[-0.1504px] text-nowrap text-[#9aa3a7] not-italic'>
                  <p className='leading-[20px] whitespace-pre'>
                    {plan?.price_monthly === 0 ? 'Free' : `$${plan?.price_monthly}/month`}
                  </p>
                </div>
              </div>
              <div
                className={`relative shrink-0 rounded-[6px] px-[12px] py-[4px] ${
                  isFree
                    ? 'bg-gray-100 text-gray-600'
                    : isStandard
                      ? 'bg-blue-100 text-blue-600'
                      : 'bg-purple-100 text-purple-600'
                }`}
              >
                <div className='relative shrink-0 font-["Inter:Medium",_sans-serif] text-[12px] leading-[0] font-medium tracking-[-0.12px] text-nowrap not-italic'>
                  <p className='leading-[16px] whitespace-pre'>{subscription?.status || 'Active'}</p>
                </div>
              </div>
            </div>

            {isFree && usage && (
              <div className='relative w-full shrink-0'>
                <div className='relative mb-4 shrink-0 font-["Inter:Medium",_sans-serif] text-[14px] leading-[0] font-medium tracking-[-0.1504px] text-nowrap text-[#111111] not-italic'>
                  <p className='leading-[20px] whitespace-pre'>Monthly Usage</p>
                </div>
                <div className='relative grid w-full shrink-0 grid-cols-1 gap-[12px]'>
                  <div className='relative flex shrink-0 flex-col content-stretch items-start gap-[8px] rounded-[8px] bg-gray-50 p-[12px]'>
                    <div className='relative flex w-full shrink-0 content-stretch items-center justify-between'>
                      <div className='relative shrink-0 font-["Inter:Regular",_sans-serif] text-[14px] leading-[0] font-normal tracking-[-0.1504px] text-nowrap text-[#111111] not-italic'>
                        <p className='leading-[20px] whitespace-pre'>Flowers</p>
                      </div>
                      <div className='relative shrink-0 font-["Inter:Medium",_sans-serif] text-[14px] leading-[0] font-medium tracking-[-0.1504px] text-nowrap text-[#111111] not-italic'>
                        <p className='leading-[20px] whitespace-pre'>{usage.flowers_count}/3</p>
                      </div>
                    </div>
                    <div className='relative h-[4px] w-full shrink-0 rounded-[2px] bg-gray-200'>
                      <div
                        className={`h-full rounded-[2px] ${getUsageColor(getUsagePercentage(usage.flowers_count, 3)).split(' ')[1]}`}
                        style={{ width: `${getUsagePercentage(usage.flowers_count, 3)}%` }}
                      />
                    </div>
                  </div>

                  <div className='relative flex shrink-0 flex-col content-stretch items-start gap-[8px] rounded-[8px] bg-gray-50 p-[12px]'>
                    <div className='relative flex w-full shrink-0 content-stretch items-center justify-between'>
                      <div className='relative shrink-0 font-["Inter:Regular",_sans-serif] text-[14px] leading-[0] font-normal tracking-[-0.1504px] text-nowrap text-[#111111] not-italic'>
                        <p className='leading-[20px] whitespace-pre'>Scans</p>
                      </div>
                      <div className='relative shrink-0 font-["Inter:Medium",_sans-serif] text-[14px] leading-[0] font-medium tracking-[-0.1504px] text-nowrap text-[#111111] not-italic'>
                        <p className='leading-[20px] whitespace-pre'>{usage.scans_count}/3</p>
                      </div>
                    </div>
                    <div className='relative h-[4px] w-full shrink-0 rounded-[2px] bg-gray-200'>
                      <div
                        className={`h-full rounded-[2px] ${getUsageColor(getUsagePercentage(usage.scans_count, 3)).split(' ')[1]}`}
                        style={{ width: `${getUsagePercentage(usage.scans_count, 3)}%` }}
                      />
                    </div>
                  </div>

                  <div className='relative flex shrink-0 flex-col content-stretch items-start gap-[8px] rounded-[8px] bg-gray-50 p-[12px]'>
                    <div className='relative flex w-full shrink-0 content-stretch items-center justify-between'>
                      <div className='relative shrink-0 font-["Inter:Regular",_sans-serif] text-[14px] leading-[0] font-normal tracking-[-0.1504px] text-nowrap text-[#111111] not-italic'>
                        <p className='leading-[20px] whitespace-pre'>Chat Messages</p>
                      </div>
                      <div className='relative shrink-0 font-["Inter:Medium",_sans-serif] text-[14px] leading-[0] font-medium tracking-[-0.1504px] text-nowrap text-[#111111] not-italic'>
                        <p className='leading-[20px] whitespace-pre'>{usage.chat_messages_count}/5</p>
                      </div>
                    </div>
                    <div className='relative h-[4px] w-full shrink-0 rounded-[2px] bg-gray-200'>
                      <div
                        className={`h-full rounded-[2px] ${getUsageColor(getUsagePercentage(usage.chat_messages_count, 5)).split(' ')[1]}`}
                        style={{ width: `${getUsagePercentage(usage.chat_messages_count, 5)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className='relative w-full shrink-0'>
              <div className='relative mb-4 shrink-0 font-["Inter:Medium",_sans-serif] text-[14px] leading-[0] font-medium tracking-[-0.1504px] text-nowrap text-[#111111] not-italic'>
                <p className='leading-[20px] whitespace-pre'>Plan Features</p>
              </div>
              <div className='relative grid w-full shrink-0 grid-cols-1 gap-[8px]'>
                {plan?.features &&
                  Object.entries(plan.features).map(([key, value]) => (
                    <div key={key} className='relative flex shrink-0 content-stretch items-center gap-[8px]'>
                      <div className='relative size-[16px] shrink-0'>
                        <svg className='size-full text-green-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                          <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M5 13l4 4L19 7' />
                        </svg>
                      </div>
                      <div className='relative shrink-0 font-["Inter:Regular",_sans-serif] text-[14px] leading-[0] font-normal tracking-[-0.1504px] text-nowrap text-[#111111] not-italic'>
                        <p className='leading-[20px] whitespace-pre'>{String(value)}</p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <div className='relative flex w-full shrink-0 flex-col content-stretch items-start gap-[12px]'>
              {isFree && (
                <button
                  onClick={handleUpgrade}
                  className='relative flex h-[48px] w-full shrink-0 items-center justify-center gap-[8px] rounded-[8px] bg-blue-600'
                >
                  <div className='relative size-[16px] shrink-0'>
                    <svg className='size-full text-white' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                      <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth={2}
                        d='M13 7h8m0 0v8m0-8l-8 8-4-4-6 6'
                      />
                    </svg>
                  </div>
                  <div className='relative shrink-0 font-["Inter:Medium",_sans-serif] text-[14px] leading-[0] font-medium tracking-[-0.1504px] text-nowrap text-white not-italic'>
                    <p className='leading-[20px] whitespace-pre'>Upgrade Plan</p>
                  </div>
                </button>
              )}

              {!isFree && (
                <button
                  onClick={handleManageBilling}
                  className='relative flex h-[48px] w-full shrink-0 items-center justify-center gap-[8px] rounded-[8px] border border-gray-300 bg-white'
                >
                  <div className='relative size-[16px] shrink-0'>
                    <svg className='size-full text-gray-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                      <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth={2}
                        d='M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z'
                      />
                    </svg>
                  </div>
                  <div className='relative shrink-0 font-["Inter:Medium",_sans-serif] text-[14px] leading-[0] font-medium tracking-[-0.1504px] text-nowrap text-gray-600 not-italic'>
                    <p className='leading-[20px] whitespace-pre'>Manage Billing</p>
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <SubscriptionUpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        currentPlan={plan?.name || 'free'}
        userId={userId}
      />
    </div>
  );
}
