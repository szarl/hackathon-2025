import { NextRequest, NextResponse } from 'next/server';
import { StripeService } from '@/services/StripeService';
import { auth } from '@/services/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { user } = await auth();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { planId } = await request.json();
    if (!planId) {
      return NextResponse.json({ error: 'Plan ID is required' }, { status: 400 });
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const successUrl = `${baseUrl}/${user.id}/settings?success=true`;
    const cancelUrl = `${baseUrl}/${user.id}/settings?canceled=true`;

    const session = await StripeService.createCheckoutSession({
      userId: user.id,
      planId,
      successUrl,
      cancelUrl,
    });

    return NextResponse.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    console.error('Error creating checkout session:', error);
    return NextResponse.json({ error: 'Failed to create checkout session' }, { status: 500 });
  }
}
