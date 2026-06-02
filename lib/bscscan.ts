import { logger } from "./logger";
import { decodeUsdtTransfer, type DecodedTransfer } from "./ethers";

// ─── BscScan API Response Types ───────────────────────────────────────────────
interface BscScanBaseResponse {
  status: "0" | "1";
  message: string;
}

interface BscScanTransaction {
  blockNumber: string;
  timeStamp: string;
  hash: string;
  from: string;
  to: string;
  value: string;
  input: string;
  txreceipt_status: string; // "1" = success
  isError: string; // "0" = no error
  contractAddress: string;
  gas: string;
  gasUsed: string;
  gasPrice: string;
  confirmations: string;
}

interface BscScanTxResponse extends BscScanBaseResponse {
  result: BscScanTransaction[];
}

// ─── BscScan Client ───────────────────────────────────────────────────────────
const BSCSCAN_BASE_URL = "https://api.bscscan.com/api";

function getApiKey(): string {
  const key = process.env.BSCSCAN_API_KEY;
  if (!key) throw new Error("BSCSCAN_API_KEY environment variable is not set");
  return key;
}

async function bscScanRequest<T extends BscScanBaseResponse>(
  params: Record<string, string>
): Promise<T> {
  const url = new URL(BSCSCAN_BASE_URL);
  url.searchParams.set("apikey", getApiKey());
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const response = await fetch(url.toString(), {
    next: { revalidate: 0 }, // Never cache BscScan responses
  });

  if (!response.ok) {
    throw new Error(
      `BscScan HTTP error: ${response.status} ${response.statusText}`
    );
  }

  const data: T = await response.json();

  if (data.status === "0" && data.message !== "No transactions found") {
    throw new Error(`BscScan API error: ${data.message}`);
  }

  return data;
}

// ─── Get Transaction by Hash ──────────────────────────────────────────────────
// Uses BscScan's account module to fetch a transaction receipt.
// Note: BscScan's "eth_getTransactionReceipt" returns txreceipt_status.
export async function getTransactionByHash(
  txHash: string
): Promise<BscScanTransaction | null> {
  const data = await bscScanRequest<BscScanTxResponse>({
    module: "proxy",
    action: "eth_getTransactionByHash",
    txhash: txHash,
  });

  if (!data.result || (data.result as unknown) === null) return null;

  // Proxy module returns the tx directly in result, not as array
  return data.result as unknown as BscScanTransaction;
}

// ─── Get Transaction Receipt ──────────────────────────────────────────────────
interface BscScanReceiptResponse extends BscScanBaseResponse {
  result: {
    status: string; // "0x1" = success
    blockNumber: string;
    transactionHash: string;
    from: string;
    to: string;
    contractAddress: string | null;
    gasUsed: string;
    logs: unknown[];
  } | null;
}

export async function getTransactionReceipt(txHash: string) {
  const data = await bscScanRequest<BscScanReceiptResponse>({
    module: "proxy",
    action: "eth_getTransactionReceipt",
    txhash: txHash,
  });
  return data.result;
}

// ─── Verified Transaction Result ──────────────────────────────────────────────
export interface VerifiedBscTx {
  txHash: string;
  senderAddress: string;
  recipientAddress: string;
  usdtAmountRaw: bigint; // in 6-decimal units (USDT on BSC)
  timestamp: number; // Unix seconds
  decodedTransfer: DecodedTransfer;
}

