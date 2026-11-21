import http from 'http';
import express from 'express';
import cors from 'cors';
import { ENV } from './config/env.js';
import { initSocket } from './config/socket.js';
import apiRouter from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();
const server = http.createServer(app);

// Initialize WebSockets
const io = initSocket(server, ENV.CLIENT_URL);

// Middleware
app.use(cors({
  origin: [ENV.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Smart Biometric Attendance & Payroll Backend',
    version: '1.0.0'
  });
});

// API Routes
app.use('/api', apiRouter);

// 404 & Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server
const PORT = ENV.PORT || 5000;
server.listen(PORT, () => {
  console.log(`======================================================`);
  console.log(`🚀 Biometric Attendance & Payroll Server is running`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`⚡ Environment: ${ENV.NODE_ENV}`);
  console.log(`🔑 Hardware API Key: ${ENV.HARDWARE_API_KEY}`);
  console.log(`======================================================`);
});
