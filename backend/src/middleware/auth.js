import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UserModel } from '../models/user.model.js';
import { unauthorized } from '../utils/errors.js';

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      isEvalUser: Boolean(user.isEvalUser),
    },
    env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function verifyAuthToken(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw unauthorized('Invalid or expired authentication token', 'INVALID_TOKEN');
  }
}

export async function resolveUserFromToken(token) {
  if (!token) {
    throw unauthorized('Bearer token missing', 'MISSING_TOKEN');
  }
  const payload = verifyAuthToken(token);
  const user = await UserModel.findById(payload.sub);
  if (!user) {
    throw unauthorized('User for token no longer exists', 'USER_NOT_FOUND');
  }
  return user;
}

export function extractBearerToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (typeof req.query?.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }
  return null;
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    const user = await resolveUserFromToken(token);
    req.user = user;
    req.authToken = token;
    next();
  } catch (err) {
    next(err);
  }
}
