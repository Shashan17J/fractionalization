use anchor_lang::prelude::*;

#[error_code]
pub enum TWAPError {
    #[msg("Not a Raydium instruction")]
    NotRaydium,

    #[msg("Malformed Raydium instruction")]
    BadInstructionData,
}