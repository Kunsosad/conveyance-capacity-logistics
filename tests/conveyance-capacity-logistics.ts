import * as anchor from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const IDL = require("../target/idl/conveyance_capacity_logistics.json") as anchor.Idl;

const PROGRAM_ID = new PublicKey("PoolRaiIy2mci07rK4b8vfKGQp2w2MYL9Lp2jQXN7");

describe("conveyance-capacity-logistics", () => {
  const provider = anchor.AnchorProvider.env() as anchor.AnchorProvider;
  anchor.setProvider(provider);

  // ✅ bỏ provider ra, chỉ giữ 2 tham số
  const program = new anchor.Program(IDL, PROGRAM_ID);

  it("IDL loads & program initialized", async () => {
    const names = (program.idl.instructions ?? []).map((i) => i.name);
    console.log("IDL instructions:", names);

    if ("initialize" in (program.methods as any)) {
      const sig = await (program.methods as any).initialize().rpc();
      console.log("initialize tx:", sig);
    } else {
      console.log("No initialize() in IDL, skip calling.");
    }
  });
});
