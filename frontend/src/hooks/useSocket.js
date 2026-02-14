import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const getToken = () => localStorage.getItem('token');
const API_URL = import.meta.env.VITE_API_URL || '';

export function useSocket(enabled = true) {
  const [socket, setSocket] = useState(null);
  useEffect(() => {
    if (!enabled || !getToken()) return;
    const url = API_URL ? new URL(API_URL).origin : window.location.origin;
    const s = io(url, { auth: { token: getToken() }, path: '/socket.io' });
    setSocket(s);
    return () => { s.disconnect(); setSocket(null); };
  }, [enabled]);
  return socket;
}
