import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI } from '../../api/client';

export default function AdminDrivers() {
  const navigate = useNavigate();
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDrivers = () => {
    setLoading(true);
    adminAPI
      .allDrivers()
      .then((res) => setDrivers(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  const handleDeactivate = async (userId) => {
    try {
      await adminAPI.deactivate(userId);
      fetchDrivers();
    } catch (err) {
      alert(err.response?.data?.detail || 'Action failed');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate('/admin')} className="text-gray-500">&larr;</button>
        <h1 className="text-xl font-bold">Drivers</h1>
      </div>

      <div className="max-w-5xl mx-auto p-6">
        {loading && <p className="text-center text-gray-500">Loading...</p>}

        <div className="overflow-x-auto">
          <table className="w-full bg-white rounded-lg shadow">
            <thead>
              <tr className="border-b text-left text-sm text-gray-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">TODA ID</th>
                <th className="px-4 py-3">Plate</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Online</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Trips</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((driver) => (
                <tr key={driver.id} className="border-b last:border-0 text-sm">
                  <td className="px-4 py-3">
                    <p className="font-medium">{driver.full_name}</p>
                    <p className="text-xs text-gray-400">{driver.email}</p>
                  </td>
                  <td className="px-4 py-3">{driver.driver_profile?.toda_id || '-'}</td>
                  <td className="px-4 py-3">{driver.driver_profile?.plate_number || '-'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-medium px-2 py-1 rounded-full ${
                        driver.verification_status === 'approved'
                          ? 'bg-green-100 text-green-700'
                          : driver.verification_status === 'pending'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {driver.verification_status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block w-2 h-2 rounded-full mr-1 ${
                        driver.driver_profile?.is_online ? 'bg-green-500' : 'bg-gray-300'
                      }`}
                    ></span>
                    {driver.driver_profile?.is_online ? 'Online' : 'Offline'}
                  </td>
                  <td className="px-4 py-3">
                    {driver.driver_profile?.avg_rating?.toFixed(1) || '-'}
                  </td>
                  <td className="px-4 py-3">{driver.driver_profile?.total_trips || 0}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleDeactivate(driver.id)}
                      className={`text-xs font-medium px-3 py-1 rounded-lg ${
                        driver.is_active
                          ? 'bg-red-50 text-red-600 hover:bg-red-100'
                          : 'bg-green-50 text-green-600 hover:bg-green-100'
                      }`}
                    >
                      {driver.is_active ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && drivers.length === 0 && (
            <p className="text-center text-gray-500 py-8">No drivers registered</p>
          )}
        </div>
      </div>
    </div>
  );
}
