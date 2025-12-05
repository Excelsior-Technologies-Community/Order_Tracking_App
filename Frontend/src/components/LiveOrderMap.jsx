import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in React-Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to update map bounds
function MapUpdater({ dealerLocation, userLocation }) {
  const map = useMap();

  useEffect(() => {
    if (dealerLocation && userLocation && 
        dealerLocation.latitude && dealerLocation.longitude &&
        userLocation.latitude && userLocation.longitude) {
      const bounds = [
        [dealerLocation.latitude, dealerLocation.longitude],
        [userLocation.latitude, userLocation.longitude],
      ];
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [dealerLocation, userLocation, map]);

  return null;
}

const LiveOrderMap = ({ order, userRole, socket, onLocationUpdate }) => {
  const [dealerLocation, setDealerLocation] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const watchIdRef = useRef(null);

  useEffect(() => {
    if (order) {
      // Set initial locations
      if (order.dealerLocation) {
        setDealerLocation({
          latitude: order.dealerLocation.latitude,
          longitude: order.dealerLocation.longitude,
        });
      }
      if (order.deliveryLocation) {
        setUserLocation({
          latitude: order.deliveryLocation.latitude,
          longitude: order.deliveryLocation.longitude,
        });
      }

      // Update from live location if available
      if (order.liveLocation) {
        if (order.liveLocation.dealer && order.liveLocation.dealer.latitude) {
          setDealerLocation({
            latitude: order.liveLocation.dealer.latitude,
            longitude: order.liveLocation.dealer.longitude,
          });
        }
        if (order.liveLocation.user && order.liveLocation.user.latitude) {
          setUserLocation({
            latitude: order.liveLocation.user.latitude,
            longitude: order.liveLocation.user.longitude,
          });
        }
      }

      // Join order room for live updates
      socket.emit('joinOrder', order._id);

      // Listen for live location updates
      const handleLocationUpdate = (data) => {
        const orderIdStr = order._id?.toString();
        const dataOrderIdStr = data.orderId?.toString();
        if (dataOrderIdStr === orderIdStr) {
          if (data.role === 'dealer') {
            setDealerLocation({
              latitude: data.latitude,
              longitude: data.longitude,
            });
          } else if (data.role === 'user') {
            setUserLocation({
              latitude: data.latitude,
              longitude: data.longitude,
            });
          }
        }
      };

      socket.on('location:updated', handleLocationUpdate);

      return () => {
        socket.off('location:updated', handleLocationUpdate);
      };
    }
  }, [order, socket]);

  // Start/Stop live location tracking
  const toggleTracking = () => {
    if (isTracking) {
      // Stop tracking
      if (watchIdRef.current && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setIsTracking(false);
    } else {
      // Start tracking
      if (navigator.geolocation) {
        watchIdRef.current = navigator.geolocation.watchPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            
            // Update local state
            if (userRole === 'dealer') {
              setDealerLocation({ latitude, longitude });
            } else {
              setUserLocation({ latitude, longitude });
            }

            // Send to server
            if (order && order._id) {
              const userId = userRole === 'dealer' 
                ? (order.dealerId?._id || order.dealerId)
                : (order.userId?._id || order.userId);
              
              socket.emit('updateLocation', {
                orderId: order._id,
                userId: userId,
                role: userRole,
                latitude,
                longitude,
              });

              // Also update via API
              if (onLocationUpdate) {
                onLocationUpdate(order._id, latitude, longitude);
              }
            }
          },
          (error) => {
            console.error('Geolocation error:', error);
            alert('Unable to get your location. Please enable location services.');
          },
          {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0,
          }
        );
        setIsTracking(true);
      } else {
        alert('Geolocation is not supported by your browser.');
      }
    }
  };

  if (!dealerLocation || !userLocation || 
      !dealerLocation.latitude || !dealerLocation.longitude ||
      !userLocation.latitude || !userLocation.longitude) {
    return (
      <div className="w-full h-96 bg-gray-200 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Location data not available</p>
          <p className="text-sm text-gray-400">Both parties need to share their locations</p>
        </div>
      </div>
    );
  }

  const dealerPos = [dealerLocation.latitude, dealerLocation.longitude];
  const userPos = [userLocation.latitude, userLocation.longitude];
  const centerLat = (dealerLocation.latitude + userLocation.latitude) / 2;
  const centerLng = (dealerLocation.longitude + userLocation.longitude) / 2;

  // Create custom icons
  const dealerIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  const userIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  const statusColors = {
    placed: 'blue',
    accepted: 'green',
    picked: 'orange',
    in_transit: 'purple',
    delivered: 'green',
  };

  return (
    <div className="w-full">
      <div className="mb-4 flex justify-between items-center">
        <h3 className="text-lg font-semibold">Live Order Tracking</h3>
        <button
          onClick={toggleTracking}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            isTracking
              ? 'bg-red-600 text-white hover:bg-red-700'
              : 'bg-indigo-600 text-white hover:bg-indigo-700'
          }`}
        >
          {isTracking ? 'Stop Tracking' : 'Start Live Tracking'}
        </button>
      </div>
      <div className="w-full h-96 rounded-lg overflow-hidden border-2 border-gray-300 shadow-lg">
        <MapContainer
          center={[centerLat, centerLng]}
          zoom={10}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          <MapUpdater dealerLocation={dealerLocation} userLocation={userLocation} />
          
          {/* Dealer Location Marker */}
          <Marker position={dealerPos} icon={dealerIcon}>
            <Popup>
              <div>
                <strong>Dealer Location</strong>
                <br />
                {order.dealerLocation?.address || 'Dealer address'}
                {isTracking && userRole === 'dealer' && (
                  <div className="mt-2 text-xs text-green-600">● Live</div>
                )}
              </div>
            </Popup>
          </Marker>

          {/* User/Delivery Location Marker */}
          <Marker position={userPos} icon={userIcon}>
            <Popup>
              <div>
                <strong>Delivery Location</strong>
                <br />
                {order.deliveryLocation?.address || 'Delivery address'}
                {isTracking && userRole === 'user' && (
                  <div className="mt-2 text-xs text-green-600">● Live</div>
                )}
              </div>
            </Popup>
          </Marker>

          {/* Route Line */}
          <Polyline
            positions={[dealerPos, userPos]}
            color={statusColors[order.currentStatus] || 'blue'}
            weight={4}
            opacity={0.7}
            dashArray={order.currentStatus === 'in_transit' ? '10, 5' : undefined}
          />
        </MapContainer>
      </div>
      <div className="mt-4 flex gap-4 justify-center">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
          <span className="text-sm font-medium">Dealer</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-500 rounded-full"></div>
          <span className="text-sm font-medium">Customer</span>
        </div>
        {isTracking && (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-green-600">Live Tracking</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveOrderMap;

