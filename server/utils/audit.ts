import { useDb } from '../database/connection'
import { auditLogs } from '../database/schema'
import type { UserRole } from '../database/schema'

/**
 * Journal d'audit — chaque écriture (et chaque accès interne sensible) aux données
 * patient est tracée : qui, quoi, quand, quel patient. Aucune donnée sensible dans
 * `detail` (identifiants et libellés uniquement).
 */

export interface AuditEntry {
  actorUserId?: number | null
  actorRole?: UserRole | 'SYSTEM'
  action: 'read' | 'create' | 'update' | 'delete' | 'login' | 'logout' | 'login_failed' | 'export' | 'purge' | 'payment'
  entityType: string
  entityId?: string | number | null
  patientId?: number | null
  detail?: Record<string, unknown> | null
  ipHash?: string | null
}

export async function logAudit(entry: AuditEntry): Promise<void> {
  try {
    await useDb().insert(auditLogs).values({
      actorUserId: entry.actorUserId ?? null,
      actorRole: entry.actorRole ?? 'SYSTEM',
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId != null ? String(entry.entityId) : null,
      patientId: entry.patientId ?? null,
      detail: entry.detail ? JSON.stringify(entry.detail) : null,
      ipHash: entry.ipHash ?? null,
    })
  } catch (error) {
    // L'audit ne doit jamais bloquer l'opération métier ; il est signalé en logs.
    console.error('[audit] échec d’écriture du journal', error)
  }
}
