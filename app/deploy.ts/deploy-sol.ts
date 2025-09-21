import * as anchor from "@coral-xyz/anchor";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import idl from "../../target/idl/conveyance_capacity_logistics.json";

const PROGRAM_ID = new PublicKey("PoolRai1y2mci7o7rK4b8vfKeGQp2w2Y1M9L5p2jQxN7");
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
  console.log("order:", orderPda.toBase58());

  await program.methods
    .depositEscrow(new anchor.BN(priceLamports))
    .accounts({
      order: orderPda,
      escrowVault: vaultPda,
      rider: rider.publicKey,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  console.log("deposited:", priceLamports, "lamports");

  const driver = rider.publicKey;
  await program.methods
    .completeAndPayout()
    .accounts({
      order: orderPda,
      escrowVaultAuth: vaultAuth,
      escrowVault: vaultPda,
      rider: rider.publicKey,
      driver,
      feeOwner: FEE_OWNER,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  console.log("payout done");
}

main().catch((e) => {
  console.error("error:", e);
  process.exit(1);
});
