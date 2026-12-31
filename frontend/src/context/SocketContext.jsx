import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';

const SocketContext = createContext();

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastAttendance, setLastAttendance] = useState(null);
  const [enrollmentStatus, setEnrollmentStatus] = useState(null);
  const [deviceStatus, setDeviceStatus] = useState({ isOnline: false });

  useEffect(() => {
    const socketInstance = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000
    });

    socketInstance.on('connect', () => {
      console.log('[Socket.IO] Connected to backend server:', socketInstance.id);
      setIsConnected(true);
      socketInstance.emit('join:admin');
    });

    socketInstance.on('disconnect', () => {
      console.log('[Socket.IO] Disconnected from backend server');
      setIsConnected(false);
    });

    // Realtime attendance punch listener
    socketInstance.on('attendance:update', (data) => {
      console.log('[Socket.IO] Realtime attendance event:', data);
      setLastAttendance(data);

      const actionText = data.type === 'CHECK_IN' ? 'Checked In' : 'Checked Out';
      const statusEmoji = data.attendance?.status === 'Late' ? '⚠️' : '✅';
      
      toast(
        (t) => (
          <div className="flex items-center gap-3">
            <span className="text-xl">{statusEmoji}</span>
            <div>
              <p className="font-semibold text-sm text-stone-900 dark:text-white">
                {data.employee?.name || 'Employee'} {actionText}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Status: <span className="font-medium text-amber-600 dark:text-amber-400">{data.attendance?.status}</span> • {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ),
        { duration: 5000, position: 'top-right' }
      );
    });

    // Enrollment listener
    socketInstance.on('enrollment:status', (status) => {
      console.log('[Socket.IO] Enrollment update:', status);
      setEnrollmentStatus(status);
    });

    // Hardware status listener
    socketInstance.on('hardware:status', (status) => {
      setDeviceStatus(status);
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={{
      socket,
      isConnected,
      lastAttendance,
      enrollmentStatus,
      deviceStatus
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
