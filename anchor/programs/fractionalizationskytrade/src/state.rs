use anchor_lang::prelude::*;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Default, Debug)]
pub struct PricePoint {
    pub timestamp: i64,
    pub price_fixed: u128,
    pub amount: u64,
}

#[account]
pub struct TWAPConfig {
    pub authority: Pubkey,
    pub buffer_len: u64,
    pub window_seconds: u64,
    pub index: u64,
    pub len: u64,
    pub buffer: Vec<PricePoint>
}

impl TWAPConfig {
    pub const MAX_BUFFER_LEN: usize = 256;
    pub const MAX_SIZE: usize = 8
        + 32
        + 8
        + 8
        + 8
        + 8
        + (Self::MAX_BUFFER_LEN * (8 + 16 + 8));
}