import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { bookingAPI } from '../../api/client';
import MapView from '../../components/MapView';

export default function CommuterHome() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [hasActive, setHasActive] = useState(false);

  useEffect(() => {
    bookingAPI
      .getActive()
      .then(() => setHasActive(true))
      .catch(() => setHasActive(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-3 flex items-center justify-between">
        <h1 className="text-xl font-bold text-primary">TriKo</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-600">{user?.full_name}</span>
          <button onClick={logout} className="text-sm text-red-500 hover:underline">Logout</button>
        </div>
      </div>

      {/* Map */}
      <MapView className="h-64 w-full" />

      {/* Actions */}
      <div className="p-4 space-y-3">
        {hasActive ? (
          <button
            onClick={() => navigate('/commuter/tracking')}
            className="w-full bg-success text-white py-3 rounded-lg font-medium hover:bg-green-700"
          >
            View Active Trip
          </button>
        ) : (
          <button
            onClick={() => navigate('/commuter/book')}
            className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-blue-700"
          >
            Book a Ride
          </button>
        )}
        <button
          onClick={() => navigate('/commuter/history')}
          className="w-full bg-gray-100 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-200"
        >
          Trip History
        </button>
      </div>
    </div>
  );
}
