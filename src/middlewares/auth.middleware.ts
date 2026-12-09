import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { verifyToken } from "../utils/jwt.js";
import { ApiError } from "../utils/api-error.js";
import { prisma } from "../config/database.js";

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(
      new ApiError(401, "Authentication token is required")
    );
  }

  const token = authHeader.substring(7);

  let decoded;

  try {
    decoded = verifyToken(token);
  } catch {
    return next(
      new ApiError(401, "Invalid or expired token")
    );
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return next(
        new ApiError(401, "User account is unavailable")
      );
    }

    req.user = {
      userId: user.id,
      role: user.role,
    };

    next();
  } catch (error) {
    next(error);
  }
}