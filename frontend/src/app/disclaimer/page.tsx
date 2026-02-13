'use client';

import Link from 'next/link';

export default function DisclaimerPage() {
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
          <h1 className="text-3xl font-bold text-white mb-6">Rewards Disclaimer</h1>
          <p className="text-white/60 mb-8">Last updated: February 2026</p>

          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-6 mb-8">
            <h2 className="text-yellow-400 font-bold text-lg mb-2">⚠️ Important Notice</h2>
            <p className="text-yellow-400/80">
              Please read this disclaimer carefully before using the rewards features of RewardsMarket.
              Your use of the platform constitutes acceptance of these terms.
            </p>
          </div>

          <div className="prose prose-invert max-w-none">
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">1. No Income Guarantee</h2>
              <p className="text-white/70">
                RewardsMarket does NOT guarantee any specific income or earnings. Credit earnings depend on:
              </p>
              <ul className="list-disc pl-6 text-white/70 space-y-2 mt-4">
                <li>Availability of sponsored offers</li>
                <li>Your eligibility for specific offers</li>
                <li>Successful completion and verification of offers</li>
                <li>Advertiser payout rates (which may change)</li>
                <li>Geographic availability</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">2. Credits Are Not Currency</h2>
              <p className="text-white/70">
                Credits earned on the platform are not legal tender, cryptocurrency, or guaranteed
                monetary value. Credits are platform-specific units that can be:
              </p>
              <ul className="list-disc pl-6 text-white/70 space-y-2 mt-4">
                <li>Used to boost marketplace listings</li>
                <li>Used to purchase premium features</li>
                <li>Requested for withdrawal (subject to review and approval)</li>
              </ul>
              <p className="text-white/70 mt-4">
                The exchange rate for withdrawals is determined by the platform and may change without notice.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">3. Reward Split Explained</h2>
              <div className="bg-white/5 rounded-lg p-6 mt-4">
                <p className="text-white/70 mb-4">
                  When you complete a sponsored offer, the advertiser pays a certain amount to us.
                  This payout is split as follows:
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-green-500/10 rounded-lg">
                    <p className="text-3xl font-bold text-green-400">70%</p>
                    <p className="text-white/60">Goes to You</p>
                  </div>
                  <div className="text-center p-4 bg-purple-500/10 rounded-lg">
                    <p className="text-3xl font-bold text-purple-400">30%</p>
                    <p className="text-white/60">Platform Fee</p>
                  </div>
                </div>
                <p className="text-white/40 text-sm mt-4">
                  The platform fee covers operations, fraud prevention, and service maintenance.
                </p>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">4. Offer Verification</h2>
              <p className="text-white/70">
                Credits are awarded only after offer completion is verified by the advertiser network.
                This process typically takes:
              </p>
              <ul className="list-disc pl-6 text-white/70 space-y-2 mt-4">
                <li>Surveys: 1-24 hours</li>
                <li>App installs: 24-72 hours (may require usage period)</li>
                <li>Signups: 1-48 hours</li>
                <li>Purchases: 30-90 days (after return period)</li>
              </ul>
              <p className="text-white/70 mt-4">
                Credits may be reversed if the offer is not completed properly or if fraud is detected.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">5. Withdrawal Conditions</h2>
              <p className="text-white/70">Withdrawals are subject to:</p>
              <ul className="list-disc pl-6 text-white/70 space-y-2 mt-4">
                <li>Minimum balance requirement (100 credits)</li>
                <li>Email verification</li>
                <li>Manual review for fraud prevention</li>
                <li>Processing time of 24-48 hours (up to 7 days for large amounts)</li>
                <li>Platform discretion to reject suspicious requests</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">6. Third-Party Offers</h2>
              <p className="text-white/70">
                Offers on the platform are provided by third-party advertisers and CPA networks.
                We do not control:
              </p>
              <ul className="list-disc pl-6 text-white/70 space-y-2 mt-4">
                <li>Offer availability</li>
                <li>Payout amounts</li>
                <li>Offer terms and conditions</li>
                <li>Verification processes</li>
              </ul>
              <p className="text-white/70 mt-4">
                We are not responsible for issues arising from third-party offer participation.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">7. Not a "Get Rich Quick" Scheme</h2>
              <p className="text-white/70">
                RewardsMarket is NOT a way to "make money fast" or "get rich quick." It is a platform
                to earn modest credits through legitimate sponsored activities. Typical users earn
                enough credits to:
              </p>
              <ul className="list-disc pl-6 text-white/70 space-y-2 mt-4">
                <li>Boost their marketplace listings</li>
                <li>Access premium features</li>
                <li>Occasionally redeem small amounts</li>
              </ul>
              <p className="text-white/70 mt-4">
                <strong className="text-white">Do not rely on this platform as a primary income source.</strong>
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">8. Changes to Rewards Program</h2>
              <p className="text-white/70">
                We reserve the right to modify, suspend, or discontinue the rewards program at any time.
                This includes changing:
              </p>
              <ul className="list-disc pl-6 text-white/70 space-y-2 mt-4">
                <li>Reward split percentages</li>
                <li>Minimum withdrawal amounts</li>
                <li>Available offers</li>
                <li>Credit exchange rates</li>
                <li>Program terms and conditions</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">9. Questions?</h2>
              <p className="text-white/70">
                If you have questions about the rewards program, please contact us at
                support@rewardsmarket.com before participating.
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
