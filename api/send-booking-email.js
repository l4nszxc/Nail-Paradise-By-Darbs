const nodemailer = require('nodemailer');

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getStatusStyle(status) {
  const s = (status || 'pending').toLowerCase();
  const map = {
    pending:   { bg: '#2b220a', border: '#f59e0b', color: '#fbbf24', label: 'PENDING CONFIRMATION' },
    confirmed: { bg: '#0a291e', border: '#10b981', color: '#34d399', label: 'CONFIRMED' },
    completed: { bg: '#0d2238', border: '#60a5fa', color: '#60a5fa', label: 'COMPLETED' },
    cancelled: { bg: '#23262b', border: '#9ca3af', color: '#d1d5db', label: 'CANCELLED' },
    rejected:  { bg: '#2c0f12', border: '#ef4444', color: '#f87171', label: 'REJECTED' }
  };
  return map[s] || map.pending;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;

  if (!gmailUser || !gmailPass) {
    return res.status(500).json({
      error: 'Email service not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in Vercel Environment Variables.'
    });
  }

  const {
    to,
    customerName,
    contactNumber,
    socialContact,
    bookingReference,
    status = 'pending',
    serviceName,
    addonSummary,
    appointmentDate,
    appointmentTime,
    serviceType,
    homeAddress,
    totalPrice,
    notes,
    siteUrl = 'https://nailparadisebydarbs.vercel.app'
  } = req.body || {};

  if (!to || !bookingReference) {
    return res.status(400).json({ error: 'Recipient email and bookingReference are required.' });
  }

  const st = getStatusStyle(status);
  const logoUrl = `${siteUrl.replace(/\/$/, '')}/assets/brand/logo.jpg`;
  const locationText =
    serviceType === 'home_service'
      ? `Home Service (${homeAddress || 'Address provided'})`
      : 'In-Studio — Villa Arce, Brgy. Suqui, Calapan City';

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#0b0b0e;font-family:'Segoe UI',Arial,sans-serif;color:#f7f3ee;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0b0b0e;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#141419;border:1px solid rgba(212,180,131,0.35);border-radius:18px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td align="center" style="padding:28px 24px 20px;background:radial-gradient(circle at top,#241e16 0%,#141419 75%);border-bottom:1px solid rgba(212,180,131,0.22);">
              <img src="${escapeHtml(logoUrl)}" alt="Nail Paradise By Darbs" width="76" height="76" style="border-radius:50%;border:2px solid #d4b483;object-fit:cover;display:block;margin-bottom:12px;">
              <h1 style="margin:0;font-family:Georgia,serif;font-size:24px;color:#ecd4ad;letter-spacing:0.5px;">Nail Paradise By Darbs</h1>
              <p style="margin:4px 0 0;font-size:12px;color:#c8b4be;letter-spacing:1.4px;text-transform:uppercase;">Making Nails a Creative Art Design</p>
            </td>
          </tr>

          <!-- Status Banner -->
          <tr>
            <td align="center" style="padding:24px 24px 12px;">
              <span style="display:inline-block;padding:7px 18px;border-radius:50px;background-color:${st.bg};border:1px solid ${st.border};color:${st.color};font-size:12px;font-weight:700;letter-spacing:1px;">
                ${st.label}
              </span>
              <h2 style="margin:14px 0 6px;font-family:Georgia,serif;font-size:22px;color:#f7f3ee;">
                Booking Reference: <span style="color:#d4b483;">${escapeHtml(bookingReference)}</span>
              </h2>
              <p style="margin:0;font-size:14px;color:#a69f98;">
                Hello <strong style="color:#f7f3ee;">${escapeHtml(customerName)}</strong>, here are your appointment details:
              </p>
            </td>
          </tr>

          <!-- Details Table -->
          <tr>
            <td style="padding:16px 24px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#1a1a22;border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:16px;">
                <tr><td style="padding:7px 0;font-size:13px;color:#a69f98;width:38%;">Client Name</td><td style="padding:7px 0;font-size:13px;color:#f7f3ee;font-weight:600;">${escapeHtml(customerName)}</td></tr>
                <tr><td style="padding:7px 0;font-size:13px;color:#a69f98;">Contact Number</td><td style="padding:7px 0;font-size:13px;color:#f7f3ee;">${escapeHtml(contactNumber)}</td></tr>
                <tr><td style="padding:7px 0;font-size:13px;color:#a69f98;">Email</td><td style="padding:7px 0;font-size:13px;color:#f7f3ee;">${escapeHtml(to)}</td></tr>
                ${socialContact ? `<tr><td style="padding:7px 0;font-size:13px;color:#a69f98;">Social Handle</td><td style="padding:7px 0;font-size:13px;color:#f7f3ee;">${escapeHtml(socialContact)}</td></tr>` : ''}
                <tr><td colspan="2" style="border-top:1px solid rgba(255,255,255,0.07);padding:4px 0;"></td></tr>
                <tr><td style="padding:7px 0;font-size:13px;color:#a69f98;">Service</td><td style="padding:7px 0;font-size:13px;color:#ecd4ad;font-weight:600;">${escapeHtml(serviceName)}</td></tr>
                <tr><td style="padding:7px 0;font-size:13px;color:#a69f98;">Nail Art Add-Ons</td><td style="padding:7px 0;font-size:13px;color:#f7f3ee;">${escapeHtml(addonSummary || 'None')}</td></tr>
                <tr><td style="padding:7px 0;font-size:13px;color:#a69f98;">Date &amp; Time</td><td style="padding:7px 0;font-size:13px;color:#f7f3ee;font-weight:600;">${escapeHtml(appointmentDate)} at ${escapeHtml(appointmentTime)}</td></tr>
                <tr><td style="padding:7px 0;font-size:13px;color:#a69f98;">Location</td><td style="padding:7px 0;font-size:13px;color:#f7f3ee;">${escapeHtml(locationText)}</td></tr>
                ${notes ? `<tr><td style="padding:7px 0;font-size:13px;color:#a69f98;">Notes</td><td style="padding:7px 0;font-size:13px;color:#f7f3ee;">${escapeHtml(notes)}</td></tr>` : ''}
                <tr><td colspan="2" style="border-top:1px solid rgba(212,180,131,0.25);padding:6px 0;"></td></tr>
                <tr><td style="padding:6px 0;font-size:15px;color:#f7f3ee;font-weight:700;">Estimated Total</td><td style="padding:6px 0;font-size:17px;color:#d4b483;font-weight:700;">₱${Number(totalPrice || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</td></tr>
              </table>

              <div style="margin-top:16px;padding:12px 14px;background-color:#181611;border:1px solid rgba(212,180,131,0.25);border-radius:10px;font-size:12px;color:#c8b4be;line-height:1.5;">
                <strong style="color:#ecd4ad;">Studio Reminder:</strong> A 15-minute late grace period applies; exceeding 15 minutes incurs an additional ₱50.00 fee. You can track your booking anytime on our website using your Booking Reference and Contact Number.
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:18px 24px;background-color:#0e0e12;border-top:1px solid rgba(255,255,255,0.07);font-size:12px;color:#a69f98;">
              <div>Villa Arce, Brgy. Suqui, Calapan City, Oriental Mindoro, Philippines, 5200</div>
              <div style="margin-top:4px;">Phone: 09109666382 · Email: darbieparaiso15@gmail.com</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass.replace(/\s+/g, '')
      }
    });

    await transporter.sendMail({
      from: `"Nail Paradise By Darbs" <${gmailUser}>`,
      to,
      subject: `Nail Paradise By Darbs — Booking ${bookingReference} (${st.label})`,
      html
    });

    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to send email.' });
  }
};
