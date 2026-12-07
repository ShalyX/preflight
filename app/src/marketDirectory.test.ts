import { Connection } from '@solana/web3.js'
import { expect, it } from 'vitest'
import { loadMarketDirectory } from './marketDirectory.ts'
import { PROGRAM_ID, RPC_URL } from './pmAmm'

const marketAddress = 'DhFGat8avBXxyBJdgygh7BLGMsmswDS1GJbyf7Us2ayU'
// Read-only devnet RPC capture at confirmed slot 530515131. This is test data, not a UI fallback.
const marketData = '277VNwDjxppBxiCJsaPeJ4+oYwrl8THh12iEWN65jtTyjLtbVgsYbrL2vMSROKIBJT9fnCWGmj5XTTzCQISc02i1qqi5w/e8E4Qvh8D7MZb8k9ZKcCGKn1dwssnsmvLK2qYO75VVoiUwsjgJ+HQfA+LZQVVpu7Xri6snCVjkIoY2E8s72zD5SVljiqIGBhrT+Gr8/yu0mt3P6MxEfW1+TCN4Pq6kkrF2UK+QN5NDLnSehxBrAAAAAAC1hGsAAAAADrw/C3/vVmIAAAAAAAAAACzuHSSpNeaTXwMAAAAAAABcYN3ljFYaQqEAAAAAAAAAZ4oQawAAAACKO0utAQAAAAAAAAAAAAAAhkjMnwAAAAAAAAAAAAAAAP4HAAAAAAAA+QIAAAAAAAAAAAAAAAAAtMQEAAAAAAAAAAD/U29sYW5hIGFib3ZlICQxMDAgb24gMSBNYXJjaD8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHgFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4YeQQAAAAAAAAAAAAAAAAAAAAAAAA='

function capturedAccount(owner = PROGRAM_ID.toBase58(), data = marketData) {
  return { owner, data: [data, 'base64'], lamports: 1, executable: false, rentEpoch: 0 }
}

type RpcRequest = { id: string; method: string; params: [string[], { commitment: string }] }

function directoryRpc(response: (request: RpcRequest) => unknown[]) {
  const requests: RpcRequest[] = []
  const connection = new Connection(RPC_URL, {
    fetch: async (_url, init) => {
      const request: RpcRequest = JSON.parse(String(init?.body))
      requests.push(request)
      return Response.json({ jsonrpc: '2.0', id: request.id, result: {
        context: { slot: 530515131 }, value: response(request),
      } })
    },
  })
  return { connection, requests }
}

it('decodes a captured pm-AMM account in one bounded devnet batch', async () => {
  const { connection, requests } = directoryRpc(({ params: [addresses] }) =>
    addresses.map((address) => address === marketAddress ? capturedAccount() : null))

  const result = await loadMarketDirectory(connection)

  expect(requests).toHaveLength(1)
  const [{ method, params: [addresses, config] }] = requests
  expect(method).toBe('getMultipleAccounts')
  expect(addresses).toHaveLength(6)
  expect(new Set(addresses).size).toBe(6)
  expect(config.commitment).toBe('confirmed')
  expect(result.markets).toEqual([{
    address: marketAddress,
    name: 'Solana above $100 on 1 March?',
    closeAtMs: Date.parse('2027-03-01T00:00:00Z'),
    resolved: false,
  }])
})

it('ignores an incorrectly owned account without presenting it as a market', async () => {
  const { connection } = directoryRpc(({ params: [addresses] }) =>
    addresses.map((address) => address === marketAddress ? capturedAccount('11111111111111111111111111111111') : null))

  expect((await loadMarketDirectory(connection)).markets).toEqual([])
})

it('keeps valid rows when another seed has malformed program account data', async () => {
  const { connection } = directoryRpc(({ params: [addresses] }) =>
    addresses.map((address, index) => address === marketAddress ? capturedAccount() : index === 1 ? capturedAccount(undefined, 'AA==') : null))

  expect((await loadMarketDirectory(connection)).markets.map(({ address }) => address)).toEqual([marketAddress])
})

it('reports an incomplete batch as a load failure rather than pairing rows to the wrong addresses', async () => {
  const { connection } = directoryRpc(() => [capturedAccount()])

  await expect(loadMarketDirectory(connection)).rejects.toThrow('Incomplete directory RPC response')
})
