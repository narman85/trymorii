import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

// Initialize Stripe
const stripePromise = loadStripe('pk_live_51Q3Ly1H2ZZidYodhRWBt1DFErMsX1zbc7j6g7BQi9vzxkQqBOvNoTWrB4updPKPo2jAY3BNbpWFeHmLSdIYsnhPt00Siy5n4J3');

interface PaymentFormProps {
  amount: number;
  customerEmail: string;
  customerName: string;
  onSuccess: (paymentIntentId: string) => void;
  onError: (error: string) => void;
}

function PaymentForm({ amount, customerEmail, customerName, onSuccess, onError }: PaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const handlePayment = async () => {
    console.log('🎯 Starting payment process...');
    
    if (!stripe || !elements) {
      console.error('Stripe not loaded');
      setErrorMessage('Payment system not ready');
      return;
    }

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      console.error('Card element not found');
      setErrorMessage('Card input not found');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      // Step 1: Create payment intent
      console.log('Creating payment intent...');
      const response = await fetch('/api/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          orderId: 'temp-' + Date.now(),
          customerEmail,
          customerName,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create payment');
      }

      const { clientSecret } = await response.json();
      console.log('Got client secret');

      // Step 2: Confirm payment
      console.log('Confirming payment...');
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            email: customerEmail,
            name: customerName,
          },
        },
      });

      if (error) {
        console.error('Payment error:', error);
        setErrorMessage(error.message || 'Payment failed');
        onError(error.message || 'Payment failed');
      } else if (paymentIntent) {
        console.log('Payment successful!', paymentIntent.id);
        onSuccess(paymentIntent.id);
      }
    } catch (err: any) {
      console.error('Unexpected error:', err);
      setErrorMessage(err.message || 'An error occurred');
      onError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-3 border rounded-lg">
        <CardElement
          options={{
            style: {
              base: {
                fontSize: '16px',
                color: '#424770',
                '::placeholder': {
                  color: '#aab7c4',
                },
              },
              invalid: {
                color: '#9e2146',
              },
            },
          }}
        />
      </div>

      {errorMessage && (
        <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">
          {errorMessage}
        </div>
      )}

      <Button
        onClick={handlePayment}
        disabled={!stripe || loading}
        className="w-full bg-red-600 hover:bg-red-700 text-white"
      >
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : (
          `Pay €${amount.toFixed(2)}`
        )}
      </Button>
    </div>
  );
}

export function SimpleStripePayment(props: PaymentFormProps) {
  return (
    <Elements stripe={stripePromise}>
      <PaymentForm {...props} />
    </Elements>
  );
}