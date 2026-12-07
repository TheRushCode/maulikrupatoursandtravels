import jwt from 'jsonwebtoken';

import { OwnerSession } from '../models/OwnerSession.js';

export const requireAdmin = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized: Missing admin token' });
  }

  const token = authHeader.split(' ')[1];
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }

  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
  if (typeof decoded.jti !== 'string' || !await OwnerSession.exists({ _id: decoded.jti, expiresAt: { $gt: new Date() } }))
    return res.status(401).json({ message: 'Owner session expired. Please sign in again.' });
  req.ownerSessionId = decoded.jti;
  next();
};
