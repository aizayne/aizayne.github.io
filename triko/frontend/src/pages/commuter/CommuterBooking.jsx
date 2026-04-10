import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMapEvents, MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { bookingAPI } from '../../api/client';

const greenIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});
const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34],
});

const CENTER = [14.9345, 120.2001];

function ClickHandler({ onMapClick }) {
  useMapEvents({ click: (e) => onMapClick(e.latlng) });
  return null;
}

export default function CommuterBooking() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1=pickup, 2=destination, 3=confirm
  const [pickup, setPickup] = useState(null);
  const [destination, setDestination] = useState(null);
  const [pickupAddr, setPickupAddr] = useState('');
  const [destAddr, setDestAddr] = useState('');
  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleMapClick = (latlng) => {
    if (step === 1) {
      setPickup({ lat: latlng.lat, lng: latlng.lng });
    } else if (step === 2) {
      setDestination({ lat: latlng.lat, lng: latlng.lng });
    }
  };

  const nextStep = async () => {
    if (step === 1 && pickup) {
      setStep(2);
    } else if (step === 2 && destination) {
      setLoading(true);
      try {
        const res = await bookingAPI.fareEstimate({
          pickup_lat: pickup.lat,
          pickup_lng: pickup.lng,
          destination_lat: destination.lat,
          destination_lng: destination.lng,
        });
        setEstimate(res.data);
        setStep(3);
      } catch (err) {
        setError('Could not estimate fare');
      } finally {
        setLoading(false);
      }
    }
  };

  const confirmBooking = async () => {
    setLoading(true);
    setError('');
    try {
      await bookingAPI.create({
        pickup_lat: pickup.lat,
        pickup_lng: pickup.lng,
        pickup_address: pickupAddr || null,
        destination_lat: destination.lat,
        destination_lng: destination.lng,
        destination_address: destAddr || null,
      });
      navigate('/commuter/tracking');
    } catch (err) {
      setError(err.response?.data?.detail || 'Booking failed');
    } finally {
      setLoading(false);
    }
  };

  const stepLabels = ['Set Pickup', 'Set Destination', 'Confirm Booking'];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate('/commuter')} className="text-gray-500">&larr;</button>
        <h1 className="text-lg font-bold">{stepLabels[step - 1]}</h1>
      </div>

      {/* Map */}
      <div className="h-72">
        <MapContainer center={CENTER} zoom={15} className="h-full w-full">
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onMapClick={handleMapClick} />
          {pickup && (
            <Marker position={[pickup.lat, pickup.lng]} icon={greenIcon}>
              <Popup>Pickup</Popup>
            </Marker>
          )}
          {destination && (
            <Marker position={[destination.lat, destination.lng]} icon={redIcon}>
              <Popup>Destination</Popup>
            </Marker>
          )}
        </MapContainer>
      </div>

      {/* Controls */}
      <div className="p-4 space-y-4">
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{error}</div>}

        {step === 1 && (
          <>
            <p className="text-sm text-gray-500">Tap the map to set your pickup location</p>
            <input
              type="text"
              placeholder="Pickup address (optional)"
              value={pickupAddr}
              onChange={(e) => setPickupAddr(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            {pickup && (
              <p className="text-xs text-gray-400">
                {pickup.lat.toFixed(5)}, {pickup.lng.toFixed(5)}
              </p>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-sm text-gray-500">Now tap the map to set your destination</p>
            <input
              type="text"
              placeholder="Destination address (optional)"
              value={destAddr}
              onChange={(e) => setDestAddr(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            {destination && (
              <p className="text-xs text-gray-400">
                {destination.lat.toFixed(5)}, {destination.lng.toFixed(5)}
              </p>
            )}
          </>
        )}

        {step === 3 && estimate && (
          <div className="bg-white rounded-lg border p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Distance</span>
              <span className="font-medium">{estimate.distance_km} km</span>
            </div>
            <div className="flex justify-between text-lg">
              <span className="text-gray-600">Fare</span>
              <span className="font-bold text-primary">P{estimate.fare.toFixed(2)}</span>
            </div>
          </div>
        )}

        <div className="flex gap-3">
          {step > 1 && (
            <button
              onClick={() => setStep(step - 1)}
              className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-medium"
            >
              Back
            </button>
          )}
          {step < 3 ? (
            <button
              onClick={nextStep}
              disabled={loading || (step === 1 && !pickup) || (step === 2 && !destination)}
              className="flex-1 bg-primary text-white py-2 rounded-lg font-medium disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Next'}
            </button>
          ) : (
            <button
              onClick={confirmBooking}
              disabled={loading}
              className="flex-1 bg-success text-white py-2 rounded-lg font-medium disabled:opacity-50"
            >
              {loading ? 'Booking...' : 'Confirm Booking'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
