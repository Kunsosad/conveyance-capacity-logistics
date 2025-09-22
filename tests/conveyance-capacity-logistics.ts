import * as anchor from "@coral-xyz/anchor";
import { PublicKey } from "@coral-xyz/anchor/dist/cjs/web3.js";
import idl from "../target/idl/conveyance_capacity_logistics.json";

describe("conveyance-capacity-logistics", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const programId = new PublicKey("PoolRaiIy2mci07rK4b8vfKGQp2w2MYL9Lp2jQXN7");
  const program = new anchor.Program(idl as anchor.Idl, programId, provider);

  it("Is initialized", async () => {
    const txSig = await program.methods.initialize().rpc(); // tên method giống trong IDL
    console.log("Your transaction signature:", txSig);
  });
});
