import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { driverAPI } from '../../api/client';

export default function DriverHistory() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    driverAPI
      .history()
      .then((res) => setTrips(res.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate('/driver')} className="text-gray-500">&larr;</button>
        <h1 className="text-lg font-bold">Trip History</h1>
      </div>

      <div className="p-4 space-y-3">
        {loading && <p className="text-center text-gray-500">Loading...</p>}
        {!loading && trips.length === 0 && (
          <p className="text-center text-gray-500">No trips yet</p>
        )}
        {trips.map((trip) => (
          <div key={trip.id} className="bg-white rounded-lg border p-4">
            <div className="flex justify-between items-start mb-2">
              <span
                className={`text-xs font-medium px-2 py-1 rounded-full ${
                  trip.status === 'completed'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {trip.status}
              </span>
              <span className="text-xs text-gray-400">
                {new Date(trip.created_at).toLocaleDateString()}
              </span>
            </div>
            <div className="flex justify-between mt-2">
              <span className="text-sm text-gray-600">{trip.distance_km} km</span>
              <span className="font-bold text-primary">P{trip.fare.toFixed(2)}</span>
            </div>
            {trip.commuter && (
              <p className="text-xs text-gray-400 mt-1">Commuter: {trip.commuter.full_name}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
