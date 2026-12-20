import { useRuntimeConfig } from '#imports'
import { useDb } from '../database/connection'
import { notificationsLog } from '../database/schema'
import { formatDateTimeFr } from './dates'

/**
 * Envoi d'e-mails transactionnels via l'API Brevo.
 * Sans BREVO_API_KEY : mode « capture » — l'e-mail est journalisé en base et
 * l'application reste pleinement fonctionnelle (développement, recette).
 * Chaque envoi est journalisé dans notifications_log (cahier des charges §6).
 */

export type EmailTemplate =
  | 'confirmation'
  | 'reminder-24h'
  | 'cancellation'
  | 'rescheduled'
  | 'status-change'
  | 'account'
  | 'payment-receipt'

interface SendEmailInput {
  to: string
  toName?: string
  template: EmailTemplate
  subject: string
  html: string
  userId?: number | null
  appointmentId?: number | null
}

const APP_NAME = 'Medical Guest'

function baseLayout(title: string, bodyHtml: string, footerNote: string): string {
  return `<!doctype html>
<html lang="fr"><body style="margin:0;padding:24px;background:#f7fafc;font-family:Arial,Helvetica,sans-serif;color:#102a43;">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #d9e2ec;border-radius:12px;overflow:hidden;">
<div style="background:#16608a;color:#ffffff;padding:20px 24px;font-size:18px;font-weight:bold;">${APP_NAME}</div>
<div style="padding:24px;">
<h2 style="margin:0 0 16px;font-size:18px;color:#102a43;">${title}</h2>
${bodyHtml}
<p style="margin:16px 0 0;color:#486581;font-size:13px;line-height:1.5;">${footerNote}</p>
</div>
<div style="padding:16px 24px;background:#f0f4f8;color:#627d98;font-size:12px;">
Ce message a été envoyé par ${APP_NAME}. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.
</div>
</div></body></html>`
}

function line(label: string, value: string): string {
  return `<p style="margin:4px 0;"><strong>${label}</strong> ${value}</p>`
}

export interface AppointmentEmailData {
  patientName: string
  doctorName: string
  specialty?: string
  location?: string
  startsAt: Date
  endsAt?: Date
  mode: string
  manageUrl?: string
}

function modeLabel(mode: string): string {
  return mode === 'video' ? 'Téléconsultation (visioconférence)' : 'Consultation au cabinet'
}

export function renderConfirmation(d: AppointmentEmailData): { subject: string; html: string } {
  return {
    subject: `Confirmation de votre rendez-vous — ${d.doctorName}`,
    html: baseLayout(
      'Votre rendez-vous est confirmé',
      `<p>Bonjour ${d.patientName},</p>
       <p>Votre rendez-vous a bien été enregistré :</p>
       ${line('Praticien :', d.doctorName)}
       ${d.specialty ? line('Spécialité :', d.specialty) : ''}
       ${line('Date :', formatDateTimeFr(d.startsAt))}
       ${line('Type :', modeLabel(d.mode))}
       ${d.location ? line('Lieu :', d.location) : ''}
       ${d.manageUrl ? `<p style="margin:16px 0;"><a href="${d.manageUrl}" style="background:#16608a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;">Voir ou gérer ce rendez-vous</a></p>` : ''}`,
      'Merci de vous présenter 10 minutes avant l’heure du rendez-vous avec votre carte d’identité et votre carte d’assurance.',
    ),
  }
}

export function renderReminder(d: AppointmentEmailData): { subject: string; html: string } {
  return {
    subject: `Rappel — rendez-vous demain avec ${d.doctorName}`,
    html: baseLayout(
      'Rappel de votre rendez-vous',
      `<p>Bonjour ${d.patientName},</p>
       <p>Nous vous rappelons votre rendez-vous :</p>
       ${line('Praticien :', d.doctorName)}
       ${line('Date :', formatDateTimeFr(d.startsAt))}
       ${line('Type :', modeLabel(d.mode))}
       ${d.location ? line('Lieu :', d.location) : ''}
       <p>Si ce créneau ne vous convient plus, merci de l’annuler depuis votre compte afin de libérer la place pour un autre patient.</p>`,
      'Vous pouvez désactiver ces rappels depuis les préférences de votre compte.',
    ),
  }
}

export function renderCancellation(d: AppointmentEmailData, byStaff = false): { subject: string; html: string } {
  return {
    subject: `Annulation de votre rendez-vous — ${d.doctorName}`,
    html: baseLayout(
      'Votre rendez-vous a été annulé',
      `<p>Bonjour ${d.patientName},</p>
       <p>Le rendez-vous suivant a été annulé ${byStaff ? 'par le cabinet' : ''} :</p>
       ${line('Praticien :', d.doctorName)}
       ${line('Date :', formatDateTimeFr(d.startsAt))}
       <p>Vous pouvez réserver un nouveau créneau depuis votre compte.</p>`,
      'Un rendez-vous annulé moins de 24 heures à l’avance est signalé au secrétariat.',
    ),
  }
}

