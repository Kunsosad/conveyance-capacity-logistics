import * as anchor from "@coral-xyz/anchor";
import { PublicKey, SystemProgram } from "@solana/web3.js";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const IDL = require("../target/idl/conveyance_capacity_logistics.json") as anchor.Idl;

const PROGRAM_ID = new PublicKey("PoolRai1y2mci7o7rK4b8vfKeGQp2w2Y1M9L5p2jQxN7");
const FEE_OWNER  = new PublicKey("PUT_FEE_OWNER_PUBKEY_HERE");

const le64 = (n: number) => Buffer.from(new anchor.BN(n).toArrayLike(Buffer, "le", 8));

async function main() {
  const provider = anchor.AnchorProvider.env() as anchor.AnchorProvider;
  anchor.setProvider(provider);
  const program = new anchor.Program(IDL, PROGRAM_ID);
  const rider = provider.wallet as anchor.Wallet;

  const now = Math.floor(Date.now() / 1000);
  const pickupTs = now + 600;
  const expireTs = now + 3600;
  const priceLamports = Math.floor(0.02 * 1e9);

  const [orderPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("order"), rider.publicKey.toBuffer(), le64(pickupTs)],
    PROGRAM_ID
  );
  const [vaultPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("vault"), orderPda.toBuffer()],
    PROGRAM_ID
  );
  const [vaultAuth] = PublicKey.findProgramAddressSync(
    [Buffer.from("escrow-auth"), orderPda.toBuffer()],
    PROGRAM_ID
  );

  await program.methods
    .createOrder(
      new anchor.BN(priceLamports),
      new anchor.BN(pickupTs),
      new anchor.BN(expireTs)
    )
    .accounts({
      order: orderPda,
      escrowVault: vaultPda,
      escrowVaultAuth: vaultAuth,
      rider: rider.publicKey,
      feeOwner: FEE_OWNER,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  await program.methods
    .depositEscrow(new anchor.BN(priceLamports))
    .accounts({
      order: orderPda,
      escrowVault: vaultPda,
      rider: rider.publicKey,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  await program.methods
    .completeAndPayout()
    .accounts({
      order: orderPda,
      escrowVaultAuth: vaultAuth,
      escrowVault: vaultPda,
      rider: rider.publicKey,
      driver: rider.publicKey,
      feeOwner: FEE_OWNER,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  console.log("✅ Flow done");
}

main().catch((e) => {
  console.error("❌", e);
  process.exit(1);
});
