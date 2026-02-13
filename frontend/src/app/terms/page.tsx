'use client';

import Link from 'next/link';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            RewardsMarket
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white/5 backdrop-blur rounded-2xl p-8 border border-white/10">
          <h1 className="text-3xl font-bold text-white mb-6">Terms of Service</h1>
          <p className="text-white/60 mb-8">Last updated: February 2026</p>

          <div className="prose prose-invert max-w-none">
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">1. Acceptance of Terms</h2>
              <p className="text-white/70">
                By accessing and using RewardsMarket ("the Platform"), you agree to be bound by these Terms of Service.
                If you do not agree to these terms, please do not use the Platform.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">2. Description of Service</h2>
              <p className="text-white/70 mb-4">
                RewardsMarket is a platform where users can:
              </p>
              <ul className="list-disc pl-6 text-white/70 space-y-2">
                <li>Earn credits by completing legitimate sponsored actions (surveys, app installs, signups)</li>
                <li>Use credits to boost marketplace listings</li>
                <li>Request withdrawal of earned credits (subject to review)</li>
                <li>Buy and sell items in the marketplace</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">3. User Responsibilities</h2>
              <p className="text-white/70 mb-4">As a user, you agree to:</p>
              <ul className="list-disc pl-6 text-white/70 space-y-2">
                <li>Provide accurate and truthful information during registration</li>
                <li>Complete offers honestly and as instructed</li>
                <li>Not use VPNs, bots, or automated tools to manipulate the system</li>
                <li>Not create multiple accounts to circumvent limits</li>
                <li>Not engage in fraudulent activity</li>
                <li>Maintain the security of your account credentials</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">4. Credit System</h2>
              <p className="text-white/70 mb-4">
                <strong className="text-white">Reward Split:</strong> You receive 70% of the advertiser payout as credits.
                The Platform retains 30% to cover operations and service costs.
              </p>
              <p className="text-white/70 mb-4">
                <strong className="text-white">Credit Value:</strong> Credits are platform currency. Their value for
                withdrawal is determined by current exchange rates and is subject to change.
              </p>
              <p className="text-white/70">
                <strong className="text-white">No Guarantee:</strong> Earning credits depends on offer availability and
                completion. We do not guarantee any specific earnings.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">5. Withdrawals</h2>
              <ul className="list-disc pl-6 text-white/70 space-y-2">
                <li>Minimum withdrawal amount: 100 credits</li>
                <li>All withdrawals are subject to manual review</li>
                <li>Processing time: 24-48 hours</li>
                <li>We reserve the right to reject suspicious withdrawal requests</li>
                <li>Fraudulent credits will be forfeited</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">6. Prohibited Activities</h2>
              <p className="text-white/70 mb-4">The following activities are strictly prohibited:</p>
              <ul className="list-disc pl-6 text-white/70 space-y-2">
                <li>Creating fake or duplicate accounts</li>
                <li>Using bots, scripts, or automation</li>
                <li>Providing false information on offers</li>
                <li>Attempting to game or exploit the system</li>
                <li>Sharing accounts with others</li>
                <li>Selling or transferring accounts</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">7. Account Termination</h2>
              <p className="text-white/70">
                We reserve the right to suspend or terminate accounts that violate these terms.
                Terminated accounts forfeit all pending credits and rewards.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">8. Limitation of Liability</h2>
              <p className="text-white/70">
                The Platform is provided "as is" without warranties. We are not liable for any
                indirect, incidental, or consequential damages arising from your use of the Platform.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">9. Changes to Terms</h2>
              <p className="text-white/70">
                We may update these terms at any time. Continued use of the Platform after changes
                constitutes acceptance of the new terms.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">10. Contact Us</h2>
              <p className="text-white/70">
                For questions about these Terms, contact us at support@rewardsmarket.com
              </p>
            </section>
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link href="/" className="text-purple-400 hover:text-purple-300">
            ← Back to Home
          </Link>
        </div>
      </main>
    </div>
  );
}
