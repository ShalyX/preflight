const { Connection, PublicKey } = require('@solana/web3.js');
const { PmAmmClient } = require('@pm-amm/sdk');

const RPC = 'https://api.devnet.solana.com';
const PROGRAM_ID = new PublicKey('GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y');
const USDC_MINT = new PublicKey('3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ');

async function main() {
  const connection = new Connection(RPC, 'confirmed');
  const programInfo = await connection.getAccountInfo(PROGRAM_ID);
  if (!programInfo) throw new Error('pm-AMM program account was not found on devnet');

  const client = PmAmmClient.readOnly(connection, PROGRAM_ID, USDC_MINT);
  const markets = await client.fetchAllMarkets(443);
  const now = Math.floor(Date.now() / 1000);
  const active = markets.filter((market) => Number(market.endTs ?? 0) > now && !market.resolved);

  console.log(JSON.stringify({
    rpc: RPC,
    programId: PROGRAM_ID.toBase58(),
    programExecutable: programInfo.executable,
    marketCount: markets.length,
    activeMarketCount: active.length,
  }, null, 2));
}

main().catch((error) => {
  console.error(error?.stack || error);
  process.exitCode = 1;
});
