import { Resend } from 'resend';

let resendClient: Resend | null = null;

export function getResend(): Resend | null {
  if (!process.env.RESEND_API_KEY) return null;
  if (!resendClient) resendClient = new Resend(process.env.RESEND_API_KEY);
  return resendClient;
}

export function getSender(): { from: string } {
  const name = process.env.RESEND_FROM_NAME ?? 'Centre d\'examens EST Safi';
  const email = process.env.RESEND_FROM_EMAIL ?? 'noreply@example.com';
  return { from: `${name} <${email}>` };
}

export async function sendEmail(to: string, subject: string, html: string) {
  const resend = getResend();
  if (!resend) return { error: 'Resend non configuré' };

  try {
    const { data, error } = await resend.emails.send({
      ...getSender(),
      to: [to],
      subject,
      html,
    });
    if (error) return { error: error.message };
    return { messageId: data?.id };
  } catch (err) {
    return { error: String(err) };
  }
}

export function emailTemplate(content: string, greeting?: string) {
  return `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f5f8f7;font-family:'Nunito','Trebuchet MS',system-ui,sans-serif;">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;">
  <div style="text-align:center;margin-bottom:24px;">
    <div style="display:inline-block;background:#e5f8d5;border-radius:15px;padding:10px 16px;margin-bottom:8px;">
      <span style="color:#58cc02;font-size:24px;font-weight:900;">Cap Révisions</span>
    </div>
    <p style="font-size:11px;color:#777;font-weight:800;letter-spacing:.15em;margin:4px 0 0;">CENTRE D'EXAMENS · EST DE SAFI</p>
  </div>
  <div style="background:white;border:2px solid #dce5e5;border-radius:19px;padding:28px 24px;">
    ${greeting ? `<p style="font-weight:700;color:#344449;margin:0 0 12px;">${greeting}</p>` : ''}
    ${content}
  </div>
  <p style="font-size:11px;color:#999;text-align:center;margin-top:20px;">
    Centre d'examens EST Safi · Cet email est envoyé automatiquement.
  </p>
</div>
</body>
</html>`;
}
