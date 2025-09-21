import * as anchor from "@coral-xyz/anchor";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import idl from "../../target/idl/conveyance_capacity_logistics.json";

const PROGRAM_ID = new PublicKey("PoolRai1y2mci7o7rK4b8vfKeGQp2w2Y1M9L5p2jQxN7");
const USDC = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
const FEE_OWNER = new PublicKey("PUT_FEE_OWNER_PUBKEY_HERE");

const programIdl = { ...idl } as anchor.Idl & { address?: string };
programIdl.address = PROGRAM_ID.toBase58();

const le64 = (n: number) =>
  Buffer.from(new anchor.BN(n).toArrayLike(Buffer, "le", 8));

async function main() {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = new anchor.Program(programIdl, provider);
  const rider = provider.wallet as anchor.Wallet;

  const now = Math.floor(Date.now() / 1000);
  const pickupTs = now + 600;
  const expireTs = now + 3600;

  const [orderPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("order"), rider.publicKey.toBuffer(), le64(pickupTs)],
    PROGRAM_ID
  );
  const [escrowAuth] = PublicKey.findProgramAddressSync(
    [Buffer.from("escrow-auth"), orderPda.toBuffer()],
    PROGRAM_ID
  );

  const escrowVault = getAssociatedTokenAddressSync(USDC, escrowAuth, true);
  const riderAta = getAssociatedTokenAddressSync(USDC, rider.publicKey);
  const feeVault = getAssociatedTokenAddressSync(USDC, FEE_OWNER, true);

  await program.methods
    .createOrder(
      new anchor.BN(1_000_000),
      new anchor.BN(pickupTs),
      new anchor.BN(expireTs)
    )
    .accounts({
      order: orderPda,
      rider: rider.publicKey,
      feeOwner: FEE_OWNER,
      escrowVaultAuth: escrowAuth,
      escrowVault,
      feeVault,
      usdcMint: USDC,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  console.log("order created:", orderPda.toBase58());

  await program.methods
    .depositEscrow(new anchor.BN(1_000_000))
    .accounts({
      order: orderPda,
      rider: rider.publicKey,
      escrowVaultAuth: escrowAuth,
      escrowVault,
      riderAta,
      usdcMint: USDC,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  console.log("escrow deposited");

  const driver = rider.publicKey;
  const driverAta = getAssociatedTokenAddressSync(USDC, driver);

  await program.methods
    .completeAndPayout()
    .accounts({
      order: orderPda,
      rider: rider.publicKey,
      escrowVaultAuth: escrowAuth,
      escrowVault,
      driverAta,
      feeOwner: FEE_OWNER,
      feeVault,
      driver,
      usdcMint: USDC,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  console.log("payout done");
}

main().catch((e) => {
  console.error("error:", e);
  process.exit(1);
});
