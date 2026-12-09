
import { useEffect, useState } from 'react';
import orderService from '../services/orderService';

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await orderService.getAllOrders();

      setOrders(response.orders || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to fetch orders.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = (orderId, status) => {
    setOrders((prevOrders) =>
      prevOrders.map((order) =>
        order._id === orderId
          ? { ...order, selectedStatus: status }
          : order
      )
    );
  };

  const handleUpdateStatus = async (order) => {
    try {
      setUpdatingId(order._id);

      await orderService.updateOrderStatus(
        order._id,
        order.selectedStatus || order.status
      );

      alert('Order status updated successfully!');
      await fetchOrders();
    } catch (err) {
      alert(
        err.response?.data?.message ||
        'Failed to update order status.'
      );
    } finally {
      setUpdatingId('');
    }
  };

  if (loading) {
    return <h2>Loading orders...</h2>;
  }

  return (
    <div className="admin-orders-page">
      <h1>Manage Orders</h1>

      {error && <p className="error-message">{error}</p>}

      {orders.length === 0 ? (
        <p>No orders found.</p>
      ) : (
        orders.map((order) => (
          <div className="admin-order-card" key={order._id}>
            <div className="admin-order-header">
              <h3>Order ID: {order._id}</h3>
              <span>{order.status}</span>
            </div>

            <p>
              <strong>Customer:</strong>{' '}
              {order.user?.name || 'Customer'}
            </p>

            <p>
              <strong>Email:</strong>{' '}
              {order.user?.email || 'Not available'}
            </p>

            <p>
              <strong>Date:</strong>{' '}
              {new Date(order.createdAt).toLocaleDateString()}
            </p>

            <h4>Ordered Products</h4>

            {order.items?.map((item, index) => (
              <div key={index} className="admin-ordered-product">
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.name}
                    width="60"
                  />
                )}

                <div>
                  <p>{item.name}</p>
                  <p>Quantity: {item.quantity}</p>
                  <p>Price: ₹{item.price}</p>
                </div>
              </div>
            ))}

            <h3>Total: ₹{order.totalAmount}</h3>

            <div className="status-update">
              <select
                value={order.selectedStatus || order.status}
                onChange={(e) =>
                  handleStatusChange(order._id, e.target.value)
                }
              >
                <option value="placed">Placed</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <button
                onClick={() => handleUpdateStatus(order)}
                disabled={updatingId === order._id}
              >
                {updatingId === order._id
                  ? 'Updating...'
                  : 'Update Status'}
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default AdminOrders;
