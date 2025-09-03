import Stripe from 'stripe';

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    console.log('=== CHECKOUT SESSION DEBUGGING START ===');
    console.log('Request URL:', request.url);
    console.log('Request method:', request.method);
    console.log('User Agent:', request.headers.get('User-Agent'));
    console.log('=== ENVIRONMENT DEBUG ===');
    console.log('Environment variables count:', Object.keys(env).length);
    console.log('Environment keys:', Object.keys(env));
    console.log('STRIPE_SECRET_KEY exists:', !!env.STRIPE_SECRET_KEY);
    console.log('STRIPE_SECRET_KEY value:', env.STRIPE_SECRET_KEY);
    console.log('STRIPE_SECRET_KEY type:', typeof env.STRIPE_SECRET_KEY);
    console.log('=== END ENVIRONMENT DEBUG ===');
    
    // Parse request body first to see if that's the issue
    let body;
    try {
      body = await request.json();
      console.log('Request body parsed successfully');
      console.log('Body keys:', Object.keys(body));
    } catch (parseError) {
      console.error('Error parsing request body:', parseError.message);
      throw new Error('Invalid request body');
    }
    
    const { items, orderId, customerEmail, shippingAddress } = body;
    console.log('Items count:', items?.length);
    console.log('Order ID:', orderId);
    console.log('Customer email:', customerEmail);
    console.log('Shipping address exists:', !!shippingAddress);
    
    // Initialize Stripe with environment variable
    console.log('Initializing Stripe...');
    console.log('Using key starting with:', env.STRIPE_SECRET_KEY?.substring(0, 20));
    const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
      apiVersion: '2023-10-16',
    });
    console.log('Stripe initialized successfully');

    // Calculate shipping - Always free
    console.log('Calculating shipping...');
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shippingCost = 0; // Always free shipping
    console.log('Subtotal:', subtotal, 'cents');
    console.log('Shipping cost:', shippingCost, 'cents (FREE)');
    
    // Ensure minimum Stripe amount (€0.50 = 50 cents)
    const totalAmount = subtotal + shippingCost;
    const minimumAmount = 50; // €0.50 in cents
    if (totalAmount < minimumAmount) {
      throw new Error(`Order total (€${(totalAmount / 100).toFixed(2)}) must be at least €0.50 for Stripe checkout`);
    }

    // Create line items for Stripe
    console.log('Creating line items...');
    const lineItems = items.map(item => ({
      price_data: {
        currency: 'eur',
        product_data: {
          name: item.name,
          images: item.image ? [item.image] : [],
        },
        unit_amount: item.price, // Already in cents
      },
      quantity: item.quantity,
    }));
    console.log('Line items created:', lineItems.length);

    // Add shipping as line item if needed
    if (shippingCost > 0) {
      lineItems.push({
        price_data: {
          currency: 'eur',
          product_data: {
            name: 'Shipping',
          },
          unit_amount: shippingCost,
        },
        quantity: 1,
      });
      console.log('Shipping added to line items');
    }

    // Create Stripe checkout session
    console.log('Creating Stripe checkout session...');
    console.log('Session config - mode:', 'payment');
    console.log('Session config - currency:', 'eur');
    console.log('Session config - line items count:', lineItems.length);
    
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${new URL(request.url).origin}/order-confirmation?session_id={CHECKOUT_SESSION_ID}&order_id=${orderId}`,
      cancel_url: `${new URL(request.url).origin}/checkout?canceled=true`,
      customer_email: customerEmail,
      metadata: {
        orderId: orderId,
        shippingAddress: JSON.stringify(shippingAddress),
      },
      shipping_address_collection: {
        allowed_countries: ['US', 'CA', 'GB', 'AU', 'DE', 'FR', 'AZ', 'TR'],
      },
    });
    
    console.log('✅ Stripe session created successfully!');
    console.log('Session ID:', session.id);
    console.log('Session URL exists:', !!session.url);
    console.log('Session URL:', session.url);
    console.log('Session status:', session.status);
    console.log('Session mode:', session.mode);
    console.log('Session payment_method_types:', session.payment_method_types);
    console.log('Session success_url:', session.success_url);
    console.log('Session cancel_url:', session.cancel_url);
    console.log('=== CHECKOUT SESSION DEBUGGING END ===');

    return new Response(JSON.stringify({ sessionId: session.id }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });

  } catch (error) {
    console.error('=== ERROR DEBUGGING ===');
    console.error('Error type:', typeof error);
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    console.error('Error type field:', error.type);
    console.error('Full error object:', error);
    console.error('Error stack:', error.stack);
    console.error('=== ERROR DEBUGGING END ===');
    
    return new Response(JSON.stringify({ 
      error: error.message || 'Failed to create checkout session',
      errorType: error.type || 'unknown',
      errorCode: error.code || 'unknown'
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
  console.log('Request method:', context.request.method);
  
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