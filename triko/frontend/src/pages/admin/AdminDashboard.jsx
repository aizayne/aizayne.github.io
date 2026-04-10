import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { adminAPI } from '../../api/client';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    adminAPI.dashboard().then((res) => setStats(res.data));
  }, []);

  const cards = stats
    ? [
        { label: 'Total Commuters', value: stats.total_commuters, color: 'bg-blue-500' },
        { label: 'Total Drivers', value: stats.total_drivers, color: 'bg-green-500' },
        { label: 'Pending Verifications', value: stats.pending_verifications, color: 'bg-yellow-500' },
        { label: 'Active Trips', value: stats.active_trips, color: 'bg-purple-500' },
        { label: 'Completed Trips', value: stats.completed_trips, color: 'bg-teal-500' },
        { label: 'Total Trips', value: stats.total_trips, color: 'bg-gray-500' },
      ]
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-primary">TriKo Admin</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">{user?.full_name}</span>
          <button onClick={logout} className="text-sm text-red-500 hover:underline">Logout</button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
          {cards.map((card) => (
            <div key={card.label} className="bg-white rounded-lg shadow p-4">
              <p className="text-sm text-gray-500">{card.label}</p>
              <p className="text-3xl font-bold mt-1">{card.value}</p>
              <div className={`h-1 ${card.color} rounded-full mt-2 w-12`}></div>
            </div>
          ))}
        </div>

        {/* Navigation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => navigate('/admin/verifications')}
            className="bg-white rounded-lg shadow p-6 text-left hover:shadow-md transition"
          >
            <h3 className="font-bold text-lg">Verifications</h3>
            <p className="text-sm text-gray-500 mt-1">Review pending commuter and driver registrations</p>
          </button>
          <button
            onClick={() => navigate('/admin/trips')}
            className="bg-white rounded-lg shadow p-6 text-left hover:shadow-md transition"
          >
            <h3 className="font-bold text-lg">Trips</h3>
            <p className="text-sm text-gray-500 mt-1">Monitor active and completed trips</p>
          </button>
          <button
            onClick={() => navigate('/admin/drivers')}
            className="bg-white rounded-lg shadow p-6 text-left hover:shadow-md transition"
          >
            <h3 className="font-bold text-lg">Drivers</h3>
            <p className="text-sm text-gray-500 mt-1">Manage registered drivers and their status</p>
          </button>
        </div>
      </div>
    </div>
  );
}
