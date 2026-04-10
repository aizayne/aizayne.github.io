// Real-time Firestore hooks for TriKo
// - useDriverLocation: listen to a driver's GPS in real time
// - useBookingStatus: listen to a booking's status in real time
// - useOnlineDrivers: listen to all online drivers (admin use)

import { useState, useEffect } from 'react';
import { doc, collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Listen to a single driver's real-time location from Firestore.
 * Falls back to null if Firestore is not configured.
 */
export function useDriverLocation(driverId) {
  const [location, setLocation] = useState(null);

  useEffect(() => {
    if (!driverId) return;
    try {
      const unsub = onSnapshot(
        doc(db, 'drivers', String(driverId)),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            setLocation({ lat: data.lat, lng: data.lng, is_online: data.is_online });
          }
        },
        () => {
          // Firestore unavailable — silent fallback
        }
      );
      return unsub;
    } catch {
      // Firebase not configured
    }
  }, [driverId]);

  return location;
}

/**
 * Listen to a booking's real-time status from Firestore.
 * Returns { status, driver_id, ... } or null.
 */
export function useBookingStatus(bookingId) {
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!bookingId) return;
    try {
      const unsub = onSnapshot(
        doc(db, 'bookings', String(bookingId)),
        (snap) => {
          if (snap.exists()) {
            setData(snap.data());
          }
        },
        () => {}
      );
      return unsub;
    } catch {
      // Firebase not configured
    }
  }, [bookingId]);

  return data;
}

/**
 * Listen to all online drivers (for admin monitoring).
 */
export function useOnlineDrivers() {
  const [drivers, setDrivers] = useState([]);

  useEffect(() => {
    try {
      const q = query(collection(db, 'drivers'), where('is_online', '==', true));
      const unsub = onSnapshot(
        q,
        (snapshot) => {
          const list = [];
          snapshot.forEach((doc) => {
            list.push({ id: doc.id, ...doc.data() });
          });
          setDrivers(list);
        },
        () => {}
      );
      return unsub;
    } catch {
      // Firebase not configured
    }
  }, []);

  return drivers;
}
