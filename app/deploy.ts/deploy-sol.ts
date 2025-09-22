import * as anchor from "@coral-xyz/anchor";
import { PublicKey, SystemProgram } from "@solana/web3.js";

// Né lỗi TS khi import JSON
// eslint-disable-next-line @typescript-eslint/no-var-requires
const IDL = require("../target/idl/conveyance_capacity_logistics.json") as anchor.Idl;

// === CONFIG ===
const PROGRAM_ID = new PublicKey("PoolRai1y2mci7o7rK4b8vfKeGQp2w2Y1M9L5p2jQxN7");
const FEE_OWNER  = new PublicKey("PUT_FEE_OWNER_PUBKEY_HERE");

// number -> 8 bytes little-endian (seed PDA theo pickupTs)
const le64 = (n: number) => Buffer.from(new anchor.BN(n).toArrayLike(Buffer, "le", 8));

async function main() {
  // 1) Provider trước
  const provider = anchor.AnchorProvider.env() as anchor.AnchorProvider;
  anchor.setProvider(provider);

  // 2) Program: KHÔNG truyền provider để tránh overload
  const program = new anchor.Program(IDL, PROGRAM_ID);

  const rider = provider.wallet as anchor.Wallet;

  // Demo inputs
  const now = Math.floor(Date.now() / 1000);
  const pickupTs = now + 600;      // 10 phút nữa
  const expireTs = now + 3600;     // 60 phút
  const priceLamports = Math.floor(0.02 * 1e9); // 0.02 SOL

  // PDAs (khớp seeds ở lib.rs)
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

  // 1) create_order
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
  console.log("✅ create_order:", orderPda.toBase58());

  // 2) deposit_escrow
  await program.methods
    .depositEscrow(new anchor.BN(priceLamports))
    .accounts({
      order: orderPda,
      escrowVault: vaultPda,
      rider: rider.publicKey,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  console.log("✅ deposit_escrow:", priceLamports, "lamports");

  // 3) complete_and_payout (demo: rider cũng là driver)
  await program.methods
    .completeAndPayout()
    .accounts({
      order: orderPda,
      escrowVaultAuth: vaultAuth,
      escrowVault: vaultPda,
      rider: rider.publicKey,
      driver: rider.publicKey, // TODO: đổi sang pubkey tài xế thật
      feeOwner: FEE_OWNER,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  console.log("✅ payout done");
}

main().catch((e) => {
  console.error("❌", e);
  process.exit(1);
});
