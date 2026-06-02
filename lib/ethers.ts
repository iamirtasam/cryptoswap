import { ethers } from "ethers";
import { logger } from "./logger";

// ─── Provider (BSC Mainnet) ───────────────────────────────────────────────────
let _provider: ethers.JsonRpcProvider | null = null;

export function getBscProvider(): ethers.JsonRpcProvider {
  if (!_provider) {
    const rpcUrl = process.env.BSC_RPC_URL;
    if (!rpcUrl) throw new Error("BSC_RPC_URL environment variable is not set");

    _provider = new ethers.JsonRpcProvider(rpcUrl, {
      chainId: 56,
      name: "bnb",
    });

    logger.info("BSC provider initialized", { rpcUrl });
  }
  return _provider;
}

// ─── Operator Wallet ──────────────────────────────────────────────────────────
// Private key is ONLY read from environment — never hardcoded.
export function getOperatorWallet(): ethers.Wallet {
  const privateKey = process.env.OPERATOR_WALLET_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error(
      "OPERATOR_WALLET_PRIVATE_KEY environment variable is not set"
    );
  }
  const provider = getBscProvider();
  return new ethers.Wallet(privateKey, provider);
}

// ─── ERC-20 ABI (minimal — transfer + balanceOf + decimals) ──────────────────
export const ERC20_ABI = [
  "function transfer(address to, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
] as const;

// ─── Get ERC-20 Contract ──────────────────────────────────────────────────────
export function getErc20Contract(
  tokenAddress: string,
  signerOrProvider?: ethers.Signer | ethers.Provider
): ethers.Contract {
  const providerOrSigner = signerOrProvider ?? getBscProvider();
  return new ethers.Contract(tokenAddress, ERC20_ABI, providerOrSigner);
}

// ─── Token Transfer ───────────────────────────────────────────────────────────
export async function sendTokens(
  tokenAddress: string,
  toAddress: string,
  amount: bigint
): Promise<ethers.TransactionReceipt> {
  const wallet = getOperatorWallet();
  const contract = getErc20Contract(tokenAddress, wallet);

  logger.info("Initiating token transfer", {
    tokenAddress,
    toAddress,
    amount: amount.toString(),
  });

  const tx: ethers.TransactionResponse = await contract.transfer(
    toAddress,
    amount
  );
  logger.info("Token transfer tx submitted", { txHash: tx.hash });

  const receipt = await tx.wait(1); // Wait for 1 confirmation
  if (!receipt || receipt.status !== 1) {
    throw new Error(`Token transfer failed: ${tx.hash}`);
  }

  logger.info("Token transfer confirmed", { txHash: receipt.hash });
  return receipt;
}

// ─── Get Token Balance ────────────────────────────────────────────────────────
export async function getTokenBalance(
  tokenAddress: string,
  walletAddress: string
): Promise<bigint> {
  const contract = getErc20Contract(tokenAddress);
  return contract.balanceOf(walletAddress) as Promise<bigint>;
}

// ─── Decode USDT Transfer Input Data ─────────────────────────────────────────
// USDT transfer(address,uint256) selector: 0xa9059cbb
const TRANSFER_SELECTOR = "0xa9059cbb";

export interface DecodedTransfer {
  to: string;
  amount: bigint;
}

export function decodeUsdtTransfer(inputData: string): DecodedTransfer | null {
  try {
    if (!inputData.startsWith(TRANSFER_SELECTOR)) return null;

    const iface = new ethers.Interface([
      "function transfer(address to, uint256 amount)",
    ]);
    const decoded = iface.decodeFunctionData("transfer", inputData);

    return {
      to: (decoded[0] as string).toLowerCase(),
      amount: decoded[1] as bigint,
    };
  } catch {
    return null;
  }
}
