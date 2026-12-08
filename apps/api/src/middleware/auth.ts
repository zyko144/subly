import type { RequestHandler } from "express";
import { HttpError } from "../lib/errors.js";
import { ACCESS_COOKIE, verifyAccessToken } from "../lib/tokens.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = req.cookies?.[ACCESS_COOKIE];
  const userId = token ? verifyAccessToken(token) : null;
  if (!userId) return next(new HttpError(401, "UNAUTHORIZED", "Authentication required"));
  req.userId = userId;
  next();
};
