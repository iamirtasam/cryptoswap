import { z } from "zod";

// ─── Shared primitives ────────────────────────────────────────────────────────

const txHashSchema = z
  .string()
  .regex(/^0x[0-9a-fA-F]{64}$/, "Must be a valid 0x-prefixed 64-char hex hash");

const ethAddressSchema = z
  .string()
  .regex(/^0x[0-9a-fA-F]{40}$/, "Must be a valid Ethereum/BSC wallet address");

const positiveDecimalSchema = z
  .number()
  .positive("Amount must be positive")
  .finite("Amount must be a finite number");

const cuidSchema = z.string().cuid("Must be a valid CUID");

// ─── /api/verify-transaction ──────────────────────────────────────────────────
export const verifyTransactionSchema = z.object({
  txHash: txHashSchema,
  expectedUsdtAmount: positiveDecimalSchema,
  userWalletAddress: ethAddressSchema,
});
export type VerifyTransactionInput = z.infer<typeof verifyTransactionSchema>;

// ─── /api/execute-swap ────────────────────────────────────────────────────────
export const executeSwapSchema = z.object({
  transactionId: cuidSchema,
});
export type ExecuteSwapInput = z.infer<typeof executeSwapSchema>;

// ─── /api/send-tokens ────────────────────────────────────────────────────────
export const sendTokensSchema = z.object({
  transactionId: cuidSchema,
});
export type SendTokensInput = z.infer<typeof sendTokensSchema>;

// ─── /api/admin/login ────────────────────────────────────────────────────────
export const adminLoginSchema = z.object({
  username: z.string().min(1, "Username is required").max(64),
  password: z.string().min(1, "Password is required").max(128),
});
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

// ─── /api/admin/settings (PUT) ───────────────────────────────────────────────
export const updateSettingsSchema = z
  .object({
    RECEIVING_USDT_ADDRESS: ethAddressSchema.optional(),
    TARGET_TOKEN_CONTRACT: ethAddressSchema.optional(),
    OPERATOR_WALLET_ADDRESS: ethAddressSchema.optional(),
  })
  .refine(
    (data) =>
      data.RECEIVING_USDT_ADDRESS !== undefined ||
      data.TARGET_TOKEN_CONTRACT !== undefined ||
      data.OPERATOR_WALLET_ADDRESS !== undefined,
    { message: "At least one setting must be provided" }
  );
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

// ─── /api/admin/transactions (GET query) ─────────────────────────────────────
export const listTransactionsSchema = z.object({
  page: z
    .string()
    .optional()
    .transform((v) => Math.max(1, parseInt(v ?? "1", 10) || 1)),
  limit: z
    .string()
    .optional()
    .transform((v) => Math.min(100, Math.max(1, parseInt(v ?? "20", 10) || 20))),
  status: z
    .enum(["PENDING", "VERIFIED", "SWAPPED", "SENT", "FAILED"])
    .optional(),
});
export type ListTransactionsQuery = z.infer<typeof listTransactionsSchema>;
