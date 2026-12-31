import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { dbService } from '../services/dbService.js';

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.'
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const admin = await dbService.findAdminByEmail(cleanEmail);
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    let isMatch = false;
    // Check both bcrypt hash and plain text fallback (if set manually in Supabase table editor)
    if (admin.password === password) {
      isMatch = true;
      // Upgrade plain text to secure bcrypt hash in background
      try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const supabase = (await import('../config/supabase.js')).getSupabase();
        if (supabase) {
          await supabase.from('admins').update({ password: hashedPassword }).eq('id', admin.id);
        }
      } catch (err) {
        console.warn('Password re-hash warning:', err.message);
      }
    } else if (
      admin.password &&
      (admin.password.startsWith('$2a$') || admin.password.startsWith('$2b$') || admin.password.startsWith('$2y$'))
    ) {
      isMatch = await bcrypt.compare(password, admin.password);
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: admin.role },
      ENV.JWT_SECRET,
      { expiresIn: ENV.JWT_EXPIRES_IN }
    );

    const { password: _, ...adminData } = admin;

    res.json({
      success: true,
      message: 'Login successful',
      token,
      admin: adminData
    });
  } catch (err) {
    next(err);
  }
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.'
      });
    }

    const existing = await dbService.findAdminByEmail(email);
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An administrator with this email already exists.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newAdmin = await dbService.createAdmin({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: 'admin'
    });

    const token = jwt.sign(
      { id: newAdmin.id, email: newAdmin.email, role: newAdmin.role },
      ENV.JWT_SECRET,
      { expiresIn: ENV.JWT_EXPIRES_IN }
    );

    const { password: _, ...adminData } = newAdmin;

    res.status(201).json({
      success: true,
      message: 'Admin registered successfully',
      token,
      admin: adminData
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res, next) => {
  try {
    res.json({
      success: true,
      admin: req.admin
    });
  } catch (err) {
    next(err);
  }
};
