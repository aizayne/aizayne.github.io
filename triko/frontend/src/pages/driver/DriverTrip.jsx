import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { driverAPI } from '../../api/client';
import MapView from '../../components/MapView';

const STATUS_LABELS = {
  accepted: 'Head to pickup location',
  arrived: 'Waiting for commuter',
  in_progress: 'Trip in progress',
};

const NEXT_ACTION = {
  accepted: { label: 'Mark as Arrived', action: 'arrived' },
  arrived: { label: 'Start Trip', action: 'startTrip' },
  in_progress: { label: 'Complete Trip', action: 'completeTrip' },
};

export default function DriverTrip() {
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchBooking = async () => {
    try {
      const res = await driverAPI.getActiveBooking();
      setBooking(res.data);
    } catch {
      setBooking(null);
    }
  };

  useEffect(() => {
    fetchBooking();
    const interval = setInterval(fetchBooking, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleAction = async () => {
    if (!booking) return;
    const actionKey = NEXT_ACTION[booking.status]?.action;
    if (!actionKey) return;

    setLoading(true);
    setError('');
    try {
      await driverAPI[actionKey](booking.id);
      if (actionKey === 'completeTrip') {
        navigate('/driver');
      } else {
        fetchBooking();
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  if (!booking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">No active trip</p>
          <button
            onClick={() => navigate('/driver')}
            className="bg-primary text-white px-6 py-2 rounded-lg"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate('/driver')} className="text-gray-500">&larr;</button>
        <h1 className="text-lg font-bold">Active Trip</h1>
      </div>

      <MapView
        className="h-56 w-full"
        pickup={{ lat: booking.pickup_lat, lng: booking.pickup_lng }}
        destination={{ lat: booking.destination_lat, lng: booking.destination_lng }}
      />

      <div className="p-4 space-y-4">
        <div className="bg-white rounded-lg border p-4 text-center">
          <p className="text-sm text-gray-500">Status</p>
          <p className="text-lg font-bold text-primary">{STATUS_LABELS[booking.status]}</p>
        </div>

        {/* Commuter Info */}
        <div className="bg-white rounded-lg border p-4">
          <p className="text-sm text-gray-500 mb-1">Commuter</p>
          <p className="font-medium">{booking.commuter?.full_name}</p>
          <p className="text-sm text-gray-500">{booking.commuter?.phone}</p>
        </div>

        {/* Fare */}
        <div className="bg-white rounded-lg border p-4 flex justify-between">
          <div>
            <p className="text-sm text-gray-500">Distance</p>
            <p className="font-medium">{booking.distance_km} km</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Fare</p>
            <p className="font-bold text-primary text-lg">P{booking.fare.toFixed(2)}</p>
          </div>
        </div>

        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{error}</div>}

        {NEXT_ACTION[booking.status] && (
          <button
            onClick={handleAction}
            disabled={loading}
            className="w-full bg-success text-white py-3 rounded-lg font-medium disabled:opacity-50"
          >
            {loading ? 'Processing...' : NEXT_ACTION[booking.status].label}
          </button>
        )}
      </div>
    </div>
  );
}
