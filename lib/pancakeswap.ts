import { ethers } from "ethers";
import { getBscProvider, getOperatorWallet } from "./ethers";
import { logger } from "./logger";

// ─── PancakeSwap v3 Addresses (BSC Mainnet) ───────────────────────────────────
export const PANCAKESWAP_V3 = {
  ROUTER: "0x13f4EA83D0bd40E75C8222255bc855a974568Dd4",
  FACTORY: "0x0BFbCF9fa4f9C56B0F40a671Ad40E0805A091865",
  QUOTER_V2: "0xB048Bbc1Ee6b733FFfCFb9e9CeF7375518e25997",
  WBNB: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c",
} as const;

// ─── PancakeSwap v3 Router ABI (minimal for exactInputSingle) ─────────────────
const ROUTER_ABI = [
  `function exactInputSingle(
    tuple(
      address tokenIn,
      address tokenOut,
      uint24 fee,
      address recipient,
      uint256 deadline,
      uint256 amountIn,
      uint256 amountOutMinimum,
      uint160 sqrtPriceLimitX96
    ) params
  ) external payable returns (uint256 amountOut)`,
  `function multicall(uint256 deadline, bytes[] data) external payable returns (bytes[] results)`,
] as const;

// ─── PancakeSwap v3 Quoter ABI ─────────────────────────────────────────────
const QUOTER_ABI = [
  `function quoteExactInputSingle(
    tuple(
      address tokenIn,
      address tokenOut,
      uint256 amountIn,
      uint24 fee,
      uint160 sqrtPriceLimitX96
    ) params
  ) external returns (
    uint256 amountOut,
    uint160 sqrtPriceX96After,
    uint32 initializedTicksCrossed,
    uint256 gasEstimate
  )`,
] as const;

// ─── Fee tiers to try (in order of preference for popular pairs) ──────────────
const FEE_TIERS = [500, 2500, 100, 10000] as const; // 0.05%, 0.25%, 0.01%, 1%

// ─── Get Quote (best output across fee tiers) ─────────────────────────────────
export async function getBestSwapQuote(
  targetTokenAddress: string,
  bnbAmountIn: bigint
): Promise<{ amountOut: bigint; feeTier: number }> {
  const provider = getBscProvider();
  const quoter = new ethers.Contract(
    PANCAKESWAP_V3.QUOTER_V2,
    QUOTER_ABI,
    provider
  );

  let bestOut = 0n;
  let bestFee = FEE_TIERS[0];

  for (const fee of FEE_TIERS) {
    try {
      const result = await quoter.quoteExactInputSingle.staticCall({
        tokenIn: PANCAKESWAP_V3.WBNB,
        tokenOut: targetTokenAddress,
        amountIn: bnbAmountIn,
        fee,
        sqrtPriceLimitX96: 0n,
      });

      const amountOut: bigint = result[0];
      if (amountOut > bestOut) {
        bestOut = amountOut;
        bestFee = fee;
      }

      logger.debug("Quote result", {
        fee,
        amountOut: amountOut.toString(),
      });
    } catch {
      logger.debug("No liquidity for fee tier", { fee, targetTokenAddress });
    }
  }

  if (bestOut === 0n) {
    throw new Error(
      `No liquidity found for token ${targetTokenAddress} on any PancakeSwap v3 fee tier`
    );
  }

  return { amountOut: bestOut, feeTier: bestFee };
}

// ─── Execute Swap: BNB → Target Token ─────────────────────────────────────────
export interface SwapResult {
  txHash: string;
  amountOut: bigint;
  feeTier: number;
}

export async function swapBnbForToken(
  targetTokenAddress: string,
  bnbAmountIn: bigint,
  slippageBps: number = 100 // 1% = 100 basis points
): Promise<SwapResult> {
  const wallet = getOperatorWallet();

  // Get best quote
  const { amountOut: quotedOut, feeTier } = await getBestSwapQuote(
    targetTokenAddress,
    bnbAmountIn
  );

  // Apply slippage: amountOutMinimum = quotedOut * (10000 - slippageBps) / 10000
  const amountOutMinimum =
    (quotedOut * BigInt(10000 - slippageBps)) / 10000n;

  logger.info("Executing PancakeSwap v3 swap", {
    targetToken: targetTokenAddress,
    bnbIn: bnbAmountIn.toString(),
    quotedOut: quotedOut.toString(),
    amountOutMinimum: amountOutMinimum.toString(),
    feeTier,
    slippageBps,
  });

  const router = new ethers.Contract(
    PANCAKESWAP_V3.ROUTER,
    ROUTER_ABI,
    wallet
  );

  const deadline = Math.floor(Date.now() / 1000) + 60 * 20; // 20 minutes

  const params = {
    tokenIn: PANCAKESWAP_V3.WBNB,
    tokenOut: targetTokenAddress,
    fee: feeTier,
    recipient: wallet.address,
    deadline,
    amountIn: bnbAmountIn,
    amountOutMinimum,
    sqrtPriceLimitX96: 0n,
  };

  // exactInputSingle is payable — send BNB as value
  const tx: ethers.TransactionResponse = await router.exactInputSingle(
    params,
    { value: bnbAmountIn }
  );

  logger.info("Swap tx submitted", { txHash: tx.hash, feeTier });

  const receipt = await tx.wait(1);
  if (!receipt || receipt.status !== 1) {
    throw new Error(`Swap transaction failed: ${tx.hash}`);
  }

  logger.info("Swap confirmed", { txHash: receipt.hash });

  // Parse actual amountOut from logs
  // The actual amount can differ from quote due to price movement within slippage
  // We'll re-read from the Swap event or return the minimum as conservative estimate
  // For exact balance: caller should check token balance difference
  return {
    txHash: receipt.hash,
    amountOut: amountOutMinimum, // minimum guaranteed; actual may be higher
    feeTier,
  };
}

// ─── Calculate BNB needed for a USDT amount ───────────────────────────────────
export function usdtToBnb(usdtAmount: number, bnbUsdtPrice: number): bigint {
  if (bnbUsdtPrice <= 0) throw new Error("Invalid BNB price");
  const bnbAmount = usdtAmount / bnbUsdtPrice;
  // Convert to wei (18 decimals), add 0.5% buffer for gas
  const bnbWithBuffer = bnbAmount * 1.005;
  return ethers.parseEther(bnbWithBuffer.toFixed(18));
}
