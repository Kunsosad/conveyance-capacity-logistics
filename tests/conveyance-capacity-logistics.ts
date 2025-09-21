import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { ConveyanceCapacityLogistics } from "../target/types/conveyance_capacity_logistics";

describe("conveyance-capacity-logistics", () => {
  // Configure the client to use the local cluster.
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.conveyanceCapacityLogistics as Program<ConveyanceCapacityLogistics>;

  it("Is initialized!", async () => {
    // Add your test here.
    const tx = await program.methods.initialize().rpc();
    console.log("Your transaction signature", tx);
  });
});
