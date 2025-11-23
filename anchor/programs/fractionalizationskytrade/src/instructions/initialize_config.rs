// init configs

use anchor_lang::prelude::*;
use crate::state::*;
use crate::config::*;

#[derive(Accounts)]
pub struct InitializeConfig<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

     #[account(
        init,
        payer = authority,
        space = TWAPConfig::MAX_SIZE,
        seeds = [CONFIG_SEED],
        bump
    )]
    pub config: Account<'info, TWAPConfig>,

    pub system_program: Program<'info, System>
}

pub fn initialize_config_handler(
    ctx: Context<InitializeConfig>,
    buffer_len: u64,
    window_seconds: u64,
) -> Result<()> {
    let cfg = &mut ctx.accounts.config;

    cfg.authority = *ctx.accounts.authority.key;
    cfg.buffer_len = buffer_len;
    cfg.window_seconds = window_seconds;
    cfg.index = 0;
    cfg.len = 0;

    cfg.buffer = vec![PricePoint::default(); buffer_len as usize];

    Ok(())
}