import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useSocket } from '../hooks/socket';
import LiveOrderMap from '../components/LiveOrderMap';
import LocationPicker from '../components/LocationPicker';

const UserDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [deliveryLocation, setDeliveryLocation] = useState(null);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const socket = useSocket();

  useEffect(() => {
    if (user) {
      fetchOrders();
      fetchItems();
      fetchUserLocation();
      socket.emit('joinUser', user.id);
      
      socket.on('order:updated', (updatedOrder) => {
        setOrders(prev => prev.map(order => 
          order._id === updatedOrder._id ? updatedOrder : order
        ));
      });

      return () => {
        socket.off('order:updated');
      };
    }
  }, [user, socket]);

  // Update selected order when orders change
  useEffect(() => {
    if (selectedOrder) {
      const updatedOrder = orders.find(o => o._id === selectedOrder._id);
      if (updatedOrder) {
        setSelectedOrder(updatedOrder);
      }
    }
  }, [orders, selectedOrder]);

  const fetchOrders = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/orders');
      setOrders(res.data);
    } catch (err) {
      console.error('Error fetching orders:', err);
    }
  };

  const fetchItems = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/items');
      setItems(res.data);
    } catch (err) {
      console.error('Error fetching items:', err);
    }
  };

  const addToCart = (item) => {
    const existing = selectedItems.find(si => si.itemId === item._id);
    if (existing) {
      setSelectedItems(selectedItems.map(si =>
        si.itemId === item._id
          ? { ...si, quantity: si.quantity + 1 }
          : si
      ));
    } else {
      setSelectedItems([...selectedItems, {
        itemId: item._id,
        name: item.name,
        price: item.price,
        quantity: 1,
      }]);
    }
  };

  const updateQuantity = (itemId, quantity) => {
    if (quantity <= 0) {
      setSelectedItems(selectedItems.filter(si => si.itemId !== itemId));
    } else {
      setSelectedItems(selectedItems.map(si =>
        si.itemId === itemId ? { ...si, quantity } : si
      ));
    }
  };

  const fetchUserLocation = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/auth/me');
      if (res.data.location) {
        setDeliveryLocation(res.data.location);
        setDeliveryAddress(res.data.location.address || '');
      }
    } catch (err) {
      console.error('Error fetching user location:', err);
    }
  };

  const updateUserLocation = async (location) => {
    try {
      await axios.patch('http://localhost:3000/api/auth/location', {
        address: deliveryAddress,
        latitude: location.latitude,
        longitude: location.longitude,
      });
      setDeliveryLocation(location);
      setShowLocationPicker(false);
    } catch (err) {
      alert('Error updating location: ' + (err.response?.data?.message || err.message));
    }
  };

  const updateLiveLocation = async (orderId, latitude, longitude) => {
    try {
      await axios.post(`http://localhost:3000/api/orders/${orderId}/live-location`, {
        latitude,
        longitude,
      });
    } catch (err) {
      console.error('Error updating live location:', err);
    }
  };

  const createOrder = async () => {
    if (selectedItems.length === 0) {
      alert('Please select at least one item');
      return;
    }

    if (!deliveryLocation || !deliveryLocation.latitude || !deliveryLocation.longitude) {
      alert('Please set your delivery location first!');
      setShowLocationPicker(true);
      return;
    }

    setLoading(true);
    try {
      const orderItems = selectedItems.map(si => ({
        itemId: si.itemId,
        quantity: si.quantity,
      }));
      
      await axios.post('http://localhost:3000/api/orders', { 
        items: orderItems,
        deliveryLocation: {
          address: deliveryAddress,
          latitude: deliveryLocation.latitude,
          longitude: deliveryLocation.longitude,
        }
      });
      setSelectedItems([]);
      fetchOrders();
      alert('Order created successfully!');
    } catch (err) {
      alert('Error creating order: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      placed: 'bg-yellow-100 text-yellow-800',
      accepted: 'bg-blue-100 text-blue-800',
      picked: 'bg-purple-100 text-purple-800',
      in_transit: 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-green-100 text-green-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const totalPrice = selectedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <h1 className="text-2xl font-bold text-gray-900">Order Tracking</h1>
            <div className="flex items-center gap-4">
              <span className="text-gray-700">Welcome, {user?.name}</span>
              <button
                onClick={logout}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Location Setup */}
        {(!deliveryLocation || !deliveryLocation.latitude) && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <div className="flex justify-between items-center">
              <div>
                <p className="font-semibold text-yellow-800">Set Your Delivery Location</p>
                <p className="text-sm text-yellow-700">Please set your delivery location to create orders</p>
              </div>
              <button
                onClick={() => setShowLocationPicker(true)}
                className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700"
              >
                Set Location
              </button>
            </div>
          </div>
        )}

        {/* Location Picker Modal */}
        {showLocationPicker && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold">Set Your Delivery Location</h3>
                <button
                  onClick={() => setShowLocationPicker(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              <LocationPicker
                onLocationSelect={updateUserLocation}
                initialLocation={deliveryLocation}
                address={deliveryAddress}
                onAddressChange={setDeliveryAddress}
              />
            </div>
          </div>
        )}

        {/* Live Map Modal */}
        {selectedOrder && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold">Live Order Tracking - #{selectedOrder._id.slice(-6)}</h3>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              <LiveOrderMap
                order={selectedOrder}
                userRole="user"
                socket={socket}
                onLocationUpdate={updateLiveLocation}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Items Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Available Items</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map(item => (
                  <div key={item._id} className="border rounded-lg p-4 hover:shadow-md transition">
                    <h3 className="font-semibold text-lg">{item.name}</h3>
                    {item.description && (
                      <p className="text-gray-600 text-sm mt-1">{item.description}</p>
                    )}
                    <div className="mt-2 flex justify-between items-center">
                      <span className="text-lg font-bold text-indigo-600">${item.price}</span>
                      <span className="text-sm text-gray-500">Stock: {item.stock}</span>
                    </div>
                    <button
                      onClick={() => addToCart(item)}
                      disabled={item.stock === 0}
                      className="mt-3 w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                    >
                      {item.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                  </div>
                ))}
              </div>
              {items.length === 0 && (
                <p className="text-center text-gray-500 py-8">No items available</p>
              )}
            </div>
          </div>

          {/* Cart Section */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-6 sticky top-4">
              <h2 className="text-xl font-semibold mb-4">Cart</h2>
              {selectedItems.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Your cart is empty</p>
              ) : (
                <>
                  <div className="space-y-3 mb-4">
                    {selectedItems.map(item => (
                      <div key={item.itemId} className="flex justify-between items-center border-b pb-2">
                        <div className="flex-1">
                          <p className="font-medium">{item.name}</p>
                          <p className="text-sm text-gray-500">${item.price} x {item.quantity}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateQuantity(item.itemId, item.quantity - 1)}
                            className="px-2 py-1 bg-gray-200 rounded"
                          >
                            -
                          </button>
                          <span className="w-8 text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.itemId, item.quantity + 1)}
                            className="px-2 py-1 bg-gray-200 rounded"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                    <div className="border-t pt-4">
                      <div className="flex justify-between mb-4">
                        <span className="font-semibold">Total:</span>
                        <span className="font-bold text-lg">${totalPrice.toFixed(2)}</span>
                      </div>
                      {(!deliveryLocation || !deliveryLocation.latitude) && (
                        <button
                          onClick={() => setShowLocationPicker(true)}
                          className="w-full px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 mb-2"
                        >
                          Set Delivery Location
                        </button>
                      )}
                      <button
                        onClick={createOrder}
                        disabled={loading || !deliveryLocation || !deliveryLocation.latitude}
                        className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-gray-300"
                      >
                        {loading ? 'Creating...' : 'Create Order'}
                      </button>
                    </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Orders Section */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">My Orders</h2>
          {orders.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No orders yet</p>
          ) : (
            <div className="space-y-4">
              {orders.map(order => (
                <div key={order._id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-semibold">Order #{order._id.slice(-6)}</p>
                      <p className="text-sm text-gray-500">
                        {new Date(order.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.currentStatus)}`}>
                      {order.currentStatus.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                  <div className="mb-3">
                    <p className="text-sm font-medium mb-2">Items:</p>
                    <ul className="list-disc list-inside space-y-1">
                      {order.items.map((item, idx) => (
                        <li key={idx} className="text-sm text-gray-600">
                          {item.name} - Qty: {item.quantity} - ${item.price} each
                        </li>
                      ))}
                    </ul>
                  </div>
                  {order.dealerId && (
                    <p className="text-sm text-gray-600">
                      Dealer: {order.dealerId.name || 'Assigned'}
                    </p>
                  )}
                  {order.dealerLocation && order.deliveryLocation && (
                    <div className="mt-3">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
                      >
                        View Live Map
                      </button>
                    </div>
                  )}
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-sm text-gray-500">Status History:</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {order.statusHistory.map((status, idx) => (
                        <span key={idx} className="text-xs px-2 py-1 bg-gray-100 rounded">
                          {status.status} by {status.byRole} at {new Date(status.at).toLocaleString()}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
