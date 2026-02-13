'use client';

import Link from 'next/link';

export default function PrivacyPage() {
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
          <h1 className="text-3xl font-bold text-white mb-6">Privacy Policy</h1>
          <p className="text-white/60 mb-8">Last updated: February 2026</p>

          <div className="prose prose-invert max-w-none">
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">1. Information We Collect</h2>
              <p className="text-white/70 mb-4">We collect the following types of information:</p>
              <ul className="list-disc pl-6 text-white/70 space-y-2">
                <li><strong className="text-white">Account Information:</strong> Email, name, phone number (optional)</li>
                <li><strong className="text-white">Payment Information:</strong> Payment method details for withdrawals</li>
                <li><strong className="text-white">Activity Data:</strong> Offers completed, credits earned, transactions</li>
                <li><strong className="text-white">Device Information:</strong> IP address, device fingerprint, browser type</li>
                <li><strong className="text-white">Marketplace Data:</strong> Listings created, communications</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">2. How We Use Information</h2>
              <p className="text-white/70 mb-4">Your information is used to:</p>
              <ul className="list-disc pl-6 text-white/70 space-y-2">
                <li>Provide and maintain the Platform</li>
                <li>Process offer completions and credit rewards</li>
                <li>Process withdrawal requests</li>
                <li>Prevent fraud and abuse</li>
                <li>Communicate important updates</li>
                <li>Improve our services</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">3. Information Sharing</h2>
              <p className="text-white/70 mb-4">We may share your information with:</p>
              <ul className="list-disc pl-6 text-white/70 space-y-2">
                <li><strong className="text-white">CPA Networks:</strong> To verify offer completions (limited to user ID)</li>
                <li><strong className="text-white">Payment Providers:</strong> To process withdrawals</li>
                <li><strong className="text-white">Legal Authorities:</strong> When required by law</li>
              </ul>
              <p className="text-white/70 mt-4">
                We do NOT sell your personal information to third parties.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">4. Fraud Prevention</h2>
              <p className="text-white/70">
                To maintain platform integrity, we collect device fingerprints and IP addresses.
                This data is used solely for fraud detection and prevention. Suspicious activity
                may result in account review or termination.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">5. Data Security</h2>
              <p className="text-white/70">
                We implement industry-standard security measures to protect your data:
              </p>
              <ul className="list-disc pl-6 text-white/70 space-y-2 mt-4">
                <li>Encrypted password storage (bcrypt)</li>
                <li>HTTPS encryption for all communications</li>
                <li>Secure JWT token authentication</li>
                <li>Regular security audits</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">6. Cookies & Tracking</h2>
              <p className="text-white/70">
                We use essential cookies to maintain your session and remember preferences.
                We may use analytics to improve the Platform. You can disable cookies in your
                browser settings, but this may affect functionality.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">7. Your Rights</h2>
              <p className="text-white/70 mb-4">You have the right to:</p>
              <ul className="list-disc pl-6 text-white/70 space-y-2">
                <li>Access your personal data</li>
                <li>Correct inaccurate data</li>
                <li>Request account deletion</li>
                <li>Export your data</li>
                <li>Opt out of marketing communications</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">8. Data Retention</h2>
              <p className="text-white/70">
                We retain your data for as long as your account is active. After account
                deletion, we may retain certain data for legal and fraud prevention purposes
                for up to 2 years.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">9. Children's Privacy</h2>
              <p className="text-white/70">
                The Platform is not intended for users under 18 years of age. We do not
                knowingly collect data from children.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">10. Contact Us</h2>
              <p className="text-white/70">
                For privacy-related questions, contact us at privacy@rewardsmarket.com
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
