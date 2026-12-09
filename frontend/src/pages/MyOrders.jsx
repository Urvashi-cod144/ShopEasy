
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import orderService from '../services/orderService';

const ORDER_STAGES = [
  'placed',
  'processing',
  'shipped',
  'delivered'
];

function OrderTracking({ status }) {
  const currentIndex = ORDER_STAGES.indexOf(status);

  if (status === 'cancelled') {
    return (
      <div className="order-tracking cancelled">
        <h4>Order Tracking</h4>
        <p>❌ This order has been cancelled.</p>
      </div>
    );
  }

  return (
    <div className="order-tracking">
      <h4>Order Tracking</h4>

      <div className="tracking-steps">
        {ORDER_STAGES.map((stage, index) => (
          <div
            className={`tracking-step ${
              index <= currentIndex ? 'completed' : ''
            }`}
            key={stage}
          >
            <div className="tracking-circle">
              {index < currentIndex ? '✓' : index + 1}
            </div>

            <span>
              {stage.charAt(0).toUpperCase() + stage.slice(1)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch customer's orders
  useEffect(() => {
    let isMounted = true;

    const fetchOrders = async () => {
      try {
        setLoading(true);
        setError('');

        const data = await orderService.getMyOrders();

        if (isMounted) {
          setOrders(data.orders || []);
        }

      } catch (err) {
        console.error('Fetch Orders Error:', err);

        if (isMounted) {
          setError(
            err.response?.data?.message ||
            'Unable to load your orders.'
          );
        }

      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchOrders();

    return () => {
      isMounted = false;
    };
  }, []);

  // Format order date
  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <section className="my-orders-page">
        <h2>My Orders</h2>
        <p>Loading your orders...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="my-orders-page">
        <h2>My Orders</h2>
        <p className="orders-error">{error}</p>

        <Link to="/" className="continue-btn">
          Back to Shopping
        </Link>
      </section>
    );
  }

  return (
    <section className="my-orders-page">

      <h1>My Orders</h1>

      <p className="orders-subtitle">
        View and track your previous purchases.
      </p>

      {orders.length === 0 ? (
        <div className="empty-orders">
          <h2>No Orders Yet!</h2>

          <p>
            You have not placed any orders yet.
          </p>

          <Link to="/" className="continue-btn">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="orders-list">

          {orders.map((order) => (

            <div className="order-card" key={order._id}>

              <div className="order-header">

                <div>
                  <h3>Order Details</h3>

                  <p>
                    Order ID: {order._id}
                  </p>

                  <p>
                    Date: {formatDate(order.createdAt)}
                  </p>
                </div>

                <span
                  className={`order-status ${order.status}`}
                >
                  {order.status}
                </span>
                <OrderTracking status={order.status} />

              </div>

              <div className="order-items">

                {order.items.map((item, index) => (

                  <div
                    className="order-product"
                    key={`${order._id}-${index}`}
                  >

                    <img
                      src={item.image}
                      alt={item.name}
                    />

                    <div className="order-product-info">

                      <h4>{item.name}</h4>

                      <p>Price: ₹{item.price}</p>

                      <p>Quantity: {item.quantity}</p>

                      <p>
                        Subtotal: ₹{item.price * item.quantity}
                      </p>

                    </div>

                  </div>

                ))}

              </div>

              <div className="order-footer">

                <div>
                  <strong>Total Amount:</strong>
                  <span> ₹{order.totalAmount}</span>
                </div>

                <div>
                  <strong>Payment:</strong>
                  <span> Cash on Delivery</span>
                </div>

              </div>

              <div className="order-shipping">

                <h4>Delivery Address</h4>

                <p>
                  {order.shippingAddress.fullName}
                </p>

                <p>
                  {order.shippingAddress.address},
                  {' '}{order.shippingAddress.city},
                  {' '}{order.shippingAddress.state}
                </p>

                <p>
                  PIN: {order.shippingAddress.postalCode}
                </p>

              </div>

            </div>

          ))}

        </div>
      )}

    </section>
  );
}

export default MyOrders;
