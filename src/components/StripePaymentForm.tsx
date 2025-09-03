import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';
import { createPaymentIntent } from '@/services/stripe';
import { toast } from 'sonner';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

interface PaymentFormProps {
  orderData: {
    items: Array<{
      name: string;
      price: number;
      quantity: number;
      image?: string;
    }>;
    orderId: string;
    customerEmail: string;
    shippingAddress: any;
  };
  onPaymentSuccess: () => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

const PaymentForm: React.FC<PaymentFormProps> = ({ 
  orderData, 
  onPaymentSuccess, 
  loading, 
  setLoading 
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [clientSecret, setClientSecret] = useState<string>('');
  const [paymentReady, setPaymentReady] = useState(false);

  useEffect(() => {
    // Only create PaymentIntent when we have valid shipping data
    if (orderData.shippingAddress.firstName && 
        orderData.shippingAddress.lastName && 
        orderData.shippingAddress.email && 
        orderData.shippingAddress.phone && 
        orderData.shippingAddress.address && 
        orderData.shippingAddress.city) {
      setPaymentReady(false);
      createPaymentIntent(orderData).then(result => {
        if (result.success && result.clientSecret) {
          setClientSecret(result.clientSecret);
          setPaymentReady(true);
        } else {
          console.error('Payment intent creation failed:', result.error);
          toast.error('Failed to initialize payment');
        }
      }).catch(error => {
        console.error('Payment intent error:', error);
        toast.error('Payment initialization error');
      });
    } else {
      // Clear payment ready state if form is incomplete
      setPaymentReady(false);
      setClientSecret('');
    }
  }, [orderData.shippingAddress.firstName, orderData.shippingAddress.lastName, 
      orderData.shippingAddress.email, orderData.shippingAddress.phone, 
      orderData.shippingAddress.address, orderData.shippingAddress.city]);

  const handleSubmit = async () => {
    if (!stripe || !elements || !clientSecret || !paymentReady) {
      toast.error('Payment system not ready. Please wait...');
      return;
    }

    setLoading(true);

    const card = elements.getElement(CardElement);
    if (!card) {
      toast.error('Please enter card details');
      setLoading(false);
      return;
    }

    // Confirm payment
    const { error, paymentIntent } = await stripe.confirmCardPayment(
      clientSecret,
      {
        payment_method: {
          card: card,
          billing_details: {
            email: orderData.customerEmail,
            name: `${orderData.shippingAddress.firstName} ${orderData.shippingAddress.lastName}`,
          },
        },
      }
    );

    setLoading(false);

    if (error) {
      toast.error(error.message || 'Payment failed');
    } else if (paymentIntent?.status === 'succeeded') {
      toast.success('Payment successful!');
      onPaymentSuccess();
    }
  };

  const cardStyle = {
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
  };

  return (
    <div>
      <div className="mb-4">
        <label className="block text-sm font-medium mb-2">Card Details</label>
        <div className="p-3 border border-gray-300 rounded-lg">
          <CardElement options={cardStyle} />
        </div>
      </div>
      
      <Button 
        onClick={handleSubmit}
        disabled={!stripe || loading || !clientSecret || !paymentReady}
        className="w-full bg-red-600 hover:bg-red-700 text-white"
      >
        {loading ? 'Processing...' : paymentReady ? 'Pay Now' : 'Loading...'}
      </Button>
      
      {!paymentReady && (
        <p className="text-sm text-gray-500 mt-2">
          💡 Fill in all shipping fields above to enable payment
        </p>
      )}
    </div>
  );
};

interface StripePaymentFormProps {
  orderData: {
    items: Array<{
      name: string;
      price: number;
      quantity: number;
      image?: string;
    }>;
    orderId: string;
    customerEmail: string;
    shippingAddress: any;
  };
  onPaymentSuccess: () => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

const StripePaymentForm: React.FC<StripePaymentFormProps> = (props) => {
  return (
    <Elements stripe={stripePromise}>
      <PaymentForm {...props} />
    </Elements>
  );
};

export default StripePaymentForm;