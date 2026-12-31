import http from 'http';
import app from './app.js';
import { ENV } from './config/env.js';
import { initSocket } from './config/socket.js';

const server = http.createServer(app);

// Initialize WebSockets
const primaryOrigin = ENV.FRONTEND_URL || ENV.CLIENT_URL || 'http://localhost:5173';
initSocket(server, primaryOrigin);

// Start Server
const PORT = process.env.PORT || ENV.PORT || 5000;
server.listen(PORT, () => {
  console.log(`======================================================`);
  console.log(`🚀 Biometric Attendance & Payroll Server is running`);
  console.log(`📡 Port: ${PORT}`);
  console.log(`⚡ Environment: ${ENV.NODE_ENV}`);
  console.log(`🌐 Allowed Frontend: ${primaryOrigin}`);
  console.log(`======================================================`);
});
