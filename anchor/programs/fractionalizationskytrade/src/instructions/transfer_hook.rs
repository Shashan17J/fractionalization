// trasnfer hook recr TWAP entries

use anchor_lang::prelude::*;
use crate::state::*;
use crate::config::*;
use crate::errors::*;
use crate::utils::*;

#[derive(Accounts)]
pub struct TransferHook<'info> {
    #[account(mut, seeds=[CONFIG_SEED], bump)]
    pub config: Account<'info, TWAPConfig>,

    /// CHECK: read-only program id
    pub reported_program: UncheckedAccount<'info>,

    pub payer: Signer<'info>,
}

pub fn transfer_hook_handler(
    ctx: Context<TransferHook>,
    data: Vec<u8>,
) -> Result<()> {
    if *ctx.accounts.reported_program.key != raydium_program_id() {
        return Err(TWAPError::NotRaydium.into());
    }

    if(data.len()) < 17 {
        return Err(TWAPError::BadInstructionData.into());
    }

    let _instr = data[0];
    let amount_in = u64_from(&data[1..9]);
    let amount_out = u64_from(&data[9..17]);

    if amount_in == 0 {
        return Ok(());
    }

    let price_fixed = ((amount_out as u128) * 1_000_000_000u128) / (amount_in as u128);

    let clock = Clock::get()?;
    let cfg = &mut ctx.accounts.config;
    let idx = (cfg.index % cfg.buffer_len) as usize;

    cfg.buffer[idx].timestamp = clock.unix_timestamp;
    cfg.buffer[idx].price_fixed = price_fixed;
    cfg.buffer[idx].amount = amount_in;

    cfg.index = (cfg.index + 1) % cfg.buffer_len;
    if cfg.len < cfg.buffer_len {
        cfg.len += 1;
    }

    Ok(())
}

