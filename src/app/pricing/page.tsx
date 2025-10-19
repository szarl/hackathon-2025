import React from 'react';
import { auth, createClient } from '@/services/supabase/server';
import PricingActions from '@/components/PricingActions';

type Plan = {
  id: string;
  name: string; // 'free' | 'standard' | 'family'
  display_name: string;
  price_monthly: number;
  stripe_price_id: string | null;
  features: Record<string, unknown>;
};

async function getPlansAndCurrentPlan() {
  const supabase = await createClient();

  const { data: plans } = await supabase
    .from('subscription_plans')
    .select('id,name,display_name,price_monthly,stripe_price_id,features')
    .eq('is_active', true)
    .order('price_monthly', { ascending: true });

  const { user } = await auth();
  if (!user) {
    return { plans: (plans || []) as Plan[], userId: null as string | null, currentPlanId: null as string | null };
  }

  const { data: currentSub } = await supabase
    .from('user_subscriptions')
    .select('plan_id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .maybeSingle();

  return {
    plans: (plans || []) as Plan[],
    userId: user.id,
    currentPlanId: currentSub?.plan_id || null,
  };
}

function formatPrice(amount: number) {
  if (!amount) return 'Free';
  return `$${amount}/mo`;
}

function FeatureList({ plan }: { plan: Plan }) {
  const features = plan.features as Record<string, unknown>;
  const items: string[] = [];
  if (plan.name === 'free') {
    items.push('Up to 3 flowers');
    items.push('3 scans per month');
    items.push('5 chats with specialist per month');
    items.push('Calendar and tasks');
  } else if (plan.name === 'standard') {
    items.push('Unlimited flowers, scans, chats');
    items.push('Calendar and tasks');
    items.push('Push notifications for tasks');
  } else if (plan.name === 'family') {
    items.push('Family sharing for flowers');
    items.push('Smart home integration');
    items.push('AI house condition analysis and suggestions');
    items.push('Everything in Standard');
  } else {
    // Fallback to keys from features JSON
    Object.entries(features || {}).forEach(([key, value]) => {
      if (typeof value === 'string') items.push(value);
      else if (typeof value === 'boolean') items.push(`${key}: ${value ? 'Yes' : 'No'}`);
    });
  }

  return (
    <ul className='mt-4 space-y-2 text-sm text-gray-600'>
      {items.map((item) => (
        <li key={item} className='flex items-start'>
          <span className='mr-2'>•</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function classNames(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

export default async function PricingPage() {
  const { plans, userId, currentPlanId } = await getPlansAndCurrentPlan();

  return (
    <div className='mx-auto min-h-screen max-w-3xl bg-[#f7f9f8] px-4 py-10'>
      <div className='text-center'>
        <h1 className='text-3xl font-bold tracking-tight text-[#111111]'>Choose your plan</h1>
        <p className='mt-2 text-[#9aa3a7]'>Plant care that grows with you.</p>
      </div>

      <div className='mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3'>
        {plans.map((plan) => {
          const isCurrent = !!currentPlanId && currentPlanId === plan.id;
          return (
            <div
              key={plan.id}
              className={classNames('flex flex-col rounded-[8px] border p-6 shadow-sm', 'border-[rgba(17,17,17,0.1)]')}
            >
              <div className='flex-1'>
                <h2 className='text-lg font-semibold text-[#111111]'>{plan.display_name}</h2>
                <div className='mt-2 text-2xl font-bold text-[#111111]'>{formatPrice(plan.price_monthly)}</div>
                <FeatureList plan={plan} />
              </div>
              <div className='mt-6'>
                <PricingActions plan={plan} userId={userId} isCurrent={isCurrent} />
              </div>
            </div>
          );
        })}
      </div>

      <div className='mt-12 text-center text-sm text-[#9aa3a7]'>
        All plans include access to calendar and tasks. You can upgrade or cancel anytime.
      </div>
    </div>
  );
}
