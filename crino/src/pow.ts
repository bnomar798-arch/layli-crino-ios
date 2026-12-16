// تحدي حساب خفيف (proof of work) قبل إنشاء فريق.
// السيرفر كيعطي معرّف، والمتصفح كيقلب على nonce اللي كيعطي SHA-256 بأصفار فالبداية.
// المستخدم كيستنى أقل من ثانية، والبوت كيدفع الثمن فكل طلب.

export type SetupChallenge = { id: string; difficulty: number }

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

async function hashHex(text: string) {
  const data = new TextEncoder().encode(text)
  return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', data)))
}

export async function solveSetupChallenge(challenge: SetupChallenge): Promise<string> {
  const zeros = Math.min(Math.max(Number(challenge.difficulty) || 4, 1), 8)
  const target = '0'.repeat(zeros)
  for (let nonce = 0; nonce < 5_000_000; nonce++) {
    if ((await hashHex(`${challenge.id}:${nonce}`)).startsWith(target)) return String(nonce)
    // كنخليو الواجهة تتنفس كل 512 محاولة باش ما تتجمّدش
    if ((nonce & 511) === 511) await new Promise((resolve) => setTimeout(resolve, 0))
  }
  throw new Error('pow-unsolved')
}
