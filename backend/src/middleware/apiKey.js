import { ENV } from '../config/env.js';
import { dbService } from '../services/dbService.js';

export const verifyHardwareOrAdmin = async (req, res, next) => {
  try {
    const providedApiKey = req.headers['x-api-key'] || req.query.api_key;
    const settings = await dbService.getSettings();
    const validKey = settings?.device_api_key || ENV.HARDWARE_API_KEY;

    if (providedApiKey && providedApiKey === validKey) {
      req.isHardware = true;
      return next();
    }

    // Also allow authenticated admin bearer token
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      // Let auth handler handle it or verify here
      return next();
    }

    // If neither matches, reject
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: Valid Hardware API key or Admin token required.'
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Hardware authentication error: ' + err.message
    });
  }
};
