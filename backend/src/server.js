import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import { ENV } from './config/env.js';
import { initSocket } from './config/socket.js';
import apiRouter from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();
const server = http.createServer(app);

// Trust Render / Vercel reverse proxy headers
app.set('trust proxy', 1);

// Initialize WebSockets
const allowedOrigins = [
  ENV.FRONTEND_URL,
  ENV.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173'
].filter(Boolean);

initSocket(server, allowedOrigins[0]);

// Security & Performance Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));
app.use(compression());
app.use(morgan(ENV.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (ESP32, curl, mobile apps) or matching allowedOrigins
    if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true
}));

// Rate Limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts, please try again in 15 minutes.' }
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Root Health Check Endpoint (Render Compatible)
app.get('/', (req, res) => {
  res.status(200).send('API Running');
});

// Detailed Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Smart Biometric Attendance & Payroll Backend',
    version: '1.0.0'
  });
});

// API Routes with Rate Limiting
app.use('/api/auth/login', authLimiter);
app.use('/api', apiLimiter, apiRouter);

// 404 & Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server
const PORT = ENV.PORT || 5000;
server.listen(PORT, () => {
  console.log(`======================================================`);
  console.log(`🚀 Biometric Attendance & Payroll Server is running`);
  console.log(`📡 Port: ${PORT}`);
  console.log(`⚡ Environment: ${ENV.NODE_ENV}`);
  console.log(`🌐 Allowed Frontend: ${ENV.FRONTEND_URL}`);
  console.log(`======================================================`);
});
