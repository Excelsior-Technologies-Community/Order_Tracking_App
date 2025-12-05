import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function LocationMarker({ onLocationSelect, initialLocation }) {
  const [position, setPosition] = useState(
    initialLocation && initialLocation.latitude && initialLocation.longitude
      ? [initialLocation.latitude, initialLocation.longitude]
      : null
  );
  const map = useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      const newPos = [lat, lng];
      setPosition(newPos);
      onLocationSelect({ latitude: lat, longitude: lng });
    },
  });

  useEffect(() => {
    if (initialLocation && initialLocation.latitude && initialLocation.longitude) {
      const pos = [initialLocation.latitude, initialLocation.longitude];
      setPosition(pos);
      map.setView(pos, 13);
    } else {
      // Get user's current location
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            const newPos = [latitude, longitude];
            setPosition(newPos);
            map.setView(newPos, 13);
            onLocationSelect({ latitude, longitude });
          },
          () => {
            // Default to a central location if geolocation fails
            map.setView([20.5937, 78.9629], 5); // India center
          }
        );
      } else {
        map.setView([20.5937, 78.9629], 5);
      }
    }
  }, []); // Only run once on mount

  return position ? <Marker position={position} /> : null;
}

const LocationPicker = ({ onLocationSelect, initialLocation, address, onAddressChange }) => {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Address
        </label>
        <input
          type="text"
          value={address || ''}
          onChange={(e) => onAddressChange(e.target.value)}
          placeholder="Enter your address"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>
      <div className="w-full h-64 rounded-lg overflow-hidden border-2 border-gray-300">
        <MapContainer
          center={initialLocation && initialLocation.latitude ? [initialLocation.latitude, initialLocation.longitude] : [20.5937, 78.9629]}
          zoom={initialLocation && initialLocation.latitude ? 13 : 5}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LocationMarker
            onLocationSelect={onLocationSelect}
            initialLocation={initialLocation}
          />
        </MapContainer>
      </div>
      <p className="text-sm text-gray-500">Click on the map to set your location</p>
    </div>
  );
};

export default LocationPicker;

