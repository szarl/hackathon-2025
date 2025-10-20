import Stripe from 'stripe';

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is not set');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2025-02-24.acacia',
});

export interface CreateCheckoutSessionParams {
  userId: string;
  planId: string;
  successUrl: string;
  cancelUrl: string;
}

export interface CreateCustomerPortalParams {
  userId: string;
  returnUrl: string;
}

export class StripeService {
  static async createCheckoutSession({ userId, planId, successUrl, cancelUrl }: CreateCheckoutSessionParams) {
    try {
      const { createClient } = await import('@/services/supabase/server');
      const supabase = await createClient();

      const { data: plan, error: planError } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('id', planId)
        .single();

      if (planError || !plan) {
        throw new Error('Plan not found');
      }

      const customer = await this.getOrCreateCustomer(userId);

      const session = await stripe.checkout.sessions.create({
        customer: customer.id,
        payment_method_types: ['card'],
        line_items: [
          {
            price: plan.stripe_price_id,
            quantity: 1,
          },
        ],
        mode: 'subscription',
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          userId,
          planId,
        },
        subscription_data: {
          metadata: {
            userId,
            planId,
          },
        },
      });

      return session;
    } catch (error) {
      console.error('Error creating checkout session:', error);
      throw error;
    }
  }

  static async createCustomerPortalSession({ userId, returnUrl }: CreateCustomerPortalParams) {
    try {
      const customer = await this.getOrCreateCustomer(userId);

      const session = await stripe.billingPortal.sessions.create({
        customer: customer.id,
        return_url: returnUrl,
      });

      return session;
    } catch (error) {
      console.error('Error creating customer portal session:', error);
      throw error;
    }
  }

  static async getOrCreateCustomer(userId: string) {
    try {
      const { createClient } = await import('@/services/supabase/server');
      const supabase = await createClient();

      const { data: subscription } = await supabase
        .from('user_subscriptions')
        .select('stripe_customer_id')
        .eq('user_id', userId)
        .not('stripe_customer_id', 'is', null)
        .single();

      if (subscription?.stripe_customer_id) {
        const customer = await stripe.customers.retrieve(subscription.stripe_customer_id);
        if ((customer as Stripe.DeletedCustomer).deleted) {
          throw new Error('Customer was deleted');
        }
        return customer as Stripe.Customer;
      }

      const { data: user } = await supabase.auth.admin.getUserById(userId);
      if (!user?.user) {
        throw new Error('User not found');
      }

      const customer = await stripe.customers.create({
        email: user.user.email || undefined,
        metadata: { userId },
      });

      await supabase.from('user_subscriptions').update({ stripe_customer_id: customer.id }).eq('user_id', userId);

      return customer;
    } catch (error) {
      console.error('Error getting or creating customer:', error);
      throw error;
    }
  }

  static async handleSubscriptionCreated(subscription: Stripe.Subscription) {
    try {
      const { createClient } = await import('@/services/supabase/server');
      const supabase = await createClient();

      const userId = (subscription.metadata as any).userId;
      const planId = (subscription.metadata as any).planId;

      if (!userId || !planId) {
        throw new Error('Missing metadata in subscription');
      }

      const { error } = await supabase
        .from('user_subscriptions')
        .update({
          stripe_subscription_id: subscription.id,
          stripe_customer_id: subscription.customer as string,
          status: subscription.status,
          current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
          current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          cancel_at_period_end: subscription.cancel_at_period_end,
        })
        .eq('user_id', userId);

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error('Error handling subscription creation:', error);
      throw error;
    }
  }

  static async handleSubscriptionUpdated(subscription: Stripe.Subscription) {
    try {
      const { createClient } = await import('@/services/supabase/server');
      const supabase = await createClient();

      const { error } = await supabase
        .from('user_subscriptions')
        .update({
          status: subscription.status,
          current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
          current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          cancel_at_period_end: subscription.cancel_at_period_end,
        })
        .eq('stripe_subscription_id', subscription.id);

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error('Error handling subscription update:', error);
      throw error;
    }
  }

  static async handleSubscriptionDeleted(subscription: Stripe.Subscription) {
    try {
      const { createClient } = await import('@/services/supabase/server');
      const supabase = await createClient();

      const { data: freePlan } = await supabase.from('subscription_plans').select('id').eq('name', 'free').single();

      if (!freePlan) {
        throw new Error('Free plan not found');
      }

      const { error } = await supabase
        .from('user_subscriptions')
        .update({
          plan_id: freePlan.id,
          status: 'canceled',
          stripe_subscription_id: null,
        })
        .eq('stripe_subscription_id', subscription.id);

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error('Error handling subscription deletion:', error);
      throw error;
    }
  }

  static verifyWebhookSignature(payload: string, signature: string) {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET is not set');
    }

    try {
      return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    } catch (error) {
      console.error('Webhook signature verification failed:', error);
      throw error;
    }
  }
}
