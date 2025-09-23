use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};

declare_id!("PoolRai1y2mci7o7rK4b8vfKeGQp2w2Y1M9L5p2jQxN7"); // <-- nhớ dùng Base58 hợp lệ (số "1", không phải chữ "I")

/// Phí nền tảng: 2.00% (200 bps)
const FEE_BPS: u16 = 200;
const BPS_DENOM: u64 = 10_000;

/// State order lưu ở PDA: [b"order", rider, pickup_ts_le]
#[account]
pub struct Order {
    pub rider: Pubkey,
    pub driver: Option<Pubkey>,
    pub price_lamports: u64,
    pub pickup_ts: i64,
    pub expire_ts: i64,
    pub status: OrderStatus,
    pub bump_order: u8,
    pub bump_vault: u8,
}

impl Order {
    pub const SIZE: usize =
        32 +            // rider
        1 + 32 +        // driver (Option<Pubkey>)
        8 +             // price
        8 + 8 +         // pickup_ts + expire_ts
        1 +             // status
        1 + 1;          // bumps
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq)]
pub enum OrderStatus {
    Created,
    Deposited,
    Completed,
    Cancelled,
}

#[program]
pub mod conveyance_capacity_logistics {
    use super::*;

    /// Tạo lệnh (PDA order) + khởi tạo ví escrow (PDA vault – account owned by program)
    pub fn create_order(
        ctx: Context<CreateOrder>,
        price_lamports: u64,
        pickup_ts: i64,
        expire_ts: i64,
    ) -> Result<()> {
        require!(price_lamports > 0, ErrorCode::InvalidAmount);
        require!(expire_ts > pickup_ts, ErrorCode::InvalidTime);

        let order = &mut ctx.accounts.order;
        order.rider = ctx.accounts.rider.key();
        order.driver = None;
        order.price_lamports = price_lamports;
        order.pickup_ts = pickup_ts;
        order.expire_ts = expire_ts;
        order.status = OrderStatus::Created;
        order.bump_order = *ctx.bumps.get("order").unwrap();
        order.bump_vault = *ctx.bumps.get("escrow_vault").unwrap();

        Ok(())
    }

    /// Rider nạp SOL vào vault
    pub fn deposit_escrow(ctx: Context<DepositEscrow>, amount: u64) -> Result<()> {
        let order = &mut ctx.accounts.order;
        require!(order.status == OrderStatus::Created, ErrorCode::WrongStatus);
        require!(amount == order.price_lamports, ErrorCode::AmountMustEqualPrice);

        // chuyển từ rider -> vault
        let cpi = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            Transfer {
                from: ctx.accounts.rider.to_account_info(),
                to: ctx.accounts.escrow_vault.to_account_info(),
            },
        );
        transfer(cpi, amount)?;

        order.status = OrderStatus::Deposited;
        Ok(())
    }

    /// Hoàn tất & thanh toán (demo: driver truyền vào qua accounts; sau này bạn có Accept để set driver)
    pub fn complete_and_payout(ctx: Context<CompleteAndPayout>) -> Result<()> {
        let order = &mut ctx.accounts.order;
        require!(order.status == OrderStatus::Deposited, ErrorCod
