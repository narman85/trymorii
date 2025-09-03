// Email service using EmailJS (no domain verification needed)
import emailjs from '@emailjs/browser';

interface OrderItem {
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  product_image?: string;
}

interface OrderEmailData {
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  totalAmount: number;
  orderDate: string;
  status: string;
  shippingAddress: {
    firstName: string;
    lastName: string;
    address: string;
    city: string;
    postalCode: string;
    country: string;
    phone: string;
  };
  items: OrderItem[];
}

// Send order confirmation email via EmailJS
export const sendOrderConfirmationEmail = async (orderData: OrderEmailData) => {
  try {
    console.log('Sending order confirmation email to:', orderData.customerEmail);

    // EmailJS template parameters
    const templateParams = {
      to_email: orderData.customerEmail,
      customer_name: orderData.customerName,
      order_number: orderData.orderNumber,
      order_date: new Date(orderData.orderDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      total_amount: orderData.totalAmount.toFixed(2),
      shipping_name: `${orderData.shippingAddress.firstName} ${orderData.shippingAddress.lastName}`,
      shipping_address: `${orderData.shippingAddress.address}, ${orderData.shippingAddress.city}, ${orderData.shippingAddress.postalCode}, ${orderData.shippingAddress.country}`,
      shipping_phone: orderData.shippingAddress.phone,
      items_list: orderData.items.map(item => 
        `${item.product_name} x${item.quantity} - €${item.total_price.toFixed(2)}`
      ).join('\n'),
      status: orderData.status.toUpperCase()
    };

    console.log('Sending EmailJS with params:', templateParams);

    const result = await emailjs.send(
      import.meta.env.VITE_EMAILJS_SERVICE_ID,
      import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
      templateParams,
      import.meta.env.VITE_EMAILJS_PUBLIC_KEY
    );

    console.log('Order confirmation email sent successfully:', result);
    return { success: true, data: result };
  } catch (error) {
    console.error('Failed to send order confirmation email:', error);
    return { success: false, error };
  }
};

// Send order status update email via EmailJS
export const sendOrderStatusEmail = async (orderData: OrderEmailData) => {
  try {
    console.log('Sending order status update email to:', orderData.customerEmail);

    // EmailJS template parameters for status update
    const templateParams = {
      to_email: orderData.customerEmail,
      customer_name: orderData.customerName,
      order_number: orderData.orderNumber,
      status: orderData.status.toUpperCase(),
      total_amount: orderData.totalAmount.toFixed(2),
      update_message: `Your order #${orderData.orderNumber} status has been updated to ${orderData.status.toUpperCase()}.`
    };

    console.log('Sending status update EmailJS with params:', templateParams);

    const result = await emailjs.send(
      import.meta.env.VITE_EMAILJS_SERVICE_ID,
      'template_status',
      templateParams,
      import.meta.env.VITE_EMAILJS_PUBLIC_KEY
    ).then(
      (response) => {
        console.log('EmailJS SUCCESS!', response.status, response.text);
        return response;
      },
      (error) => {
        console.log('EmailJS FAILED...', error);
        throw error;
      }
    );

    console.log('Order status email sent successfully:', result);
    return { success: true, data: result };
  } catch (error) {
    console.error('Failed to send order status email:', error);
    return { success: false, error };
  }
};

// Send vendor notification email when new order is placed
export const sendVendorNotificationEmail = async (orderData: OrderEmailData) => {
  try {
    console.log('Sending vendor notification email for order:', orderData.orderNumber);

    // EmailJS template parameters for vendor notification
    const templateParams = {
      to_email: 'babayev1994@gmail.com', // Vendor email - hardcoded
      vendor_name: 'Vendor',
      order_number: orderData.orderNumber,
      order_date: new Date(orderData.orderDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      customer_name: orderData.customerName,
      customer_email: orderData.customerEmail,
      customer_phone: orderData.shippingAddress.phone,
      shipping_address: `${orderData.shippingAddress.address}, ${orderData.shippingAddress.city}, ${orderData.shippingAddress.postalCode}, ${orderData.shippingAddress.country}`,
      total_amount: orderData.totalAmount.toFixed(2),
      items_list: orderData.items.map(item => 
        `${item.product_name} x${item.quantity} - €${item.total_price.toFixed(2)}`
      ).join('\n'),
      items_detailed: orderData.items.map(item => ({
        name: item.product_name,
        quantity: item.quantity,
        price: item.unit_price.toFixed(2),
        total: item.total_price.toFixed(2)
      }))
    };

    console.log('Sending vendor notification EmailJS with params:', templateParams);

    // Use the same template as order confirmation, just change the recipient
    const result = await emailjs.send(
      import.meta.env.VITE_EMAILJS_SERVICE_ID,
      import.meta.env.VITE_EMAILJS_TEMPLATE_ID, // Same template as customer emails
      templateParams,
      import.meta.env.VITE_EMAILJS_PUBLIC_KEY
    );

    console.log('Vendor notification email sent successfully:', result);
    return { success: true, data: result };
  } catch (error) {
    console.error('Failed to send vendor notification email:', error);
    // Don't throw error - vendor notification failure shouldn't block order
    return { success: false, error };
  }
};

// EmailJS service - No HTML templates needed, using EmailJS dashboard templates