const nodemailer = require('nodemailer');
const config = require('../config/env');
const prisma = require('../config/prisma');
const { formatDateOnly, toNumber } = require('../utils/helpers');

function isSmtpConfigured() {
  return Boolean(config.smtp.host && config.smtp.user && config.smtp.pass);
}

function createTransporter() {
  if (!isSmtpConfigured()) return null;
  return nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
  });
}

function formatINR(amount) {
  return `₹${toNumber(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function buildCustomerEmailHtml({ booking, settings }) {
  const resortName = settings?.resortName || 'Koorakottai';
  const contactLines = [];
  if (settings?.contactPhone) contactLines.push(`Phone: ${settings.contactPhone}`);
  if (settings?.contactEmail) contactLines.push(`Email: ${settings.contactEmail}`);
  if (settings?.address) contactLines.push(`Address: ${settings.address}`);

  return `
  <!DOCTYPE html>
  <html>
  <body style="margin:0;padding:0;background:#F7F3EB;font-family:Georgia,'Times New Roman',serif;color:#2C2620;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #E5DEC9;">
            <tr>
              <td style="background:#1F3D2B;padding:28px 32px;text-align:center;">
                <h1 style="margin:0;color:#F7F3EB;font-size:28px;letter-spacing:2px;font-weight:normal;">${resortName.toUpperCase()}</h1>
                <p style="margin:6px 0 0;color:#D4B46A;font-size:13px;font-family:Arial,sans-serif;letter-spacing:1px;">
                  ${settings?.tagline || 'Escape the Ordinary. Experience Nature.'}
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;">
                <p style="margin:0 0 12px;">Dear <strong>${booking.customer.fullName}</strong>,</p>
                <p style="margin:0 0 20px;color:#524940;">
                  Thank you for choosing ${resortName}. Here are your reservation details:
                </p>
                <table width="100%" cellpadding="8" cellspacing="0" style="background:#FAF7F0;border:1px solid #E5DEC9;border-radius:8px;font-size:13px;">
                  <tr><td style="color:#6E6254;">Booking Reference</td><td align="right"><strong>${booking.reference}</strong></td></tr>
                  <tr><td style="color:#6E6254;">Booking Date</td><td align="right"><strong>${formatDateOnly(booking.bookingDate)}</strong></td></tr>
                  <tr><td style="color:#6E6254;">Time Slot</td><td align="right"><strong>${booking.slot.name} (${booking.startTime} - ${booking.endTime})</strong></td></tr>
                  <tr><td style="color:#6E6254;">Guests</td><td align="right"><strong>${booking.adults} Adult(s), ${booking.children} Child(ren)</strong></td></tr>
                  <tr><td style="color:#6E6254;">Total Amount</td><td align="right"><strong>${formatINR(booking.totalAmount)}</strong></td></tr>
                  <tr><td style="color:#6E6254;">Advance Paid / Due</td><td align="right"><strong>${formatINR(booking.advanceAmount)}</strong></td></tr>
                  <tr><td style="color:#6E6254;">Remaining Balance</td><td align="right"><strong>${formatINR(booking.remainingAmount)}</strong></td></tr>
                  <tr><td style="color:#6E6254;">Payment Status</td><td align="right"><strong>${booking.paymentStatus}</strong></td></tr>
                  <tr><td style="color:#6E6254;">Booking Status</td><td align="right"><strong>${booking.status}</strong></td></tr>
                </table>
                ${
                  booking.specialRequests
                    ? `<p style="margin:16px 0 0;font-size:13px;color:#524940;"><strong>Special Requests:</strong> ${booking.specialRequests}</p>`
                    : ''
                }
                <p style="margin:20px 0 0;font-size:12px;color:#7C7062;">
                  * Note: Timezone is Asia/Kolkata (IST). ${booking.isDemoPricing ? 'Pricing currently shown in demo/sample mode.' : ''}
                </p>
                ${
                  contactLines.length > 0
                    ? `<hr style="border:none;border-top:1px solid #E5DEC9;margin:20px 0;" />
                       <p style="margin:0;font-size:12px;color:#524940;"><strong>Contact ${resortName}:</strong><br/>${contactLines.join('<br/>')}</p>`
                    : ''
                }
              </td>
            </tr>
            <tr>
              <td style="background:#F2ECE0;padding:14px 32px;text-align:center;font-family:Arial,sans-serif;font-size:11px;color:#7C7062;">
                © ${new Date().getFullYear()} ${resortName}. All rights reserved.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;
}

