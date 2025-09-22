use anchor_lang::prelude::*;

declare_id!("PoolRai1y2mci7o7rK4b8vfKeGQp2w2Y1M9L5p2jQxN7"); // thay bằng programId thật sau deploy

#[program]
pub mod conveyance_capacity_logistics {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let state = &mut ctx.accounts.state;
        state.authority = ctx.accounts.authority.key();
        state.bump = *ctx.bumps.get("state").unwrap();
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + State::SIZE,
        seeds = [b"state", authority.key().as_ref()],
        bump
    )]
    pub state: Account<'info, State>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[account]
pub struct State {
    pub authority: Pubkey,
    pub bump: u8,
}
impl State {
    pub const SIZE: usize = 32 + 1;
}
use anchor_lang::prelude::*;

declare_id!("PoolRai1y2mci7o7rK4b8vfKeGQp2w2Y1M9L5p2jQxN7");

#[program]
pub mod conveyance_capacity_logistics {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("Program initialized!");
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
