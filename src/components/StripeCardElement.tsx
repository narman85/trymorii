import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Lock } from 'lucide-react';

// Stripe public key - LIVE key
const stripePromise = loadStripe('pk_live_51Q3Ly1H2ZZidYodhRWBt1DFErMsX1zbc7j6g7BQi9vzxkQqBOvNoTWrB4updPKPo2jAY3BNbpWFeHmLSdIYsnhPt00Siy5n4J3');

// Log when Stripe is loading
stripePromise.then((stripe) => {
  if (stripe) {
    console.log('✅ Stripe SDK loaded successfully');
  } else {
    console.error('❌ Failed to load Stripe SDK');
  }
});

interface CheckoutFormProps {
  onSuccess: (paymentIntentId: string) => void;
  onError: (error: string) => void;
  amount: number;
  orderId: string;
  customerEmail: string;
  customerName: string;
}

const CheckoutForm: React.FC<CheckoutFormProps> = ({
  onSuccess,
  onError,
  amount,
  orderId,
  customerEmail,
  customerName,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (stripe && elements) {
      console.log('✅ Stripe and Elements loaded');
      setIsReady(true);
    } else {
      console.log('⏳ Waiting for Stripe to load...');
    }
  }, [stripe, elements]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    
    console.log('🔍 STRIPE FORM - Submit started');
    console.log('🔍 Form event:', event);
    console.log('🔍 Stripe ready:', !!stripe);
    console.log('🔍 Elements ready:', !!elements);

    if (!stripe || !elements) {
      console.error('❌ Stripe or Elements not loaded');
      setMessage('Payment system not ready. Please refresh the page.');
      return;
    }

    setIsProcessing(true);
    setMessage(null);

    try {
      console.log('🔍 Creating payment intent with:', {
        amount,
        orderId,
        customerEmail,
        customerName
      });

      // Create payment intent on server
      const response = await fetch('/api/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amount, // Already in EUR, will be converted to cents on server
          orderId,
          customerEmail,
          customerName,
        }),
      });

      console.log('🔍 Response status:', response.status);
      const data = await response.json();
      console.log('🔍 Response data:', data);

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create payment intent');
      }

      const { clientSecret } = data;
      console.log('🔍 Got client secret:', clientSecret ? 'Yes' : 'No');

      if (!clientSecret) {
        throw new Error('No client secret received from server');
      }

      // Confirm payment with card element
      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        console.error('❌ Card element not found');
        throw new Error('Card element not found');
      }

      console.log('🔍 Confirming card payment with client secret...');
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            email: customerEmail,
            name: customerName,
          },
        },
        receipt_email: customerEmail,
      });

      if (error) {
        console.error('❌ Payment error:', error);
        setMessage(error.message || 'Payment failed');
        onError(error.message || 'Payment failed');
      } else if (paymentIntent) {
        console.log('✅ Payment successful!', paymentIntent.id);
        setMessage('Payment successful!');
        onSuccess(paymentIntent.id);
      }
    } catch (error: any) {
      console.error('❌ Unexpected error:', error);
      setMessage(error.message || 'An unexpected error occurred');
      onError(error.message || 'An unexpected error occurred');
    } finally {
      setIsProcessing(false);
    }
  };

  const cardStyle = {
    style: {
      base: {
        color: '#32325d',
        fontFamily: 'Arial, sans-serif',
        fontSmoothing: 'antialiased',
        fontSize: '16px',
        '::placeholder': {
          color: '#9ca3af',
        },
      },
      invalid: {
        color: '#dc2626',
        iconColor: '#dc2626',
      },
    },
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" id="stripe-payment-form">
      <div className="p-4 border rounded-lg bg-gray-50">
        <div className="flex items-center gap-2 mb-3">
          <Lock className="w-4 h-4 text-gray-500" />
          <span className="text-sm text-gray-600">Secure payment</span>
        </div>
        <CardElement 
          id="card-element"
          options={cardStyle}
          className="p-3 bg-white border rounded"
          onChange={(event) => {
            if (event.error) {
              setMessage(event.error.message);
            } else {
              setMessage(null);
            }
          }}
        />
      </div>

      {message && (
        <Alert className={message.includes('successful') ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}>
          <AlertDescription className={message.includes('successful') ? 'text-green-800' : 'text-red-800'}>
            {message}
          </AlertDescription>
        </Alert>
      )}

      <Button
        type="submit"
        form="stripe-payment-form"
        disabled={!isReady || isProcessing}
        className="w-full bg-red-600 hover:bg-red-700 text-white py-3 disabled:bg-gray-400"
        onClick={(e) => {
          console.log('🔍 Button clicked');
          // Don't prevent default, let form handle it
        }}
      >
        {!isReady ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading payment system...
          </>
        ) : isProcessing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing payment...
          </>
        ) : (
          `Pay €${amount.toFixed(2)}`
        )}
      </Button>

      <p className="text-xs text-center text-gray-500">
        Your payment information is secure and encrypted
      </p>
    </form>
  );
};

interface StripeCardElementProps {
  onSuccess: (paymentIntentId: string) => void;
  onError: (error: string) => void;
  amount: number;
  orderId: string;
  customerEmail: string;
  customerName: string;
}

export const StripeCardElement: React.FC<StripeCardElementProps> = (props) => {
  return (
    <Elements stripe={stripePromise}>
      <CheckoutForm {...props} />
    </Elements>
  );
};