function buildOwnerEmailHtml({ booking, settings }) {
  const resortName = settings?.resortName || 'Koorakottai';
  return `
  <!DOCTYPE html>
  <html>
  <body style="margin:0;padding:0;background:#F5F5F5;font-family:Arial,sans-serif;color:#222;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:20px 12px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border-radius:10px;border:1px solid #DDD;overflow:hidden;">
            <tr>
              <td style="background:#4A3525;color:#FFF;padding:20px 24px;">
                <h2 style="margin:0;font-size:18px;">New Booking Notification — ${resortName}</h2>
                <p style="margin:4px 0 0;font-size:12px;color:#E8D5B0;">Reference: ${booking.reference}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px;font-size:14px;line-height:1.6;">
                <table width="100%" cellpadding="7" cellspacing="0" style="border-collapse:collapse;font-size:13px;">
                  <tr style="border-bottom:1px solid #EEE;"><td style="color:#666;">Customer Name</td><td align="right"><strong>${booking.customer.fullName}</strong></td></tr>
                  <tr style="border-bottom:1px solid #EEE;"><td style="color:#666;">Phone Number</td><td align="right"><strong>${booking.customer.phone}</strong></td></tr>
                  <tr style="border-bottom:1px solid #EEE;"><td style="color:#666;">Customer Email</td><td align="right">${booking.customer.email}</td></tr>
                  <tr style="border-bottom:1px solid #EEE;"><td style="color:#666;">Booking Date</td><td align="right"><strong>${formatDateOnly(booking.bookingDate)}</strong></td></tr>
                  <tr style="border-bottom:1px solid #EEE;"><td style="color:#666;">Slot & Time</td><td align="right"><strong>${booking.slot.name} (${booking.startTime} - ${booking.endTime})</strong></td></tr>
                  <tr style="border-bottom:1px solid #EEE;"><td style="color:#666;">Guests</td><td align="right">${booking.adults} Adult(s), ${booking.children} Child(ren) (${booking.totalGuests} total)</td></tr>
                  <tr style="border-bottom:1px solid #EEE;"><td style="color:#666;">Total Amount</td><td align="right"><strong>${formatINR(booking.totalAmount)}</strong></td></tr>
                  <tr style="border-bottom:1px solid #EEE;"><td style="color:#666;">Payment Status</td><td align="right"><strong>${booking.paymentStatus}</strong></td></tr>
                  <tr><td style="color:#666;">Booking Status</td><td align="right"><strong>${booking.status}</strong></td></tr>
                </table>
                ${
                  booking.specialRequests
                    ? `<p style="margin:16px 0 0;background:#FAF7F0;padding:12px;border-radius:6px;font-size:13px;"><strong>Special Requests:</strong><br/>${booking.specialRequests}</p>`
                    : ''
                }
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;
}

async function sendSingleEmail({ bookingId, recipientType, recipientEmail, subject, html }) {
  const logEntry = await prisma.emailNotification.create({
    data: {
      bookingId: bookingId || null,
      recipientType,
      recipientEmail,
      subject,
      status: 'PENDING',
      attempts: 1,
    },
  });

  if (!isSmtpConfigured()) {
    await prisma.emailNotification.update({
      where: { id: logEntry.id },
      data: {
        status: 'FAILED',
        errorMessage: 'SMTP is not configured in environment variables. Email logged only (never blocks booking).',
        providerMessage: 'SIMULATED_NO_SMTP',
      },
    });
    console.log(`[EMAIL SKIPPED - NO SMTP] To: ${recipientType} <${recipientEmail}> | Subject: ${subject}`);
    return { sent: false, simulated: true, logId: logEntry.id };
  }

  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail({
      from: config.smtp.from,
      to: recipientEmail,
      subject,
      html,
    });
    await prisma.emailNotification.update({
      where: { id: logEntry.id },
      data: {
        status: 'SENT',
        providerMessage: info.messageId || 'OK',
        sentAt: new Date(),
      },
    });
    return { sent: true, messageId: info.messageId, logId: logEntry.id };
  } catch (err) {
    await prisma.emailNotification.update({
      where: { id: logEntry.id },
      data: {
        status: 'FAILED',
        errorMessage: String(err.message || err).slice(0, 1000),
      },
    });
    console.error(`[EMAIL FAILED] To: ${recipientType} <${recipientEmail}>:`, err.message);
    return { sent: false, error: err.message, logId: logEntry.id };
  }
}

/**
 * Send separate customer and owner booking notification emails.
 * Never exposes owner email to customer. Never throws so bookings are never duplicated/failed.
 */
async function sendBookingEmails(bookingId) {
  try {
    const [booking, settings] = await Promise.all([
      prisma.booking.findUnique({
        where: { id: bookingId },
        include: { customer: true, slot: true },
      }),
      prisma.resortSettings.findFirst(),
    ]);

    if (!booking) return { customer: null, owner: null };

    const resortName = settings?.resortName || 'Koorakottai';
    const customerResult = await sendSingleEmail({
      bookingId: booking.id,
      recipientType: 'CUSTOMER',
      recipientEmail: booking.customer.email,
      subject: `${resortName} Booking Update — ${booking.reference}`,
      html: buildCustomerEmailHtml({ booking, settings }),
    });

    let ownerResult = null;
    const ownerEmail = settings?.ownerNotificationEmail || settings?.contactEmail || '';
    if (ownerEmail) {
      ownerResult = await sendSingleEmail({
        bookingId: booking.id,
        recipientType: 'OWNER',
        recipientEmail: ownerEmail,
        subject: `[New Booking] ${booking.reference} — ${booking.customer.fullName}`,
        html: buildOwnerEmailHtml({ booking, settings }),
      });
    }

    return { customer: customerResult, owner: ownerResult };
  } catch (err) {
    console.error('[SEND BOOKING EMAILS ERROR]', err.message);
    return { customer: null, owner: null, error: err.message };
  }
}

async function sendOtpEmail({ email, otp }) {
  if (!isSmtpConfigured()) {
    console.log(`[DEMO EMAIL OTP] To: ${email} | Code: ${otp}`);
    return { sent: false, simulated: true };
  }
  try {
    const transporter = createTransporter();
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;background:#FAF7F0;border:1px solid #E5DEC9;border-radius:12px;overflow:hidden;">
        <div style="background:#1F3D2B;padding:22px;text-align:center;">
          <h1 style="margin:0;color:#FAF7F0;font-family:Georgia,serif;font-size:24px;letter-spacing:2px;">KOORAKOTTAI</h1>
        </div>
        <div style="padding:26px;text-align:center;color:#24201B;">
          <p style="font-size:14px;margin:0 0 12px;">Your one-time verification code to sign in:</p>
          <div style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#1F3D2B;background:#FFFFFF;border:1px solid #E5DEC9;border-radius:10px;padding:14px;margin:12px 0;">
            ${otp}
          </div>
          <p style="font-size:12px;color:#6E6254;margin:12px 0 0;">This code expires in 10 minutes. Do not share it with anyone.</p>
        </div>
      </div>`;
    await transporter.sendMail({
      from: config.smtp.from,
      to: email,
      subject: `Your Koorakottai Login OTP: ${otp}`,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error('[OTP EMAIL FAILED]', err.message);
    return { sent: false, error: err.message };
  }
}

module.exports = {
  isSmtpConfigured,
  sendBookingEmails,
  sendOtpEmail,
};
