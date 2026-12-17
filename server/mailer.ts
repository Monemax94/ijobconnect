import nodemailer from 'nodemailer';

export interface MailDeliveryResult {
  sentViaSmtp: boolean;
  previewUrl?: string;
  smtpError?: string;
}

export interface ResolvedSmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

function firstNonEmpty(...values: Array<string | undefined>): string {
  for (const val of values) {
    const trimmed = val?.trim();
    if (trimmed) return trimmed;
  }
  return '';
}

export function resolveSmtpConfig(): ResolvedSmtpConfig | null {
  const host = firstNonEmpty(process.env.SMTP_HOST, process.env.MAIL_HOST);
  const user = firstNonEmpty(
    process.env.SMTP_USER,
    process.env.SMTP_USERNAME,
    process.env.MAIL_USERNAME,
    process.env.MAIL_USER,
  );
  const pass = firstNonEmpty(
    process.env.SMTP_PASS,
    process.env.SMTP_PASSWORD,
    process.env.MAIL_PASSWORD,
    process.env.MAIL_PASS,
  );

  if (!host || !user || !pass) {
    return null;
  }

  const rawPort = firstNonEmpty(process.env.SMTP_PORT, process.env.MAIL_PORT);
  const parsedPort = Number(rawPort);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 587;

  const rawSecure = firstNonEmpty(process.env.SMTP_SECURE, process.env.MAIL_SECURE).toLowerCase();
  const secure =
    rawSecure === 'true' || rawSecure === '1'
      ? true
      : rawSecure === 'false' || rawSecure === '0'
        ? false
        : port === 465;

  const from = firstNonEmpty(
    process.env.SMTP_FROM,
    process.env.FROM_EMAIL,
    process.env.MAIL_FROM,
    user,
  );

  return { host, port, secure, user, pass, from };
}

export function hasSmtpConfigured(): boolean {
  return resolveSmtpConfig() !== null;
}

function createTransporter(cfg: ResolvedSmtpConfig) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

export async function verifySmtpConnection(): Promise<{ ok: boolean; error?: string }> {
  const cfg = resolveSmtpConfig();
  if (!cfg) {
    return { ok: false, error: 'SMTP credentials are not configured.' };
  }
  try {
    const transporter = createTransporter(cfg);
    await transporter.verify();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to verify SMTP server connection.',
    };
  }
}

function getBaseAppUrl(requestOrigin?: string): string {
  const configured = firstNonEmpty(
    process.env.CLIENT_URL,
    process.env.APP_URL,
    process.env.RENDER_EXTERNAL_URL,
  );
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
  const cfg = resolveSmtpConfig();
  if (!cfg) {
    console.log(`\n[iJobConnect Mailer - Local Mode]`);
    console.log(`To: ${opts.to}`);
    console.log(`Subject: ${opts.subject}`);
    console.log(`Action link: ${opts.actionLink}\n`);
    return {
      sentViaSmtp: false,
      previewUrl: process.env.NODE_ENV !== 'production' ? opts.actionLink : undefined,
    };
  }

  const transporter = createTransporter(cfg);
  const formattedFrom =
    cfg.from.includes('<') && cfg.from.includes('>') ? cfg.from : `iJobConnect <${cfg.from}>`;

  try {
    await transporter.sendMail({
      from: formattedFrom,
      to: opts.to,
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
    });
    return { sentViaSmtp: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'SMTP delivery failed.';
    console.error('[iJobConnect Mailer - SMTP Error]', message);
    return {
      sentViaSmtp: false,
      smtpError: message,
    };
  }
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
    html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="margin:0 0 12px;color:#064e3b;">Activate your iJobConnect account</h2>
      <p style="margin:0 0 16px;line-height:1.5;">Hello ${escapeHtml(params.name)},</p>
      <p style="margin:0 0 20px;line-height:1.5;">Confirm your email address to start finding shifts or hiring verified daily workers on iJobConnect.</p>
      <p style="margin:0 0 20px;"><a href="${link}" style="display:inline-block;padding:12px 20px;background:#047857;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;">Activate Account</a></p>
      <p style="margin:0 0 8px;font-size:13px;color:#475569;">Or copy and paste this link into your browser:</p>
      <p style="margin:0 0 16px;font-size:13px;word-break:break-all;"><a href="${link}" style="color:#047857;">${link}</a></p>
      <p style="margin:0;font-size:12px;color:#64748b;">This link expires in 24 hours.</p>
    </div>`,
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
    html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="margin:0 0 12px;color:#064e3b;">Reset your iJobConnect password</h2>
      <p style="margin:0 0 16px;line-height:1.5;">Hello ${escapeHtml(params.name)},</p>
      <p style="margin:0 0 20px;line-height:1.5;">Click the button below to choose a new password for your account.</p>
      <p style="margin:0 0 20px;"><a href="${link}" style="display:inline-block;padding:12px 20px;background:#047857;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;">Reset Password</a></p>
      <p style="margin:0 0 8px;font-size:13px;color:#475569;">Or copy and paste this link into your browser:</p>
      <p style="margin:0 0 16px;font-size:13px;word-break:break-all;"><a href="${link}" style="color:#047857;">${link}</a></p>
      <p style="margin:0;font-size:12px;color:#64748b;">This link expires in 1 hour.</p>
    </div>`,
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
