import { NextResponse } from "next/server";

// ─── Error Codes ──────────────────────────────────────────────────────────────
export const ErrorCode = {
  // Validation
  INVALID_INPUT: "INVALID_INPUT",
  MISSING_FIELD: "MISSING_FIELD",

  // Transaction verification
  TX_NOT_FOUND: "TX_NOT_FOUND",
  TX_FAILED: "TX_FAILED",
  TX_WRONG_RECIPIENT: "TX_WRONG_RECIPIENT",
  TX_WRONG_AMOUNT: "TX_WRONG_AMOUNT",
  TX_TOO_OLD: "TX_TOO_OLD",
  TX_NOT_USDT_TRANSFER: "TX_NOT_USDT_TRANSFER",
  TX_ALREADY_PROCESSED: "TX_ALREADY_PROCESSED",

  // Swap / send
  SWAP_FAILED: "SWAP_FAILED",
  SEND_FAILED: "SEND_FAILED",
  TRANSACTION_NOT_FOUND: "TRANSACTION_NOT_FOUND",
  TRANSACTION_NOT_VERIFIED: "TRANSACTION_NOT_VERIFIED",

  // Auth
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",

  // Rate limiting
  RATE_LIMITED: "RATE_LIMITED",

  // Server
  INTERNAL_ERROR: "INTERNAL_ERROR",
  BSCSCAN_ERROR: "BSCSCAN_ERROR",
  SETTINGS_NOT_FOUND: "SETTINGS_NOT_FOUND",
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

// ─── Error Response Shape ─────────────────────────────────────────────────────
export interface ApiError {
  success: false;
  error: string;
  code: ErrorCode;
}

export interface ApiSuccess<T = unknown> {
  success: true;
  data?: T;
  message?: string;
}

// ─── Response Helpers ─────────────────────────────────────────────────────────
export function errorResponse(
  message: string,
  code: ErrorCode,
  status: number = 400
): NextResponse<ApiError> {
  return NextResponse.json<ApiError>(
    { success: false, error: message, code },
    { status }
  );
}

export function successResponse<T>(
  data: T,
  message?: string,
  status: number = 200
): NextResponse<ApiSuccess<T>> {
  return NextResponse.json<ApiSuccess<T>>(
    { success: true, data, message },
    { status }
  );
}

// ─── Safe Error Extraction ─────────────────────────────────────────────────────
// Never expose stack traces or raw error objects in production responses.
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "An unexpected error occurred";
}
