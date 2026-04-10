import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI } from '../../api/client';

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700',
  accepted: 'bg-blue-100 text-blue-700',
  arrived: 'bg-indigo-100 text-indigo-700',
  in_progress: 'bg-purple-100 text-purple-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
  no_driver: 'bg-gray-100 text-gray-700',
};

export default function AdminTrips() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('active');
  const [activeTrips, setActiveTrips] = useState([]);
  const [allTrips, setAllTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([adminAPI.activeTrips(), adminAPI.allTrips()])
      .then(([active, all]) => {
        setActiveTrips(active.data);
        setAllTrips(all.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const trips = tab === 'active' ? activeTrips : allTrips;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate('/admin')} className="text-gray-500">&larr;</button>
        <h1 className="text-xl font-bold">Trips</h1>
      </div>

      <div className="max-w-5xl mx-auto p-6">
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setTab('active')}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              tab === 'active' ? 'bg-primary text-white' : 'bg-white text-gray-600 border'
            }`}
          >
            Active ({activeTrips.length})
          </button>
          <button
            onClick={() => setTab('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              tab === 'all' ? 'bg-primary text-white' : 'bg-white text-gray-600 border'
            }`}
          >
            All ({allTrips.length})
          </button>
        </div>

        {loading && <p className="text-center text-gray-500">Loading...</p>}

        <div className="overflow-x-auto">
          <table className="w-full bg-white rounded-lg shadow">
            <thead>
              <tr className="border-b text-left text-sm text-gray-500">
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Commuter</th>
                <th className="px-4 py-3">Driver</th>
                <th className="px-4 py-3">Distance</th>
                <th className="px-4 py-3">Fare</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {trips.map((trip) => (
                <tr key={trip.id} className="border-b last:border-0 text-sm">
                  <td className="px-4 py-3">#{trip.id}</td>
                  <td className="px-4 py-3">{trip.commuter?.full_name || '-'}</td>
                  <td className="px-4 py-3">{trip.driver?.full_name || '-'}</td>
                  <td className="px-4 py-3">{trip.distance_km} km</td>
                  <td className="px-4 py-3 font-medium">P{trip.fare.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_COLORS[trip.status]}`}>
                      {trip.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(trip.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && trips.length === 0 && (
            <p className="text-center text-gray-500 py-8">No trips found</p>
          )}
        </div>
      </div>
    </div>
  );
}
