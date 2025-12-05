import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useSocket } from '../hooks/socket';
import LiveOrderMap from '../components/LiveOrderMap';
import LocationPicker from '../components/LocationPicker';

const DealerDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [summary, setSummary] = useState({});
  const [myItems, setMyItems] = useState([]);
  const [activeTab, setActiveTab] = useState('pending');
  const [showItemForm, setShowItemForm] = useState(false);
  const [itemForm, setItemForm] = useState({ name: '', description: '', price: '', stock: '' });
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [dealerLocation, setDealerLocation] = useState(null);
  const [dealerAddress, setDealerAddress] = useState('');
  const socket = useSocket();

  useEffect(() => {
    if (user) {
      fetchPendingOrders();
      fetchMyOrders();
      fetchSummary();
      fetchMyItems();
      fetchDealerLocation();
      socket.emit('joinDealer');

      socket.on('order:created', (newOrder) => {
        setPendingOrders(prev => [newOrder, ...prev]);
      });

      socket.on('order:updated', (updatedOrder) => {
        setPendingOrders(prev => prev.filter(order => order._id !== updatedOrder._id));
        setMyOrders(prev => prev.map(order =>
          order._id === updatedOrder._id ? updatedOrder : order
        ));
        fetchSummary();
      });

      return () => {
        socket.off('order:created');
        socket.off('order:updated');
      };
    }
  }, [user, socket]);

  const fetchPendingOrders = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/orders/dealer/pending');
      setPendingOrders(res.data);
    } catch (err) {
      console.error('Error fetching pending orders:', err);
    }
  };

  const fetchMyOrders = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/orders/dealer/my-orders');
      setMyOrders(res.data);
    } catch (err) {
      console.error('Error fetching my orders:', err);
    }
  };

  const fetchSummary = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/orders/dealer/summary');
      setSummary(res.data);
    } catch (err) {
      console.error('Error fetching summary:', err);
    }
  };

  const fetchMyItems = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/items/dealer/my-items');
      setMyItems(res.data);
    } catch (err) {
      console.error('Error fetching items:', err);
    }
  };

  const fetchDealerLocation = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/auth/me');
      if (res.data.location) {
        setDealerLocation(res.data.location);
        setDealerAddress(res.data.location.address || '');
      }
    } catch (err) {
      console.error('Error fetching dealer location:', err);
    }
  };

  const updateDealerLocation = async (location) => {
    try {
      await axios.patch('http://localhost:3000/api/auth/location', {
        address: dealerAddress,
        latitude: location.latitude,
        longitude: location.longitude,
      });
      setDealerLocation(location);
      setShowLocationPicker(false);
      alert('Location updated successfully!');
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

  const acceptOrder = async (orderId) => {
    try {
      // Check if dealer has location set
      if (!dealerLocation || !dealerLocation.latitude || !dealerLocation.longitude) {
        alert('Please set your location first before accepting orders!');
        setShowLocationPicker(true);
        return;
      }
      
      await axios.patch(`http://localhost:3000/api/orders/dealer/${orderId}/accept`);
      fetchPendingOrders();
      fetchMyOrders();
      fetchSummary();
      
      // Show map for accepted order
      const acceptedOrder = myOrders.find(o => o._id === orderId) || 
                            pendingOrders.find(o => o._id === orderId);
      if (acceptedOrder) {
        // Fetch updated order with location
        const res = await axios.get(`http://localhost:3000/api/orders/dealer/my-orders`);
        const updatedOrder = res.data.find(o => o._id === orderId);
        if (updatedOrder) {
          setSelectedOrder(updatedOrder);
        }
      }
    } catch (err) {
      alert('Error accepting order: ' + (err.response?.data?.message || err.message));
    }
  };

  const updateStatus = async (orderId, status) => {
    try {
      await axios.patch(`http://localhost:3000/api/orders/dealer/${orderId}/status`, { status });
      fetchMyOrders();
      fetchSummary();
    } catch (err) {
      alert('Error updating status: ' + (err.response?.data?.message || err.message));
    }
  };

  const createItem = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:3000/api/items', itemForm);
      setItemForm({ name: '', description: '', price: '', stock: '' });
      setShowItemForm(false);
      fetchMyItems();
      alert('Item created successfully!');
    } catch (err) {
      alert('Error creating item: ' + (err.response?.data?.message || err.message));
    }
  };

  const deleteItem = async (itemId) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await axios.delete(`http://localhost:3000/api/items/${itemId}`);
      fetchMyItems();
    } catch (err) {
      alert('Error deleting item: ' + (err.response?.data?.message || err.message));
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

  const statusOptions = ['accepted', 'picked', 'in_transit', 'delivered'];

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <h1 className="text-2xl font-bold text-gray-900">Dealer Dashboard</h1>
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
        {(!dealerLocation || !dealerLocation.latitude) && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <div className="flex justify-between items-center">
              <div>
                <p className="font-semibold text-yellow-800">Set Your Location</p>
                <p className="text-sm text-yellow-700">Please set your location to accept orders</p>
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
                <h3 className="text-xl font-semibold">Set Your Location</h3>
                <button
                  onClick={() => setShowLocationPicker(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              <LocationPicker
                onLocationSelect={updateDealerLocation}
                initialLocation={dealerLocation}
                address={dealerAddress}
                onAddressChange={setDealerAddress}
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
                userRole="dealer"
                socket={socket}
                onLocationUpdate={updateLiveLocation}
              />
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-sm text-gray-600">Pending</p>
            <p className="text-2xl font-bold text-yellow-600">{summary.pending || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-sm text-gray-600">Accepted</p>
            <p className="text-2xl font-bold text-blue-600">{summary.accepted || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-sm text-gray-600">Picked</p>
            <p className="text-2xl font-bold text-purple-600">{summary.picked || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-sm text-gray-600">In Transit</p>
            <p className="text-2xl font-bold text-indigo-600">{summary.inTransit || 0}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-sm text-gray-600">Delivered</p>
            <p className="text-2xl font-bold text-green-600">{summary.delivered || 0}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="border-b">
            <nav className="flex">
              <button
                onClick={() => setActiveTab('pending')}
                className={`px-6 py-3 font-medium ${
                  activeTab === 'pending'
                    ? 'border-b-2 border-indigo-600 text-indigo-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Pending Orders ({pendingOrders.length})
              </button>
              <button
                onClick={() => setActiveTab('my-orders')}
                className={`px-6 py-3 font-medium ${
                  activeTab === 'my-orders'
                    ? 'border-b-2 border-indigo-600 text-indigo-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                My Orders ({myOrders.length})
              </button>
              <button
                onClick={() => setActiveTab('items')}
                className={`px-6 py-3 font-medium ${
                  activeTab === 'items'
                    ? 'border-b-2 border-indigo-600 text-indigo-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                My Items ({myItems.length})
              </button>
            </nav>
          </div>

          <div className="p-6">
            {/* Pending Orders Tab */}
            {activeTab === 'pending' && (
              <div>
                {pendingOrders.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No pending orders</p>
                ) : (
                  <div className="space-y-4">
                    {pendingOrders.map(order => (
                      <div key={order._id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <p className="font-semibold">Order #{order._id.slice(-6)}</p>
                            <p className="text-sm text-gray-500">
                              Customer: {order.userId?.name || 'Unknown'}
                            </p>
                            <p className="text-sm text-gray-500">
                              {new Date(order.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.currentStatus)}`}>
                            {order.currentStatus.toUpperCase()}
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
                        <button
                          onClick={() => acceptOrder(order._id)}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                        >
                          Accept Order
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* My Orders Tab */}
            {activeTab === 'my-orders' && (
              <div>
                {myOrders.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No orders yet</p>
                ) : (
                  <div className="space-y-4">
                    {myOrders.map(order => (
                      <div key={order._id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <p className="font-semibold">Order #{order._id.slice(-6)}</p>
                            <p className="text-sm text-gray-500">
                              Customer: {order.userId?.name || 'Unknown'}
                            </p>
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
                        {order.dealerLocation && order.deliveryLocation && (
                          <div className="mb-3">
                            <button
                              onClick={() => setSelectedOrder(order)}
                              className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
                            >
                              View Live Map
                            </button>
                          </div>
                        )}
                        <div className="flex gap-2 flex-wrap">
                          {statusOptions.map(status => {
                            if (status === order.currentStatus) return null;
                            const nextStatusIndex = statusOptions.indexOf(order.currentStatus);
                            const statusIndex = statusOptions.indexOf(status);
                            if (statusIndex <= nextStatusIndex) return null;
                            return (
                              <button
                                key={status}
                                onClick={() => updateStatus(order._id, status)}
                                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 text-sm"
                              >
                                Mark as {status.replace('_', ' ')}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Items Tab */}
            {activeTab === 'items' && (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">My Items</h3>
                  <button
                    onClick={() => setShowItemForm(!showItemForm)}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                  >
                    {showItemForm ? 'Cancel' : 'Create New Item'}
                  </button>
                </div>

                {showItemForm && (
                  <form onSubmit={createItem} className="mb-6 p-4 border rounded-lg bg-gray-50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={itemForm.name}
                          onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                          className="w-full px-3 py-2 border rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Price *
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={itemForm.price}
                          onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                          className="w-full px-3 py-2 border rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Stock *
                        </label>
                        <input
                          type="number"
                          required
                          value={itemForm.stock}
                          onChange={(e) => setItemForm({ ...itemForm, stock: e.target.value })}
                          className="w-full px-3 py-2 border rounded-md"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Description
                        </label>
                        <textarea
                          value={itemForm.description}
                          onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                          className="w-full px-3 py-2 border rounded-md"
                          rows="3"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                    >
                      Create Item
                    </button>
                  </form>
                )}

                {myItems.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No items created yet</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {myItems.map(item => (
                      <div key={item._id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-semibold text-lg">{item.name}</h4>
                          {!item.isActive && (
                            <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded">
                              Inactive
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-sm text-gray-600 mb-2">{item.description}</p>
                        )}
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-lg font-bold text-indigo-600">${item.price}</span>
                          <span className="text-sm text-gray-500">Stock: {item.stock}</span>
                        </div>
                        <button
                          onClick={() => deleteItem(item._id)}
                          className="w-full mt-2 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm"
                        >
                          Delete Item
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DealerDashboard;
