# Email Setup Guide

## Why Email Verification Isn't Working

Your SMTP settings in `backend/.env` are using placeholder values:

```env
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"
```

## Option 1: Setup Gmail SMTP (Recommended for Testing)

### Step 1: Enable 2-Factor Authentication on Gmail
1. Go to https://myaccount.google.com/security
2. Enable "2-Step Verification"

### Step 2: Generate App Password
1. Go to https://myaccount.google.com/apppasswords
2. Select app: "Mail"
3. Select device: "Other" → Enter "RewardsMarket"
4. Click "Generate"
5. **Copy the 16-character password** (spaces don't matter)

### Step 3: Update backend/.env
```env
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="your-actual-email@gmail.com"
SMTP_PASS="xxxx xxxx xxxx xxxx"  # Paste your app password here
SMTP_FROM="RewardsMarket <your-actual-email@gmail.com>"
```

### Step 4: Add APP_URL to .env
```env
APP_URL="http://localhost:3000"
```

### Step 5: Restart Backend Server
```bash
cd backend
# Press Ctrl+C to stop the server
npm run start:dev
```

---

## Option 2: Use Mailtrap (Testing Only)

For development/testing without real emails:

1. Sign up at https://mailtrap.io (free)
2. Get your SMTP credentials
3. Update `backend/.env`:
```env
SMTP_HOST="sandbox.smtp.mailtrap.io"
SMTP_PORT="2525"
SMTP_USER="your-mailtrap-username"
SMTP_PASS="your-mailtrap-password"
```

All emails will be captured in Mailtrap inbox (not sent to real users).

---

## Option 3: View Emails in Console Logs

If you don't configure SMTP, emails are logged to the backend console.

To see the verification link:

1. Look at your backend terminal
2. Find lines like:
   ```
   [EmailService] To: user@example.com
   [EmailService] Subject: Verify Your Email
   [EmailService] Content: http://localhost:3000/verify-email?token=...
   ```
3. Copy the verification URL and open it in your browser

---

## Testing Email Verification

### After Setting Up SMTP:

1. **Register a new account** (or use resend button for existing)
2. **Check your email inbox** (or spam folder)
3. **Click the verification link**
4. You should see "Email verified successfully" message

### Manual Test (Without Email):

1. Open **Prisma Studio**:
   ```bash
   cd backend
   npx prisma studio
   ```

2. Go to http://localhost:5555

3. Click on **User** table

4. Find your user and copy the `emailVerifyToken` value

5. Open this URL in browser:
   ```
   http://localhost:3000/verify-email?token=YOUR_TOKEN_HERE
   ```

---

## Troubleshooting

### Error: "Invalid login: 535 Authentication failed"

**Solution**: You need to use an app password, not your regular Gmail password.
- Follow "Option 1" steps above to generate app password

### Error: "Connection timeout"

**Solutions**:
1. Check your firewall isn't blocking port 587
2. Try port 465 instead:
   ```env
   SMTP_PORT="465"
   ```
3. If on corporate network, it might block SMTP

### Emails Going to Spam

**Solutions**:
1. Add sender email to contacts
2. Mark first email as "Not Spam"
3. For production, use a proper email service (SendGrid, AWS SES, etc.)

### No Error But Email Not Received

**Check**:
1. Backend terminal logs for errors
2. Spam/Junk folder
3. Email quota limits (Gmail: 500 emails/day with free account)

---

## Production Email Services

For production deployment, use professional services:

### SendGrid (Recommended)
- Free tier: 100 emails/day
- https://sendgrid.com
- Instructions: https://docs.sendgrid.com/for-developers/sending-email/integrating-with-the-smtp-api

### AWS SES
- Very cheap (~$0.10 per 1000 emails)
- https://aws.amazon.com/ses/
- Requires AWS account

### Mailgun
- Free tier: 5,000 emails/month
- https://www.mailgun.com

### Configuration for Production Services:

Example for SendGrid:
```env
SMTP_HOST="smtp.sendgrid.net"
SMTP_PORT="587"
SMTP_USER="apikey"
SMTP_PASS="YOUR_SENDGRID_API_KEY"
SMTP_FROM="noreply@yourdomain.com"
```

---

## Current Status

✅ **Backend code is ready** - Email service is fully implemented
⚠️ **SMTP not configured** - Using placeholder credentials
📧 **Emails are logged to console** - Check backend terminal for verification links

To enable real emails, follow **Option 1** above (takes 5 minutes).
