use anchor_lang::prelude::*;

pub mod state;
pub mod config;
pub mod errors;
pub mod utils;
pub mod instructions;

use instructions::*;

declare_id!("JAVuBXeBZqXNtS73azhBDAoYaaAFfo4gWXoZe2e7Jf8H");

#[program]
pub mod fractionalizationskytrade {
    use super::*;

    // init config
   pub fn initialize_config(
        ctx: Context<InitializeConfig>,
        buffer_len: u64,
        window_seconds: u64,
    ) -> Result<()> {
        initialize_config::initialize_config_handler(ctx, buffer_len, window_seconds)
    }

    // transfer hook
    pub fn transfer_hook(
        ctx: Context<TransferHook>,
        instruction_data: Vec<u8>,
    ) -> Result<()> {
        transfer_hook::transfer_hook_handler(ctx, instruction_data)
    }

    // reclaim
    pub fn reclaim(ctx: Context<Reclaim>) -> Result<()> {
        reclaim::reclaim_handler(ctx)
    }

}
