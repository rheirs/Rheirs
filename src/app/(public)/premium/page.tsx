import { Metadata } from 'next'
import PremiumPageClient from './PremiumPageClient'

export const metadata: Metadata = {
  title: 'Rheirs Premium - Unlock Unlimited Creative Power',
  description: 'Upgrade to Rheirs Premium for 10GB storage, unlimited sections, animated backgrounds, video blocks, and more. Starting at $5/month.',
  keywords: 'Rheirs Premium, upgrade, subscription, unlimited sections, 10GB storage, animated backgrounds',
}

export default function PremiumPage() {
  return <PremiumPageClient />
}
