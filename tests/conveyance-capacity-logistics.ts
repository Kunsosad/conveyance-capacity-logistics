import * as anchor from "@coral-xyz/anchor";
import idl from "../target/idl/conveyance_capacity_logistics.json";

describe("conveyance-capacity-logistics", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const programId = new anchor.web3.PublicKey(
    "PoolRai1y2mci7o7rK4b8vfKeGQp2w2Y1M9L5p2jQxN7"
  );
  const programIdl = { ...idl } as anchor.Idl & { address?: string };
  programIdl.address = programId.toBase58();
  const program = new anchor.Program(programIdl, provider);

  it("Is initialized!", async () => {
    const tx = await program.methods.initialize().rpc();
    console.log("Your transaction signature", tx);
  });
});
