# Final pilot usability pass

Observed: a real tester could not find the wallet funding disclosure, the external landing page did not expose a claim form, and the order path reported only insufficient balance. The PREDICT faucet returned HTTP 429, so no successful claim should be implied. The existing hosted trade receipt remains the fallback proof.

## Release order

1. Make Claim test funds visible in the header. The connected-wallet panel shows the exact devnet SOL and PREDICT mock USDC balances, a public address and copy control, a refresh control, and disconnect as a separate action. A claim uses only the connected public address and surfaces upstream failure, cap and pending states.
2. In the trade flow show which token is short and link directly to funding. Use a real mock-collateral balance for Max; do not label the order cap as wallet Max. If RPC could not read balances, distinguish unknown from zero. Do not request the wallet signature for a known shortage.
3. Keep Home focused on the product and recorded proof; put quote and review in a dedicated Markets view. Keep the tested fixture first. Show additional RPC markets as browse-only when their settlement is not verified for Preflight. Do not replace the quote guard or extend writing to those rows.

## Verify before release

Signed-out browsing, connected-zero balance, funded balance, 429 or actual claim outcome, no wallet request on known shortfall, unchanged reviewed minimum, receipt matching, mobile dropdown, deep links and reload. Verify the existing hosted flow before switching it over. Do not count a team smoke test as independent traction.
