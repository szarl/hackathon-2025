'use client';

import React from 'react';

type Plan = {
  id: string;
  name: string;
  display_name: string;
  price_monthly: number;
  stripe_price_id: string | null;
};

function classNames(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

export default function PricingActions({
  plan,
  userId,
  isCurrent,
}: {
  plan: Plan;
  userId: string | null;
  isCurrent: boolean;
}) {
  const handleClick = async () => {
    if (isCurrent) return;
    if (!userId) {
      window.location.href = '/auth?registration=false';
      return;
    }
    if (!plan.stripe_price_id) {
      window.location.href = `/${userId}/settings`;
      return;
    }

    try {
      const res = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: plan.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to start checkout');
      if (data.url) {
        window.location.href = data.url as string;
      }
    } catch (e) {
      console.error(e);
      alert('Unable to start checkout. Please try again.');
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={isCurrent}
      className={classNames(
        'w-full rounded-[6px] px-4 py-2 text-center font-medium transition',
        isCurrent ? 'cursor-default bg-[#e6eae9] text-[#9aa3a7]' : 'bg-[#2a7f62] text-white hover:bg-[#236a52]',
      )}
    >
      {isCurrent ? 'Current plan' : plan.name === 'free' ? 'Manage in settings' : 'Choose plan'}
    </button>
  );
}
