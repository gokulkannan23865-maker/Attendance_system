import { Server } from 'socket.io';

let io = null;

export const initSocket = (httpServer, clientUrl) => {
  const allowedOrigins = [
    clientUrl,
    'http://localhost:5173',
    'http://127.0.0.1:5173'
  ].filter(Boolean);

  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    socket.on('join:admin', () => {
      socket.join('admin_channel');
      console.log(`[Socket.IO] ${socket.id} joined admin_channel`);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    console.warn('[Socket.IO] Instance not initialized yet.');
  }
  return io;
};

export const emitAttendanceEvent = (attendanceRecord, employee) => {
  if (io) {
    io.emit('attendance:update', {
      type: attendanceRecord.check_out ? 'CHECK_OUT' : 'CHECK_IN',
      attendance: attendanceRecord,
      employee: employee,
      timestamp: new Date().toISOString()
    });
  }
};

export const emitEnrollmentEvent = (statusData) => {
  if (io) {
    io.emit('enrollment:status', statusData);
  }
};

export const emitHardwareStatus = (deviceData) => {
  if (io) {
    io.emit('hardware:status', deviceData);
  }
};
