import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { setSessionCookie, encodeSession } from '@/lib/cookie-session'

export async function POST(req: NextRequest) {
  try {
    const db = await getDb()
    const demoEmail = 'demo@tradejournal.app'
    const demoName = 'Demo Trader'

    let user = await db.user.findUnique({ where: { email: demoEmail } })
    if (!user) {
      user = await db.user.create({ data: { email: demoEmail, name: demoName, passwordHash: 'demo-no-password', image: null } })
    }

    const demoUserId = user.email
    await db.trade.deleteMany({ where: { userId: demoUserId } })
    if (user.id !== demoUserId) { await db.trade.deleteMany({ where: { userId: user.id } }).catch(() => {}) }
    await db.trade.createMany({ data: buildDemoTrades(demoUserId) })

    const sessionData = { user: { id: user.id, name: user.name || demoName, email: user.email, image: user.image }, expires: Date.now() + 30 * 24 * 60 * 60 * 1000 }
    const res = NextResponse.json({ ok: true, user: sessionData.user })
    const sessionB64 = encodeSession(sessionData)
    setSessionCookie(res, sessionB64, req)
    return res
  } catch (e) {
    console.error('Demo login error:', e)
    return NextResponse.json({ error: 'Failed to start demo session' }, { status: 500 })
  }
}

function buildDemoTrades(userId: string) {
  const instruments = ['XAUUSD', 'EURUSD', 'GBPJPY', 'BTCUSD', 'US30']
  const strategies = ['Breakout', 'Pullback', 'Reversal', 'News', 'Range']
  const moods = ['Calm', 'Confident', 'Hesitant', 'FOMO']
  const ruleFollowed = ['Yes', 'No', 'Partially']
  const comments = ['Clean breakout above resistance, scaled in with 2 lots.', 'Stopped out — market reversed right after entry.', 'Pullback to 20 EMA, perfect bounce.', 'News spike caught me off guard, exited at BE.', 'Trend continuation trade, rode the momentum.', '', 'Range scalp, quick 15 pips.', 'FOMO entry, should have waited for confirmation.', 'Reversal at key support, good R:R.', '']
  const trades: Array<{ tradeAt: Date; side: string; result: string; amount: number; comment: string; instrument: string; lotSize: number; plannedRisk: number; strategy: string; mood: string; ruleFollowed: string; userId: string }> = []
  const now = Date.now()
  const sixMonths = 180 * 24 * 60 * 60 * 1000
  for (let i = 0; i < 22; i++) {
    const tradeAt = new Date(now - (sixMonths * (22 - i)) / 22 - Math.random() * 3 * 24 * 60 * 60 * 1000)
    const r = i % 10
    let result: string, amount: number
    if (r < 6) { result = 'TP'; amount = Math.round((50 + Math.random() * 250) * 100) / 100 }
    else if (r < 9) { result = 'SL'; amount = -Math.round((50 + Math.random() * 150) * 100) / 100 }
    else { result = 'BE'; amount = 0 }
    trades.push({ tradeAt, side: i % 3 === 0 ? 'SELL' : 'BUY', result, amount, comment: comments[i % comments.length], instrument: instruments[i % instruments.length], lotSize: Math.round((0.01 + Math.random() * 0.49) * 100) / 100, plannedRisk: Math.round((50 + Math.random() * 50) * 100) / 100, strategy: strategies[i % strategies.length], mood: moods[i % moods.length], ruleFollowed: ruleFollowed[i % ruleFollowed.length], userId })
  }
  return trades
}
