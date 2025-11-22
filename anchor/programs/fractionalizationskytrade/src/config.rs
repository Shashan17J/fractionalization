//PDA seeds and Raydium Program Id

use anchor_lang::prelude::*;
use std::str::FromStr;

pub const CONFIG_SEED: &[u8] = b"twap-config";

// Devnet
pub fn raydium_program_id() -> Pubkey {
    Pubkey::from_str("HWy1jotHpo6UqeQxx49dpYYdQB8wj9Qk9MdxwjLvDHB8").unwrap()
}