import { useAuth } from '../../contexts/AuthContext';

export default function PendingPage() {
  const { user, logout, refreshProfile } = useAuth();

  const handleCheck = async () => {
    const updated = await refreshProfile();
    if (updated.verification_status === 'approved') {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
        <div className="mb-6">
          <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-800">Verification Pending</h2>
          <p className="text-gray-500 mt-2">
            Your account is awaiting admin approval. You'll be able to use TriKo once your account has been verified.
          </p>
        </div>

        {user?.verification_status === 'rejected' && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">
            Your account has been rejected. Please contact the TODA office for more information.
          </div>
        )}

        <div className="space-y-3">
          <button
            onClick={handleCheck}
            className="w-full bg-primary text-white py-2 rounded-lg font-medium hover:bg-blue-700"
          >
            Check Status
          </button>
          <button
            onClick={logout}
            className="w-full bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
