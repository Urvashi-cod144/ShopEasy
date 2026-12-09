
import { useState } from 'react';
import { Link } from 'react-router-dom';
import orderService from '../services/orderService';

// Load Razorpay Checkout
const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';

    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
};

function Cart({
  cart,
  removeFromCart,
  updateQuantity,
  user,
  onOrderPlaced
}) {
  const [shippingAddress, setShippingAddress] = useState({
    fullName: user?.name || '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postalCode: ''
  });

  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const totalPrice = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const handleAddressChange = (e) => {
    setShippingAddress({
      ...shippingAddress,
      [e.target.name]: e.target.value
    });
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!user) {
      setMessage('Please login before placing an order.');
      return;
    }

    if (cart.length === 0) {
      setMessage('Your cart is empty.');
      return;
    }

    const orderItems = cart.map((item) => ({
      productId: String(item.id),
      quantity: item.quantity
    }));

    const orderData = {
      items: orderItems,
      shippingAddress
    };

    try {
      setLoading(true);

      // OPTION 1: CASH ON DELIVERY
      if (paymentMethod === 'cod') {
        const response = await orderService.createOrder(orderData);

        console.log('COD ORDER SUCCESS:', response);

        setMessage(
          `Order placed successfully! Order ID: ${response.order._id}`
        );

        onOrderPlaced(cart);
        setLoading(false);
        return;
      }

      // OPTION 2: RAZORPAY ONLINE PAYMENT
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error(
          'Unable to load Razorpay. Please check your internet connection.'
        );
      }

      // Create Razorpay order through backend
      const paymentOrder =
        await orderService.createRazorpayOrder(orderItems);

      console.log('RAZORPAY ORDER:', paymentOrder);

      const options = {
        key: paymentOrder.keyId,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        name: 'ShopKart',
        description: 'Shopping Cart Payment',
        order_id: paymentOrder.razorpayOrderId,

        prefill: {
          name: shippingAddress.fullName,
          email: user.email || '',
          contact: shippingAddress.phone
        },

        theme: {
          color: '#2874f0'
        },

        handler: async (paymentResponse) => {
          try {
            // Verify payment through backend
            const verificationData = {
              ...paymentResponse,
              items: orderItems,
              shippingAddress
            };

            const result =
              await orderService.verifyRazorpayPayment(
                verificationData
              );

            console.log('PAYMENT VERIFIED:', result);

            setMessage(
              `Payment successful! Order ID: ${result.order._id}`
            );

            onOrderPlaced(cart);

          } catch (error) {
            console.error('PAYMENT VERIFICATION ERROR:', error);

            setMessage(
              error.response?.data?.message ||
              'Payment verification failed. Please contact support.'
            );

          } finally {
            setLoading(false);
          }
        },

        modal: {
          ondismiss: () => {
            setLoading(false);
            setMessage('Payment window closed. Your order was not confirmed.');
          }
        }
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on('payment.failed', (response) => {
        console.error('PAYMENT FAILED:', response.error);

        setMessage(
          response.error?.description || 'Payment failed. Please try again.'
        );

        setLoading(false);
      });

      razorpay.open();

    } catch (error) {
      console.error('CHECKOUT ERROR:', error);

      setMessage(
        error.response?.data?.message ||
        error.message ||
        'Unable to place your order. Please try again.'
      );

      setLoading(false);
    }
  };

  return (
    <section className="cart-section">

      <h2>Shopping Cart</h2>

      {message && (
        <p className="checkout-message">{message}</p>
      )}

      {cart.length === 0 ? (
        <div className="empty-cart">
          <h3>Your cart is empty!</h3>

          <p>Add some products to continue shopping.</p>

          <Link to="/" className="continue-btn">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <>
          {cart.map((item) => (
            <div className="cart-item" key={item.id}>

              <img
                src={item.image}
                alt={item.name}
              />

              <div className="cart-details">

                <h3>{item.name}</h3>

                <p>Price: ₹{item.price}</p>

                <p>Available Stock: {item.stock}</p>

                <div className="quantity-controls">

                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, -1)}
                  >
                    -
                  </button>

                  <span>{item.quantity}</span>

                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, 1)}
                    disabled={item.quantity >= item.stock}
                  >
                    +
                  </button>

                </div>

                <p>
                  Subtotal: ₹{item.price * item.quantity}
                </p>

              </div>

              <button
                type="button"
                className="remove-btn"
                onClick={() => removeFromCart(item.id)}
              >
                Remove
              </button>

            </div>
          ))}

          <div className="cart-summary">
            <h3>Total: ₹{totalPrice}</h3>
          </div>

          {user ? (
            <div className="checkout-form-container">

              <h2>Shipping Details</h2>

              <form onSubmit={handleCheckout}>

                <label>Full Name</label>
                <input
                  name="fullName"
                  value={shippingAddress.fullName}
                  onChange={handleAddressChange}
                  required
                />

                <label>Phone Number</label>
                <input
                  name="phone"
                  type="tel"
                  value={shippingAddress.phone}
                  onChange={handleAddressChange}
                  required
                />

                <label>Address</label>
                <textarea
                  name="address"
                  value={shippingAddress.address}
                  onChange={handleAddressChange}
                  required
                />

                <label>City</label>
                <input
                  name="city"
                  value={shippingAddress.city}
                  onChange={handleAddressChange}
                  required
                />

                <label>State</label>
                <input
                  name="state"
                  value={shippingAddress.state}
                  onChange={handleAddressChange}
                  required
                />

                <label>Postal Code</label>
                <input
                  name="postalCode"
                  value={shippingAddress.postalCode}
                  onChange={handleAddressChange}
                  required
                />

                
<h3>Choose Payment Method</h3>

<div className="payment-options">

  <div className="payment-option">
    <input
      type="radio"
      id="cod"
      name="paymentMethod"
      value="cod"
      checked={paymentMethod === 'cod'}
      onChange={(e) => setPaymentMethod(e.target.value)}
    />

    <label htmlFor="cod">
      Cash on Delivery (COD)
    </label>
  </div>

  <div className="payment-option">
    <input
      type="radio"
      id="razorpay"
      name="paymentMethod"
      value="razorpay"
      checked={paymentMethod === 'razorpay'}
      onChange={(e) => setPaymentMethod(e.target.value)}
    />

    <label htmlFor="razorpay">
      Pay Online (Razorpay)
    </label>
  </div>

</div>

                <button
                  type="submit"
                  className="checkout-btn"
                  disabled={loading}
                >
                  {loading
                    ? 'Please wait...'
                    : paymentMethod === 'cod'
                      ? 'Place COD Order'
                      : 'Pay Online'}
                </button>

              </form>

            </div>
          ) : (
            <div className="checkout-form-container">
              <p>Please login to place your order.</p>

              <Link to="/login" className="continue-btn">
                Login
              </Link>
            </div>
          )}

        </>
      )}

    </section>
  );
}

export default Cart;