// ─── Full Transaction Verification ───────────────────────────────────────────
// Fetches tx + receipt from BscScan and validates all required fields.
export async function verifyUsdtTransaction(
  txHash: string,
  expectedRecipient: string,
  expectedAmountUsdt: number
): Promise<{ valid: true; tx: VerifiedBscTx } | { valid: false; reason: string; code: string }> {
  try {
    // Fetch transaction
    const tx = await getTransactionByHash(txHash);
    if (!tx || (tx as unknown) === null) {
      return { valid: false, reason: "Transaction not found on BscScan", code: "TX_NOT_FOUND" };
    }

    // Fetch receipt to confirm status
    const receipt = await getTransactionReceipt(txHash);
    if (!receipt) {
      return { valid: false, reason: "Transaction receipt not found", code: "TX_NOT_FOUND" };
    }

    // Check confirmation status (0x1 = success)
    if (receipt.status !== "0x1") {
      return { valid: false, reason: "Transaction failed on-chain", code: "TX_FAILED" };
    }

    // Decode the input data as a USDT transfer
    const rawTx = tx as unknown as { input: string; from: string; to: string; timeStamp?: string };
    const decoded = decodeUsdtTransfer(rawTx.input);
    if (!decoded) {
      return {
        valid: false,
        reason: "Transaction is not a USDT transfer(address,uint256) call",
        code: "TX_NOT_USDT_TRANSFER",
      };
    }

    // Check recipient address (case-insensitive)
    if (decoded.to.toLowerCase() !== expectedRecipient.toLowerCase()) {
      return {
        valid: false,
        reason: `Transfer recipient ${decoded.to} does not match expected ${expectedRecipient}`,
        code: "TX_WRONG_RECIPIENT",
      };
    }

    // USDT on BSC uses 6 decimals (NOT 18)
    const USDT_DECIMALS = 6n;
    const USDT_UNIT = 10n ** USDT_DECIMALS; // 1_000_000

    // Convert expected amount to raw units, accepting ±1 unit tolerance for floating point
    const expectedRaw = BigInt(Math.round(expectedAmountUsdt * 1_000_000));
    const tolerance = 1n; // 0.000001 USDT tolerance

    if (
      decoded.amount < expectedRaw - tolerance ||
      decoded.amount > expectedRaw + tolerance
    ) {
      return {
        valid: false,
        reason: `Transfer amount ${decoded.amount} (raw) does not match expected ${expectedRaw} (raw)`,
        code: "TX_WRONG_AMOUNT",
      };
    }

    // Check timestamp (must be within last 2 hours)
    const blockTimestamp = parseInt(rawTx.timeStamp ?? "0", 10);
    const twoHoursAgo = Math.floor(Date.now() / 1000) - 2 * 60 * 60;

    if (blockTimestamp < twoHoursAgo) {
      return {
        valid: false,
        reason: "Transaction is older than 2 hours",
        code: "TX_TOO_OLD",
      };
    }

    logger.info("USDT transaction verified successfully", {
      txHash,
      amount: decoded.amount.toString(),
      recipient: decoded.to,
    });

    return {
      valid: true,
      tx: {
        txHash,
        senderAddress: rawTx.from.toLowerCase(),
        recipientAddress: decoded.to.toLowerCase(),
        usdtAmountRaw: decoded.amount,
        timestamp: blockTimestamp,
        decodedTransfer: decoded,
      },
    };
  } catch (error) {
    logger.error("BscScan verification error", error);
    throw error;
  }
}

// ─── Get BNB/USDT Price from CoinGecko ───────────────────────────────────────
interface CoinGeckoPrice {
  binancecoin: { usd: number };
}

export async function getBnbUsdtPrice(): Promise<number> {
  try {
    const apiKey = process.env.COINGECKO_API_KEY;
    const headers: Record<string, string> = {};
    if (apiKey) headers["x-cg-demo-api-key"] = apiKey;

    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=binancecoin&vs_currencies=usd",
      { headers, next: { revalidate: 60 } } // Cache 60s
    );

    if (!res.ok) throw new Error(`CoinGecko error: ${res.status}`);

    const data: CoinGeckoPrice = await res.json();
    const price = data.binancecoin.usd;

    if (!price || price <= 0) throw new Error("Invalid BNB price from CoinGecko");

    logger.info("Fetched BNB/USDT price", { price });
    return price;
  } catch (error) {
    logger.error("Failed to fetch BNB price from CoinGecko", error);
    throw new Error("Could not fetch BNB/USDT exchange rate");
  }
}

// ─── Utility: USDT raw → human readable ──────────────────────────────────────
export function usdtRawToHuman(raw: bigint): number {
  return Number(raw) / 1_000_000;
}