export function renderRescheduled(d: AppointmentEmailData): { subject: string; html: string } {
  return {
    subject: `Report de rendez-vous — ${d.doctorName}`,
    html: baseLayout(
      'Votre rendez-vous a été reporté',
      `<p>Bonjour ${d.patientName},</p>
       <p>Votre rendez-vous a été déplacé :</p>
       ${line('Nouvelle date :', formatDateTimeFr(d.startsAt))}
       ${line('Praticien :', d.doctorName)}
       ${line('Type :', modeLabel(d.mode))}`,
      'Si cette nouvelle date ne vous convient pas, vous pouvez l’annuler ou contacter le secrétariat.',
    ),
  }
}

export function renderAccount(kind: 'verify' | 'reset', name: string, actionUrl: string, minutes = 60): { subject: string; html: string } {
  if (kind === 'verify') {
    return {
      subject: `Vérifiez votre adresse électronique — ${APP_NAME}`,
      html: baseLayout(
        'Bienvenue !',
        `<p>Bonjour ${name},</p>
         <p>Pour activer votre compte, confirmez votre adresse électronique :</p>
         <p style="margin:16px 0;"><a href="${actionUrl}" style="background:#16608a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;">Confirmer mon adresse</a></p>
         <p>Ce lien expire dans ${minutes} minutes.</p>`,
        'Si vous n’avez pas créé de compte, ignorez ce message.',
      ),
    }
  }
  return {
    subject: `Réinitialisation de mot de passe — ${APP_NAME}`,
    html: baseLayout(
      'Réinitialiser votre mot de passe',
      `<p>Bonjour ${name},</p>
       <p>Vous avez demandé la réinitialisation de votre mot de passe :</p>
       <p style="margin:16px 0;"><a href="${actionUrl}" style="background:#16608a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;">Choisir un nouveau mot de passe</a></p>
       <p>Ce lien expire dans ${minutes} minutes et ne peut être utilisé qu’une seule fois.</p>`,
      'Si vous n’êtes pas à l’origine de cette demande, votre compte reste protégé : ignorez ce message.',
    ),
  }
}

export function renderPaymentReceipt(d: AppointmentEmailData & { amountLabel: string; receiptUrl?: string }): { subject: string; html: string } {
  return {
    subject: `Reçu de paiement — ${d.doctorName}`,
    html: baseLayout(
      'Merci, votre paiement est confirmé',
      `<p>Bonjour ${d.patientName},</p>
       <p>Nous confirmons la réception de votre paiement :</p>
       ${line('Montant :', d.amountLabel)}
       ${line('Praticien :', d.doctorName)}
       ${line('Rendez-vous :', formatDateTimeFr(d.startsAt))}
       ${d.receiptUrl ? `<p style="margin:16px 0;"><a href="${d.receiptUrl}" style="background:#16608a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;">Voir le reçu</a></p>` : ''}`,
      'Conservez ce message comme justificatif de paiement.',
    ),
  }
}

/** Envoie l'e-mail (ou le capture) et journalise le résultat. Jamais d'exception bloquante. */
export async function sendEmail(input: SendEmailInput): Promise<void> {
  const config = useRuntimeConfig()
  const apiKey = config.brevoApiKey as string
  let status = 'captured'
  let error: string | null = null

  if (!apiKey) {
    console.info(`[email:capture] ${input.template} → ${input.to} :: ${input.subject}`)
  } else {
    try {
      const response = await fetch('https://api.brevo.co/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: APP_NAME, email: process.env.EMAIL_FROM || 'no-reply@medical-guest.example' },
          to: [{ email: input.to, name: input.toName }],
          subject: input.subject,
          htmlContent: input.html,
        }),
        signal: AbortSignal.timeout(10_000),
      })
      if (!response.ok) {
        status = 'failed'
        error = `Brevo ${response.status}`
        console.error(`[email] échec d'envoi Brevo ${response.status} (${input.template})`)
      } else {
        status = 'sent'
      }
    } catch (e) {
      status = 'failed'
      error = e instanceof Error ? e.message : 'erreur inconnue'
      console.error('[email] exception d’envoi', error)
    }
  }

  try {
    await useDb().insert(notificationsLog).values({
      userId: input.userId ?? null,
      email: input.to,
      template: input.template,
      subject: input.subject,
      status,
      error,
      appointmentId: input.appointmentId ?? null,
    })
  } catch (e) {
    console.error('[email] échec de journalisation', e)
  }
}
