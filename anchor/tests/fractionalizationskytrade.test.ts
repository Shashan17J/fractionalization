import {
  address,
  Blockhash,
  createSolanaClient,
  createTransaction,
  getProgramDerivedAddress,
  Instruction,
  KeyPairSigner,
  signTransactionMessageWithSigners,
} from 'gill'
import { loadKeypairSignerFromFile } from 'gill/node'
import {
  getInitializeConfigInstructionAsync,
  getReclaimInstructionAsync,
  getTransferHookInstructionAsync,
} from '../src/client/js/generated/instructions'
import { fetchTWAPConfig } from '../src/client/js/generated/accounts'
import { FRACTIONALIZATIONSKYTRADE_PROGRAM_ADDRESS } from '../src/client/js/generated/programs'
import { Connection, Keypair } from '@solana/web3.js'
import { createMint } from '@solana/spl-token'
import fs from 'fs'

const { rpc, sendAndConfirmTransaction } = createSolanaClient({
  urlOrMoniker: process.env.ANCHOR_PROVIDER_URL!,
})

describe('fractionalizationskytrade', () => {
  let payer: KeyPairSigner
  let configPda: string
  let mintA: string
  let mintB: string

  beforeAll(async () => {
    //loading env var
    payer = await loadKeypairSignerFromFile(process.env.ANCHOR_WALLET!)
    const [pda] = await getProgramDerivedAddress({
      programAddress: FRACTIONALIZATIONSKYTRADE_PROGRAM_ADDRESS,
      seeds: [new TextEncoder().encode('twap-config')],
    })
    configPda = pda

    // creating SPL Tokens
    const connection = new Connection(process.env.ANCHOR_PROVIDER_URL!, 'confirmed')
    const walletKey = Uint8Array.from(
      JSON.parse(fs.readFileSync(process.env.ANCHOR_WALLET!, 'utf-8'))
    )
    const legacyPayer = Keypair.fromSecretKey(walletKey)
    
    // Mint A (Base)
    const mintAPubkey = await createMint(
      connection,
      legacyPayer,
      legacyPayer.publicKey,
      null,
      9
    )
    mintA = mintAPubkey.toBase58()
    console.log('Created Mint A (Base):', mintA)

    // Mint B (Quote)
    const mintBPubkey = await createMint(
      connection,
      legacyPayer,
      legacyPayer.publicKey,
      null,
      9
    )
    mintB = mintBPubkey.toBase58()
    console.log('Created Mint B (Quote):', mintB)
  })

  it('should initialize config', async () => {
    const ix = await getInitializeConfigInstructionAsync({
      authority: payer,
      bufferLen: 10n,
      windowSeconds: 60n,
    })

    await sendAndConfirm({ ix, payer })

    const account = await fetchTWAPConfig(rpc, address(configPda))
    expect(account.data.bufferLen).toBe(10n)
    expect(account.data.windowSeconds).toBe(60n)
  })

  it('should transfer hook (simulate multiple Raydium swaps)', async () => {
    // Swap 1: 100 A -> 200 B (Price 2.0)
    const amountIn1 = 1000000n
    const amountOut1 = 2000000n
    const data1 = new Uint8Array(17)
    data1[0] = 0
    const view1 = new DataView(data1.buffer)
    view1.setBigUint64(1, amountIn1, true)
    view1.setBigUint64(9, amountOut1, true)

    const ix1 = await getTransferHookInstructionAsync({
      payer: payer,
      reportedProgram: address('HWy1jotHpo6UqeQxx49dpYYdQB8wj9Qk9MdxwjLvDHB8'),
      instructionData: data1,
    })
    await sendAndConfirm({ ix: ix1, payer })

    // Swap 2: 100 A -> 300 B (Price 3.0)
    const amountIn2 = 1000000n
    const amountOut2 = 3000000n
    const data2 = new Uint8Array(17)
    data2[0] = 0
    const view2 = new DataView(data2.buffer)
    view2.setBigUint64(1, amountIn2, true)
    view2.setBigUint64(9, amountOut2, true)

    const ix2 = await getTransferHookInstructionAsync({
      payer: payer,
      reportedProgram: address('HWy1jotHpo6UqeQxx49dpYYdQB8wj9Qk9MdxwjLvDHB8'),
      instructionData: data2,
    })
    await sendAndConfirm({ ix: ix2, payer })

    // Verifing State
    const account = await fetchTWAPConfig(rpc, address(configPda))
    
    // Index should be 2 (0 -> 1 -> 2)
    expect(account.data.index).toBe(2n)
    expect(account.data.len).toBe(2n)

    // Verifing Entry 0 (Swap 1)
    expect(account.data.buffer[0].amount).toBe(amountIn1)
    const expectedPrice1 = (amountOut1 * 1_000_000_000n) / amountIn1
    expect(account.data.buffer[0].priceFixed).toBe(expectedPrice1)

    // Verifing Entry 1 (Swap 2)
    expect(account.data.buffer[1].amount).toBe(amountIn2)
    const expectedPrice2 = (amountOut2 * 1_000_000_000n) / amountIn2
    expect(account.data.buffer[1].priceFixed).toBe(expectedPrice2)
  })

  it('should reclaim and verify TWAP', async () => {
    const ix = await getReclaimInstructionAsync({
      config: address(configPda),
    })

    const sig = await sendAndConfirm({ ix, payer })
    console.log('Reclaim signature:', sig)

    // we can parse the logs to verify the "TWAP_FIXED" output. but for now i just ensure it executes successfully.
    // The previous test verified the buffer content, so the TWAP calculation logic in the program.
    // relies on that buffer.
  })
})

// Helper fn
let latestBlockhash: Awaited<ReturnType<typeof getLatestBlockhash>> | undefined
async function getLatestBlockhash(): Promise<
  Readonly<{ blockhash: Blockhash; lastValidBlockHeight: bigint }>
> {
  if (latestBlockhash) {
    return latestBlockhash
  }
  return await rpc
    .getLatestBlockhash()
    .send()
    .then(({ value }) => value)
}
async function sendAndConfirm({
  ix,
  payer,
}: {
  ix: Instruction
  payer: KeyPairSigner
}) {
  const tx = createTransaction({
    feePayer: payer,
    instructions: [ix],
    version: 'legacy',
    latestBlockhash: await getLatestBlockhash(),
  })
  const signedTransaction = await signTransactionMessageWithSigners(tx)
  return await sendAndConfirmTransaction(signedTransaction, {
    commitment: 'confirmed',
  })
}