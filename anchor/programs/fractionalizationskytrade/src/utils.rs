// shared helper

use anchor_lang::prelude::*;

pub fn u64_from(data: &[u8]) -> u64 {
    u64::from_le_bytes(data.try_into().unwrap())
}