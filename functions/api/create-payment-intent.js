import Stripe from 'stripe';

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    console.log('=== CREATE PAYMENT INTENT START ===');
    
    // Initialize Stripe with environment variable
    const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
      apiVersion: '2023-10-16',
    });

    // Parse request body
    const body = await request.json();
    console.log('Request body:', JSON.stringify(body));
    
    const { amount, orderId, customerEmail, customerName } = body;
    
    // Convert amount to cents if not already
    const amountInCents = Math.round(amount * 100);
    console.log('Amount in cents:', amountInCents);
    
    // Ensure minimum amount for Stripe (50 cents)
    if (amountInCents < 50) {
      throw new Error('Amount must be at least €0.50');
    }

    // Create Payment Intent
    console.log('Creating payment intent with amount:', amountInCents);
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'eur',
      automatic_payment_methods: {
        enabled: true,
      },
      receipt_email: customerEmail, // This sets the email for receipts
      metadata: {
        orderId: orderId || 'temp-' + Date.now(),
        customerEmail: customerEmail,
        customerName: customerName || ''
      },
    });
    
    console.log('Payment intent created:', paymentIntent.id);
    console.log('=== CREATE PAYMENT INTENT END ===');

    return new Response(JSON.stringify({ 
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });

  } catch (error) {
    console.error('=== PAYMENT INTENT ERROR ===');
    console.error('Error:', error.message);
    console.error('Full error:', error);
    console.error('=== PAYMENT INTENT ERROR END ===');
    
    return new Response(JSON.stringify({ 
      error: error.message || 'Failed to create payment intent'
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }
}

// Handle CORS preflight requests
export async function onRequestOptions() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

// Handle other HTTP methods
export async function onRequest(context) {
  if (context.request.method === 'POST') {
    return onRequestPost(context);
  } else if (context.request.method === 'OPTIONS') {
    return onRequestOptions();
  } else {
    return new Response('Method not allowed', { 
      status: 405,
      headers: {
        'Access-Control-Allow-Origin': '*',
      }
    });
  }
}