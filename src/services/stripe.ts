import { getStripe } from '@/lib/stripe';

// Create Payment Intent for Stripe Elements
export const createPaymentIntent = async (orderData: {
  items: Array<{
    name: string;
    price: number;
    quantity: number;
    image?: string;
  }>;
  orderId: string;
  customerEmail: string;
  shippingAddress: any;
}) => {
  try {
    const response = await fetch('/api/create-payment-intent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        items: orderData.items.map(item => ({
          name: item.name,
          price: Math.round(item.price * 100), // Convert to cents
          quantity: item.quantity,
          image: item.image
        })),
        orderId: orderData.orderId,
        customerEmail: orderData.customerEmail,
        shippingAddress: orderData.shippingAddress
      }),
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Failed to create payment intent');
    }

    return { success: true, clientSecret: data.clientSecret };
    
  } catch (error) {
    console.error('Error creating payment intent:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
};