// reclaim instr for computing TWAP and logging it

use anchor_lang::prelude::*;
use crate::state::*;
use crate::config::*;

#[derive(Accounts)]
pub struct Reclaim<'info> {
    #[account(seeds=[CONFIG_SEED], bump)]
    pub config: Account<'info, TWAPConfig>,
}

pub fn reclaim_handler(ctx: Context<Reclaim>) -> Result<()> {
    let cfg = &ctx.accounts.config;
    let now = Clock::get()?.unix_timestamp;

    let mut w_sum: u128 = 0;
    let mut w_total: u128 = 0;

    for i in 0..(cfg.len as usize) {
        let p = &cfg.buffer[i];

        let age = now - p.timestamp;

        if age < 0 || (age as u64) > cfg.window_seconds {
            continue;
        }

        let w = p.amount as u128;
        w_sum += p.price_fixed * w;
        w_total += w;
    }

    if w_total == 0 {
        msg!("TWAP_FIXED: 0")
    }else {
        let twap = w_sum / w_total;
        msg!("TWAP_FIXED: {}", twap);
    }

    Ok(())

}