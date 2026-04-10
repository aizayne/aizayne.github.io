import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingAPI, driverAPI } from '../../api/client';
import MapView from '../../components/MapView';
import { useBookingStatus, useDriverLocation } from '../../hooks/useFirestore';

const STATUS_LABELS = {
  pending: 'Finding a driver...',
  accepted: 'Driver is on the way',
  arrived: 'Driver has arrived',
  in_progress: 'Trip in progress',
  completed: 'Trip completed',
  cancelled: 'Trip cancelled',
  no_driver: 'No driver available',
};

export default function CommuterTracking() {
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [rated, setRated] = useState(false);

  // Firestore real-time listeners (graceful fallback if not configured)
  const rtBooking = useBookingStatus(booking?.id);
  const rtDriverLoc = useDriverLocation(booking?.driver_id);

  const fetchBooking = async () => {
    try {
      const res = await bookingAPI.getActive();
      setBooking(res.data);
    } catch {
      setBooking(null);
    }
  };

  // If Firestore pushes a status change, re-fetch full booking from REST
  useEffect(() => {
    if (rtBooking && booking && rtBooking.status !== booking.status) {
      fetchBooking();
    }
  }, [rtBooking]);

  // Initial fetch + fallback polling (slower interval since Firestore handles real-time)
  useEffect(() => {
    fetchBooking();
    const interval = setInterval(fetchBooking, 10000); // 10s fallback instead of 3s
    return () => clearInterval(interval);
  }, []);

  const handleCancel = async () => {
    if (!booking) return;
    try {
      await bookingAPI.cancel(booking.id);
      navigate('/commuter');
    } catch (err) {
      setError(err.response?.data?.detail || 'Cancel failed');
    }
  };

  const handleRate = async () => {
    if (!booking || rating === 0) return;
    try {
      await driverAPI.rate({
        booking_id: booking.id,
        score: rating,
        comment: comment || null,
      });
      setRated(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Rating failed');
    }
  };

  if (!booking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">No active booking</p>
          <button
            onClick={() => navigate('/commuter')}
            className="bg-primary text-white px-6 py-2 rounded-lg"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  // Prefer Firestore real-time driver position, fallback to REST data
  const driverPos = rtDriverLoc
    ? { lat: rtDriverLoc.lat, lng: rtDriverLoc.lng }
    : booking.driver?.driver_profile
      ? { lat: booking.driver.driver_profile.current_lat, lng: booking.driver.driver_profile.current_lng }
      : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate('/commuter')} className="text-gray-500">&larr;</button>
        <h1 className="text-lg font-bold">Trip Status</h1>
      </div>

      <MapView
        className="h-56 w-full"
        pickup={{ lat: booking.pickup_lat, lng: booking.pickup_lng, address: booking.pickup_address }}
        destination={{ lat: booking.destination_lat, lng: booking.destination_lng, address: booking.destination_address }}
        driverPosition={driverPos}
      />

      <div className="p-4 space-y-4">
        {/* Status Badge */}
        <div className="bg-white rounded-lg border p-4 text-center">
          <p className="text-sm text-gray-500">Status</p>
          <p className="text-lg font-bold text-primary">{STATUS_LABELS[booking.status]}</p>
        </div>

        {/* Driver Info */}
        {booking.driver && (
          <div className="bg-white rounded-lg border p-4">
            <p className="text-sm text-gray-500 mb-1">Your Driver</p>
            <p className="font-medium">{booking.driver.full_name}</p>
            <p className="text-sm text-gray-500">{booking.driver.phone}</p>
            {booking.driver.driver_profile && (
              <p className="text-xs text-gray-400 mt-1">
                Plate: {booking.driver.driver_profile.plate_number} | Rating: {booking.driver.driver_profile.avg_rating.toFixed(1)}
              </p>
            )}
          </div>
        )}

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

        {/* Rating (after completion) */}
        {booking.status === 'completed' && !rated && (
          <div className="bg-white rounded-lg border p-4 space-y-3">
            <p className="font-medium text-center">Rate your trip</p>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  onClick={() => setRating(s)}
                  className={`w-10 h-10 rounded-full text-lg ${
                    s <= rating ? 'bg-yellow-400 text-white' : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Comment (optional)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <button
              onClick={handleRate}
              disabled={rating === 0}
              className="w-full bg-primary text-white py-2 rounded-lg font-medium disabled:opacity-50"
            >
              Submit Rating
            </button>
          </div>
        )}

        {rated && (
          <div className="bg-green-50 text-green-700 p-3 rounded-lg text-center text-sm">
            Thank you for your rating!
          </div>
        )}

        {/* Cancel */}
        {['pending', 'accepted'].includes(booking.status) && (
          <button
            onClick={handleCancel}
            className="w-full bg-danger text-white py-2 rounded-lg font-medium"
          >
            Cancel Booking
          </button>
        )}

        {['completed', 'cancelled', 'no_driver'].includes(booking.status) && (
          <button
            onClick={() => navigate('/commuter')}
            className="w-full bg-gray-100 text-gray-700 py-2 rounded-lg font-medium"
          >
            Back to Home
          </button>
        )}
      </div>
    </div>
  );
}
