import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type { Role } from "../generated/prisma/enums.js";
import { ApiError } from "../utils/api-error.js";

export function authorize(...allowedRoles: Role[]) {
  return (
    req: Request,
    _res: Response,
    next: NextFunction
  ) => {
    if (!req.user) {
      return next(
        new ApiError(401, "Authentication required")
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, "Access denied")
      );
    }

    next();
  };
}