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

export type EmailDeliveryMode = 'brevo' | 'resend' | 'sendgrid' | 'smtp' | 'none';

function firstNonEmpty(...values: Array<string | undefined>): string {
  for (const val of values) {
    const trimmed = val?.trim();
    if (trimmed) return trimmed;
  }
  return '';
}

function getSenderAddress(fallbackUser = ''): string {
  return firstNonEmpty(
    process.env.SMTP_FROM,
    process.env.FROM_EMAIL,
    process.env.MAIL_FROM,
    process.env.EMAIL_FROM,
    fallbackUser,
  );
}

function parseFromHeader(rawFrom: string): { name: string; email: string } {
  const match = rawFrom.match(/^(.+?)\s*<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].trim().replace(/^["']|["']$/g, '') || 'iJobConnect',
      email: match[2].trim(),
    };
  }
  return { name: 'iJobConnect', email: rawFrom.trim() };
}

export function getEmailDeliveryMode(): EmailDeliveryMode {
  if (firstNonEmpty(process.env.BREVO_API_KEY, process.env.SENDINBLUE_API_KEY)) return 'brevo';
  if (firstNonEmpty(process.env.RESEND_API_KEY)) return 'resend';
  if (firstNonEmpty(process.env.SENDGRID_API_KEY)) return 'sendgrid';
  if (resolveSmtpConfig()) return 'smtp';
  return 'none';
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
  let secure =
    rawSecure === 'true' || rawSecure === '1'
      ? true
      : rawSecure === 'false' || rawSecure === '0'
        ? false
        : port === 465;

  // Guard against mismatched port/TLS flags that hang connections until timeout
  if (port === 465) secure = true;
  if (port === 587 && rawSecure === 'true') secure = false;

  const from = getSenderAddress(user);
  return { host, port, secure, user, pass, from };
}

export function hasSmtpConfigured(): boolean {
  return getEmailDeliveryMode() !== 'none';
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
    family: 4,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
  } as Parameters<typeof nodemailer.createTransport>[0]);
}

export async function verifySmtpConnection(): Promise<{ ok: boolean; error?: string }> {
  const mode = getEmailDeliveryMode();
  if (mode === 'brevo' || mode === 'resend' || mode === 'sendgrid') {
    const sender = getSenderAddress();
    if (!sender) {
      return { ok: false, error: 'Set SMTP_FROM (or FROM_EMAIL) with your verified sender address.' };
    }
    return { ok: true };
  }

  const cfg = resolveSmtpConfig();
  if (!cfg) {
    return { ok: false, error: 'Email delivery is not configured.' };
  }
  try {
    const transporter = createTransporter(cfg);
    await transporter.verify();
    return { ok: true };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Unable to verify SMTP server connection.';
    return {
      ok: false,
      error: formatSmtpFailureMessage(rawMsg),
    };
  }
}

function formatSmtpFailureMessage(rawMsg: string): string {
  const isRender = Boolean(process.env.RENDER || process.env.RENDER_EXTERNAL_URL);
  const lower = rawMsg.toLowerCase();
  if (isRender && (lower.includes('timeout') || lower.includes('etimedout'))) {
    return 'Render Free Tier blocks outbound SMTP ports (25, 465, 587). Add BREVO_API_KEY (or RESEND_API_KEY / SENDGRID_API_KEY) + SMTP_FROM in Render Environment to send emails over HTTPS.';
  }
  return rawMsg;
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

async function sendViaHttpsApi(
  mode: 'brevo' | 'resend' | 'sendgrid',
  opts: { to: string; subject: string; text: string; html: string },
): Promise<MailDeliveryResult> {
  const rawFrom = getSenderAddress(process.env.SMTP_USER || process.env.ADMIN_EMAIL || '');
  if (!rawFrom) {
    return {
      sentViaSmtp: false,
      smtpError: 'Missing sender email: set SMTP_FROM (or FROM_EMAIL) to your verified sender email.',
    };
  }
  const sender = parseFromHeader(rawFrom);

  try {
    if (mode === 'brevo') {
      const apiKey = firstNonEmpty(process.env.BREVO_API_KEY, process.env.SENDINBLUE_API_KEY);
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': apiKey,
        },
        body: JSON.stringify({
          sender: { name: sender.name, email: sender.email },
          to: [{ email: opts.to }],
          subject: opts.subject,
          htmlContent: opts.html,
          textContent: opts.text,
        }),
      });
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        return {
          sentViaSmtp: false,
          smtpError: `Brevo email API failed (${res.status}): ${errBody.slice(0, 180) || res.statusText}`,
        };
      }
      return { sentViaSmtp: true };
    }

    if (mode === 'resend') {
      const apiKey = firstNonEmpty(process.env.RESEND_API_KEY);
      const fromHeader = rawFrom.includes('<') ? rawFrom : `${sender.name} <${sender.email}>`;
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          from: fromHeader,
          to: [opts.to],
          subject: opts.subject,
          html: opts.html,
          text: opts.text,
        }),
      });
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        return {
          sentViaSmtp: false,
          smtpError: `Resend email API failed (${res.status}): ${errBody.slice(0, 180) || res.statusText}`,
        };
      }
      return { sentViaSmtp: true };
    }

    const sgKey = firstNonEmpty(process.env.SENDGRID_API_KEY);
    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sgKey}`,
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: opts.to }] }],
        from: { email: sender.email, name: sender.name },
        subject: opts.subject,
        content: [
          { type: 'text/plain', value: opts.text },
          { type: 'text/html', value: opts.html },
        ],
      }),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      return {
        sentViaSmtp: false,
        smtpError: `SendGrid email API failed (${res.status}): ${errBody.slice(0, 180) || res.statusText}`,
      };
    }
    return { sentViaSmtp: true };
  } catch (err) {
    return {
      sentViaSmtp: false,
      smtpError: err instanceof Error ? err.message : 'HTTPS email API request failed.',
    };
  }
}

async function sendEmailOrLog(opts: {
  to: string;
  subject: string;
  text: string;
  html: string;
  actionLink: string;
}): Promise<MailDeliveryResult> {
  const mode = getEmailDeliveryMode();
  if (mode === 'brevo' || mode === 'resend' || mode === 'sendgrid') {
    const apiRes = await sendViaHttpsApi(mode, opts);
    if (!apiRes.sentViaSmtp && apiRes.smtpError) {
      console.error(`[iJobConnect Mailer - ${mode.toUpperCase()} Error]`, apiRes.smtpError);
    }
    return apiRes;
  }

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
    const rawMsg = err instanceof Error ? err.message : 'SMTP delivery failed.';
    const formattedMsg = formatSmtpFailureMessage(rawMsg);
    console.error('[iJobConnect Mailer - SMTP Error]', formattedMsg);
    return {
      sentViaSmtp: false,
      smtpError: formattedMsg,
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
