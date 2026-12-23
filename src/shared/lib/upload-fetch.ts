/** fetch() for upload routes: if the server asks for verification, show it once and retry. */
type Listener = (resolve: (passed: boolean) => void) => void

let listener: Listener | null = null
let pending: Promise<boolean> | null = null

export function onVerifyRequest(next: Listener | null) {
  listener = next
}

function verify(): Promise<boolean> {
  pending ??= new Promise<boolean>((resolve) => (listener ? listener(resolve) : resolve(false))).finally(() => {
    pending = null
  })
  return pending
}

export async function uploadFetch(input: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(input, init)
  if (res.status !== 403) return res
  const body = await res.clone().json().catch(() => null)
  if (body?.code !== 'VERIFY_REQUIRED' || !(await verify())) return res
  return fetch(input, init)
}
