import Stripe from 'stripe';

// Initialize Turso database function (using environment variables)
async function getTursoDb(env) {
  const { createClient } = await import('@libsql/client');
  
  return createClient({
    url: env.VITE_TURSO_DATABASE_URL,
    authToken: env.VITE_TURSO_AUTH_TOKEN
  });
}

// Update order status in database
async function updateOrderStatus(orderId, status, env) {
  const db = await getTursoDb(env);
  
  try {
    console.log(`Updating order status for order: ${orderId} to ${status}`);
    
    // Update order status directly using order ID
    const result = await db.execute({
      sql: 'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      args: [status, orderId]
    });
    
    console.log('Order update result:', result);
    return result;
  } catch (error) {
    console.error('Error updating order status:', error);
    throw error;
  }
}

// Create payment intent record in database
async function createPaymentIntentRecord(paymentIntentId, orderId, amount, status) {
  const db = await getTursoDb();
  
  try {
    const result = await db.execute({
      sql: 'INSERT INTO payment_intents (stripe_payment_intent_id, order_id, amount, status, created_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)',
      args: [paymentIntentId, orderId, amount, status]
    });
    
    return result;
  } catch (error) {
    console.error('Error creating payment intent record:', error);
    // Don't throw - this is not critical
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    console.log('Webhook received');

    // Initialize Stripe
    const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
      apiVersion: '2023-10-16',
    });

    // Get raw body for signature verification
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    // Webhook secret from environment variable
    const webhookSecret = env.STRIPE_WEBHOOK_SECRET || 'whsec_6RK5n1GkNagcF38W6Kak8NeT9Vo0EZcJ';

    let event;
    
    try {
      // Verify webhook signature
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
      console.log('Webhook signature verified:', event.type);
    } catch (err) {
      console.error('Webhook signature verification failed:', err.message);
      return new Response(`Webhook Error: ${err.message}`, { status: 400 });
    }

    // Handle the event
    switch (event.type) {
      case 'payment_intent.succeeded':
        {
          const paymentIntent = event.data.object;
          console.log('Payment succeeded:', paymentIntent.id);
          
          // Extract order ID from metadata
          const orderId = paymentIntent.metadata.orderId;
          
          if (orderId) {
            // Update order status to 'processing'
            await updateOrderStatus(orderId, 'processing', env);
            
            // Create payment intent record
            await createPaymentIntentRecord(
              paymentIntent.id, 
              orderId, 
              paymentIntent.amount, 
              'succeeded'
            );
            
            console.log(`Order ${orderId} marked as processing`);
          }
        }
        break;

      case 'payment_intent.payment_failed':
        {
          const paymentIntent = event.data.object;
          console.log('Payment failed:', paymentIntent.id);
          
          const orderId = paymentIntent.metadata.orderId;
          
          if (orderId) {
            // Update order status to 'cancelled'
            await updateOrderStatus(orderId, 'cancelled', env);
            
            // Create payment intent record
            await createPaymentIntentRecord(
              paymentIntent.id, 
              orderId, 
              paymentIntent.amount, 
              'failed'
            );
            
            console.log(`Order ${orderId} marked as cancelled`);
          }
        }
        break;

      case 'payment_intent.created':
        {
          const paymentIntent = event.data.object;
          console.log('Payment intent created:', paymentIntent.id);
          
          const orderId = paymentIntent.metadata.orderId;
          
          if (orderId) {
            // Create payment intent record
            await createPaymentIntentRecord(
              paymentIntent.id, 
              orderId, 
              paymentIntent.amount, 
              'created'
            );
          }
        }
        break;

      case 'checkout.session.completed':
        {
          const session = event.data.object;
          console.log('Checkout session completed:', session.id);
          
          const orderId = session.metadata.orderId;
          
          if (orderId) {
            // Update order status to 'processing' - payment successful
            await updateOrderStatus(orderId, 'processing', env);
            
            // Create payment intent record if payment_intent exists
            if (session.payment_intent) {
              await createPaymentIntentRecord(
                session.payment_intent, 
                orderId, 
                session.amount_total, 
                'succeeded'
              );
            }
            
            console.log(`Order ${orderId} marked as processing (checkout completed)`);
          }
        }
        break;

      case 'checkout.session.expired':
        {
          const session = event.data.object;
          console.log('Checkout session expired:', session.id);
          
          const orderId = session.metadata.orderId;
          
          if (orderId) {
            // Update order status to 'cancelled' - session expired
            await updateOrderStatus(orderId, 'cancelled', env);
            
            console.log(`Order ${orderId} marked as cancelled (checkout expired)`);
          }
        }
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    // Return success response
    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });

  } catch (error) {
    console.error('Webhook handler error:', error);
    return new Response(JSON.stringify({ 
      error: 'Webhook handler failed',
      details: error.message 
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }
}

// Handle other HTTP methods
export async function onRequest(context) {
  if (context.request.method === 'POST') {
    return onRequestPost(context);
  } else {
    return new Response('Method not allowed', { 
      status: 405,
      headers: {
        'Allow': 'POST'
      }
    });
  }
}