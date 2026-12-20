import { desc, eq, ilike, or, and, sql } from 'drizzle-orm'
import { z } from 'zod'
import { createError, getQuery } from 'h3'
import { parseBody } from '../../utils/parse'
import { nameSchema, emailSchema } from '../../utils/validation'
import { requirePersonnel, requireAdmin } from '../../utils/auth'
import { useDb } from '../../database/connection'
import { users, patients, doctors } from '../../database/schema'
import { logAudit } from '../../utils/audit'
import bcrypt from 'bcryptjs'

const createSchema = z.object({
  email: emailSchema,
  password: z.string().min(12).max(128),
  firstName: nameSchema,
  lastName: nameSchema,
  role: z.enum(['MEDECIN', 'PERSONNEL']),
  specialtyId: z.coerce.number().int().positive().optional(),
  locationId: z.coerce.number().int().positive().optional(),
})

/**
 * Gestion des utilisateurs.
 * GET : liste paginée/recherchée (personnel+admin). POST : création de comptes
 * internes (admin uniquement). PATCH (?id=, admin) : activer/désactiver.
 */
export default defineEventHandler(async (event) => {
  if (event.method === 'POST') {
    const admin = await requireAdmin(event)
    const input = await parseBody(event, createSchema)
    const db = useDb()

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1)
    if (existing) {
      throw createError({ statusCode: 409, statusMessage: 'Un compte existe déjà avec cette adresse.' })
    }

    const passwordHash = await bcrypt.hash(input.password, 12)
    const created = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          email: input.email,
          passwordHash,
          role: input.role,
          firstName: input.firstName,
          lastName: input.lastName,
          emailVerifiedAt: new Date(), // comptes internes : vérifiés par l'admin
        })
        .returning({ id: users.id, role: users.role })
      if (input.role === 'MEDECIN') {
        await tx.insert(doctors).values({
          userId: user!.id,
          specialtyId: input.specialtyId ?? null,
          locationId: input.locationId ?? null,
        })
      }
      return user!
    })

    await logAudit({
      actorUserId: admin.id,
      actorRole: 'ADMIN',
      action: 'create',
      entityType: 'user',
      entityId: created.id,
      detail: { role: created.role },
    })
    return { ok: true, userId: created.id }
  }

  if (event.method === 'PATCH') {
    const admin = await requireAdmin(event)
    const id = Number.parseInt(getQuery(event).id as string || '', 10)
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, statusMessage: 'Identifiant invalide.' })
    }
    const { status } = await parseBody(event, z.object({ status: z.enum(['active', 'disabled']) }))

    const db = useDb()
    const [target] = await db.select({ id: users.id, role: users.role }).from(users).where(eq(users.id, id)).limit(1)
    if (!target) throw createError({ statusCode: 404, statusMessage: 'Utilisateur introuvable.' })
    if (target.id === admin.id) {
      throw createError({ statusCode: 400, statusMessage: 'Vous ne pouvez pas désactiver votre propre compte.' })
    }

    await db.update(users).set({ status, updatedAt: new Date() }).where(eq(users.id, id))
    await logAudit({
      actorUserId: admin.id,
      actorRole: 'ADMIN',
      action: 'update',
      entityType: 'user',
      entityId: id,
      detail: { status },
    })
    return { ok: true }
  }

  // GET — liste (personnel et admin)
  await requirePersonnel(event)
  const query = getQuery(event)
  const page = Math.max(1, Number.parseInt(String(query.page || '1'), 10) || 1)
  const taille = Math.min(50, Math.max(1, Number.parseInt(String(query.taille || '20'), 10) || 20))
  const q = typeof query.q === 'string' ? query.q.slice(0, 80) : ''
  const role = typeof query.role === 'string' && ['PATIENT', 'MEDECIN', 'PERSONNEL', 'ADMIN'].includes(query.role) ? query.role : null

  const db = useDb()
  const conditions = []
  if (q) {
    const like = `%${q}%`
    const search = or(ilike(users.firstName, like), ilike(users.lastName, like), ilike(users.email, like))
    if (search) conditions.push(search)
  }
  if (role) conditions.push(eq(users.role, role))
  const where = conditions.length > 0 ? and(...conditions) : undefined

  const [rows, [countRow]] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
        firstName: users.firstName,
        lastName: users.lastName,
        phone: users.phone,
        status: users.status,
        emailVerified: sql<boolean>`${users.emailVerifiedAt} is not null`,
        createdAt: users.createdAt,
        lastLoginAt: users.lastLoginAt,
      })
      .from(users)
      .where(where)
      .orderBy(desc(users.createdAt))
      .limit(taille)
      .offset((page - 1) * taille),
    db.select({ total: sql<number>`count(*)::int` }).from(users).where(where),
  ])

  return { users: rows, total: countRow?.total ?? 0, page, pageSize: taille }
})
