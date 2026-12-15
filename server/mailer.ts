import nodemailer from 'nodemailer';

export interface MailDeliveryResult {
  sentViaSmtp: boolean;
  previewUrl?: string;
}

function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim(),
  );
}

export function hasSmtpConfigured(): boolean {
  return isSmtpConfigured();
}

function getBaseAppUrl(requestOrigin?: string): string {
  const configured = process.env.CLIENT_URL?.trim() || process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL') {
    return configured.replace(/\/+$/, '');
  }
  if (requestOrigin && !requestOrigin.includes(':5000')) {
    return requestOrigin.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

async function sendEmailOrLog(opts: {
  to: string;
  subject: string;
  text: string;
  html: string;
  actionLink: string;
}): Promise<MailDeliveryResult> {
  if (!isSmtpConfigured()) {
    console.log(`\n[iJobConnect Mailer - Local Mode]`);
    console.log(`To: ${opts.to}`);
    console.log(`Subject: ${opts.subject}`);
    console.log(`Action link: ${opts.actionLink}\n`);
    return {
      sentViaSmtp: false,
      previewUrl: process.env.NODE_ENV !== 'production' ? opts.actionLink : undefined,
    };
  }

  const port = Number(process.env.SMTP_PORT) || 587;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST!.trim(),
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER!.trim(),
      pass: process.env.SMTP_PASS!.trim(),
    },
  });

  const from = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER!.trim();
  await transporter.sendMail({
    from: `iJobConnect <${from}>`,
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    html: opts.html,
  });

  return { sentViaSmtp: true };
}

export async function sendActivationEmail(params: {
  to: string;
  name: string;
  rawToken: string;
  origin?: string;
}): Promise<MailDeliveryResult> {
  const baseUrl = getBaseAppUrl(params.origin);
  const link = `${baseUrl}/?activateToken=${encodeURIComponent(params.rawToken)}`;
  return sendEmailOrLog({
    to: params.to,
    subject: 'Activate your iJobConnect account',
    text: `Hello ${params.name},\n\nClick the link below to activate your iJobConnect account:\n${link}\n\nThis link expires in 24 hours.`,
    html: `<p>Hello ${escapeHtml(params.name)},</p><p>Click the link below to activate your iJobConnect account:</p><p><a href="${link}">${link}</a></p><p>This link expires in 24 hours.</p>`,
    actionLink: link,
  });
}

export async function sendPasswordResetMail(params: {
  to: string;
  name: string;
  rawToken: string;
  origin?: string;
}): Promise<MailDeliveryResult> {
  const baseUrl = getBaseAppUrl(params.origin);
  const link = `${baseUrl}/?resetToken=${encodeURIComponent(params.rawToken)}`;
  return sendEmailOrLog({
    to: params.to,
    subject: 'Reset your iJobConnect password',
    text: `Hello ${params.name},\n\nUse the link below to set a new password:\n${link}\n\nThis link expires in 1 hour.`,
    html: `<p>Hello ${escapeHtml(params.name)},</p><p>Use the link below to set a new password:</p><p><a href="${link}">${link}</a></p><p>This link expires in 1 hour.</p>`,
    actionLink: link,
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
