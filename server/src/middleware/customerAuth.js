const jwt = require('jsonwebtoken');
const config = require('../config/env');
const prisma = require('../config/prisma');
const { AppError } = require('./errorHandler');

async function requireCustomerAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      throw new AppError('Please sign in with OTP to continue.', 401, 'CUSTOMER_AUTH_REQUIRED');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwtSecret);
    } catch {
      throw new AppError('Your session has expired. Please sign in again with OTP.', 401, 'TOKEN_INVALID');
    }

    if (decoded.type !== 'CUSTOMER') {
      throw new AppError('Invalid customer session token.', 401, 'TOKEN_INVALID');
    }

    const customer = await prisma.customer.findUnique({
      where: { id: decoded.sub },
      select: { id: true, fullName: true, email: true, phone: true, isVerified: true },
    });

    if (!customer) {
      throw new AppError('Customer account not found.', 401, 'UNAUTHORIZED');
    }

    req.customer = customer;
    next();
  } catch (err) {
    next(err);
  }
}

async function optionalCustomerAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (token) {
      const decoded = jwt.verify(token, config.jwtSecret);
      if (decoded.type === 'CUSTOMER') {
        const customer = await prisma.customer.findUnique({
          where: { id: decoded.sub },
          select: { id: true, fullName: true, email: true, phone: true, isVerified: true },
        });
        if (customer) req.customer = customer;
      }
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}

module.exports = {
  requireCustomerAuth,
  optionalCustomerAuth,
};
