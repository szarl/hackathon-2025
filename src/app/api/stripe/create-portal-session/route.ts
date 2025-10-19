import { NextRequest, NextResponse } from 'next/server';
import { StripeService } from '@/services/StripeService';
import { auth } from '@/services/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { user } = await auth();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const returnUrl = `${baseUrl}/${user.id}/settings`;

    const session = await StripeService.createCustomerPortalSession({
      userId: user.id,
      returnUrl,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('Error creating portal session:', error);
    return NextResponse.json({ error: 'Failed to create portal session' }, { status: 500 });
  }
}
