import { desc, eq, and, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import { getQuery } from 'h3'
import { parseBody } from '../../utils/parse'
import { requirePersonnel } from '../../utils/auth'
import { useDb } from '../../database/connection'
import { auditLogs, users, notificationsLog } from '../../database/schema'

/**
 * Journaux (personnel et admin).
 * GET ?journal=audit : journal d'audit paginé. GET ?journal=emails : envois.
 */
export default defineEventHandler(async (event) => {
  await requirePersonnel(event)
  const query = getQuery(event)
  const journal = String(query.journal || 'audit')
  const page = Math.max(1, Number.parseInt(String(query.page || '1'), 10) || 1)
  const taille = Math.min(100, Math.max(1, Number.parseInt(String(query.taille || '30'), 10) || 30))
  const db = useDb()

  if (journal === 'emails') {
    const rows = await db
      .select()
      .from(notificationsLog)
      .orderBy(desc(notificationsLog.createdAt))
      .limit(taille)
      .offset((page - 1) * taille)
    return { journal: 'emails', entries: rows, page, pageSize: taille }
  }

  // audit — filtre facultatif par entité ou rôle
  const conditions = []
  const entityType = typeof query.entity === 'string' ? query.entity.slice(0, 40) : ''
  if (entityType) conditions.push(eq(auditLogs.entityType, entityType))
  const where = conditions.length > 0 ? and(...conditions) : undefined

  const rows = await db
    .select({
      id: auditLogs.id,
      actorRole: auditLogs.actorRole,
      actorFirstName: users.firstName,
      actorLastName: users.lastName,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      patientId: auditLogs.patientId,
      detail: auditLogs.detail,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorUserId))
    .where(where)
    .orderBy(desc(auditLogs.createdAt))
    .limit(taille)
    .offset((page - 1) * taille)

  return { journal: 'audit', entries: rows, page, pageSize: taille }
})
