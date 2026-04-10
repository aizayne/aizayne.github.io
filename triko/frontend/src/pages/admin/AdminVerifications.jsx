import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI } from '../../api/client';

export default function AdminVerifications() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [tab, setTab] = useState('all'); // 'all', 'commuter', 'driver'
  const [loading, setLoading] = useState(true);

  const fetchPending = () => {
    setLoading(true);
    adminAPI
      .pendingVerifications()
      .then((res) => setUsers(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleAction = async (userId, action) => {
    try {
      await adminAPI.verify({ user_id: userId, action });
      fetchPending();
    } catch (err) {
      alert(err.response?.data?.detail || 'Action failed');
    }
  };

  const filtered = tab === 'all' ? users : users.filter((u) => u.role === tab);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate('/admin')} className="text-gray-500">&larr;</button>
        <h1 className="text-xl font-bold">Pending Verifications</h1>
      </div>

      <div className="max-w-4xl mx-auto p-6">
        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {['all', 'commuter', 'driver'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize ${
                tab === t ? 'bg-primary text-white' : 'bg-white text-gray-600 border'
              }`}
            >
              {t} ({t === 'all' ? users.length : users.filter((u) => u.role === t).length})
            </button>
          ))}
        </div>

        {loading && <p className="text-center text-gray-500">Loading...</p>}

        <div className="space-y-3">
          {filtered.map((user) => (
            <div key={user.id} className="bg-white rounded-lg shadow p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium">{user.full_name}</p>
                  <p className="text-sm text-gray-500">{user.email}</p>
                  <p className="text-sm text-gray-500">{user.phone}</p>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full mt-1 inline-block capitalize">
                    {user.role}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAction(user.id, 'approve')}
                    className="bg-success text-white px-4 py-2 rounded-lg text-sm font-medium"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleAction(user.id, 'reject')}
                    className="bg-danger text-white px-4 py-2 rounded-lg text-sm font-medium"
                  >
                    Reject
                  </button>
                </div>
              </div>

              {/* Driver-specific info */}
              {user.driver_profile && (
                <div className="mt-3 pt-3 border-t text-sm text-gray-500 grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-gray-400">TODA ID:</span> {user.driver_profile.toda_id}
                  </div>
                  <div>
                    <span className="text-gray-400">Plate:</span> {user.driver_profile.plate_number}
                  </div>
                  <div>
                    <span className="text-gray-400">License:</span> {user.driver_profile.license_number}
                  </div>
                </div>
              )}
            </div>
          ))}

          {!loading && filtered.length === 0 && (
            <p className="text-center text-gray-500 py-8">No pending verifications</p>
          )}
        </div>
      </div>
    </div>
  );
}
