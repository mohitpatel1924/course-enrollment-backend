import "dotenv/config";
import jwt from "jsonwebtoken";

import type { SignOptions } from "jsonwebtoken";
import type { Role } from "../generated/prisma/enums.js";

export interface TokenPayload {
  userId: string;
  role: Role;
}

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined");
}

const JWT_EXPIRES_IN = (
  process.env.JWT_EXPIRES_IN || "1d"
) as SignOptions["expiresIn"];

export function generateToken(
  payload: TokenPayload
): string {
  return jwt.sign(payload, JWT_SECRET!, {
    expiresIn: JWT_EXPIRES_IN,
    algorithm: "HS256",
  });
}

export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, JWT_SECRET!, {
    algorithms: ["HS256"],
  });

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string" ||
    !["ADMIN", "STUDENT"].includes(decoded.role)
  ) {
    throw new Error("Invalid token payload");
  }

  return {
    userId: decoded.userId,
    role: decoded.role as Role,
  };
}