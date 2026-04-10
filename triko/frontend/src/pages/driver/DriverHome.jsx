import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { driverAPI } from '../../api/client';
import MapView from '../../components/MapView';

export default function DriverHome() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOnline, setIsOnline] = useState(false);
  const [position, setPosition] = useState(null);
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const watchRef = useRef(null);
  const pollRef = useRef(null);

  // GPS tracking
  useEffect(() => {
    if (isOnline && navigator.geolocation) {
      watchRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setPosition(loc);
          driverAPI.updateLocation(loc).catch(() => {});
        },
        () => setError('Could not get GPS position'),
        { enableHighAccuracy: true, maximumAge: 5000 }
      );
    }
    return () => {
      if (watchRef.current !== null) {
        navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
      }
    };
  }, [isOnline]);

  // Poll for incoming booking
  useEffect(() => {
    if (isOnline) {
      const poll = () => {
        driverAPI
          .getActiveBooking()
          .then((res) => setBooking(res.data))
          .catch(() => setBooking(null));
      };
      poll();
      pollRef.current = setInterval(poll, 3000);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [isOnline]);

  const toggleOnline = async () => {
    setError('');
    if (!isOnline) {
      if (!navigator.geolocation) {
        setError('Geolocation not supported');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          try {
            await driverAPI.goOnline(loc);
            setPosition(loc);
            setIsOnline(true);
          } catch (err) {
            setError(err.response?.data?.detail || 'Failed to go online');
          }
        },
        () => setError('Could not get GPS position')
      );
    } else {
      try {
        await driverAPI.goOffline();
        setIsOnline(false);
        setPosition(null);
        setBooking(null);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to go offline');
      }
    }
  };

  const handleAccept = async () => {
    if (!booking) return;
    try {
      await driverAPI.accept(booking.id);
      navigate('/driver/trip');
    } catch (err) {
      setError(err.response?.data?.detail || 'Accept failed');
    }
  };

  const handleDecline = async () => {
    if (!booking) return;
    try {
      await driverAPI.decline(booking.id);
      setBooking(null);
    } catch (err) {
      setError(err.response?.data?.detail || 'Decline failed');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm px-4 py-3 flex items-center justify-between">
        <h1 className="text-xl font-bold text-primary">TriKo Driver</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-600">{user?.full_name}</span>
          <button onClick={logout} className="text-sm text-red-500 hover:underline">Logout</button>
        </div>
      </div>

      <MapView
        className="h-56 w-full"
        driverPosition={position}
        pickup={booking ? { lat: booking.pickup_lat, lng: booking.pickup_lng } : null}
      />

      <div className="p-4 space-y-4">
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{error}</div>}

        {/* Online/Offline Toggle */}
        <button
          onClick={toggleOnline}
          className={`w-full py-3 rounded-lg font-medium text-white ${
            isOnline ? 'bg-danger hover:bg-red-700' : 'bg-success hover:bg-green-700'
          }`}
        >
          {isOnline ? 'Go Offline' : 'Go Online'}
        </button>

        {isOnline && (
          <div className="text-center text-sm text-gray-500">
            You are online — waiting for bookings...
          </div>
        )}

        {/* Incoming Booking Request */}
        {booking && booking.status === 'pending' && (
          <div className="bg-white rounded-lg border-2 border-primary p-4 space-y-3">
            <p className="font-bold text-center text-primary">New Booking Request!</p>
            <div className="text-sm space-y-1">
              <p><span className="text-gray-500">Commuter:</span> {booking.commuter?.full_name}</p>
              <p><span className="text-gray-500">Distance:</span> {booking.distance_km} km</p>
              <p><span className="text-gray-500">Fare:</span> P{booking.fare.toFixed(2)}</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleDecline}
                className="flex-1 bg-danger text-white py-2 rounded-lg font-medium"
              >
                Decline
              </button>
              <button
                onClick={handleAccept}
                className="flex-1 bg-success text-white py-2 rounded-lg font-medium"
              >
                Accept
              </button>
            </div>
          </div>
        )}

        {/* Already accepted — go to trip view */}
        {booking && ['accepted', 'arrived', 'in_progress'].includes(booking.status) && (
          <button
            onClick={() => navigate('/driver/trip')}
            className="w-full bg-primary text-white py-3 rounded-lg font-medium"
          >
            View Active Trip
          </button>
        )}

        <button
          onClick={() => navigate('/driver/history')}
          className="w-full bg-gray-100 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-200"
        >
          Trip History
        </button>
      </div>
    </div>
  );
}
