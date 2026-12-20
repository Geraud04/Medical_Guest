import { describe, it, expect } from 'vitest'
import { computeAvailableSlots } from '../server/utils/slots'
import { localDateTimeToUtc, dayKey, weekdayOf, formatLocalTime, localToUtc, utcToLocal } from '../server/utils/dates'
import { MIN_HOURS_BEFORE_BOOKING, SLOT_GRANULARITY_MINUTES } from '../server/utils/business'

/**
 * Tests du moteur de créneaux (fonctions pures) et des conversions de fuseau.
 * Le cabinet vit en UTC+1 (Africa/Porto-Novo), sans changement d'heure.
 */

describe('conversions de fuseau', () => {
  it('convertit une heure locale en UTC (UTC+1)', () => {
    // 08:00 locale = 07:00 UTC
    const utc = localDateTimeToUtc('2026-01-05', '08:00')
    expect(utc.toISOString()).toBe('2026-01-05T07:00:00.000Z')
  })

  it('va-et-vient local ↔ UTC sans perte', () => {
    const utc = new Date('2026-06-15T09:30:00.000Z')
    expect(localToUtc(utcToLocal(utc)).getTime()).toBe(utc.getTime())
  })

  it('calcule la clé de jour locale (après minuit local = veille UTC tardive)', () => {
    // 23:30 UTC = 00:30 local du lendemain
    expect(dayKey(new Date('2026-03-10T23:30:00.000Z'))).toBe('2026-03-11')
  })

  it('calcule le jour de semaine local', () => {
    // 2026-01-05 est un lundi (UTC 22:00 = mardi 23:00 local — testons lundi matin)
    expect(weekdayOf(localDateTimeToUtc('2026-01-05', '10:00'))).toBe(1)
    expect(weekdayOf(localDateTimeToUtc('2026-01-04', '10:00'))).toBe(0) // dimanche
  })
})

describe('moteur de créneaux', () => {
  // « maintenant » la veille du jour testé : la règle des 2 h n'exclut aucun
  // créneau du lundi, on isole ainsi chaque règle dans son propre test.
  const now = new Date('2026-01-04T07:00:00.000Z') // dimanche 08:00 locale
  const base = {
    day: '2026-01-05', // lundi
    now,
    busy: [],
    blocked: [],
  }

  it('génère les créneaux d’une plage horaire simple', () => {
    const slots = computeAvailableSlots({
      ...base,
      durationMinutes: 30,
      schedules: [{ startTime: '08:00', endTime: '10:00' }],
    })
    const times = slots.map((s) => s.time)
    expect(times).toEqual(['08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30'])
    expect(times).not.toContain('10:00') // 10:00 + 30 min dépasse la fin de plage
  })

  it('aligne les créneaux sur la granularité', () => {
    const slots = computeAvailableSlots({
      ...base,
      durationMinutes: 30,
      schedules: [{ startTime: '08:05', endTime: '09:30' }],
    })
    // premier créneau 08:05, pas de 15 min
    expect(slots[0]!.time).toBe('08:05')
    expect(slots[1]!.time).toBe('08:20')
  })

  it('exclut les créneaux trop proches (délai minimum 2 h)', () => {
    // now = lundi 08:00 locale : le premier créneau réservable est 10:00 locale
    const mondayNow = new Date('2026-01-05T07:00:00.000Z')
    const slots = computeAvailableSlots({
      day: '2026-01-05',
      now: mondayNow,
      durationMinutes: 30,
      schedules: [{ startTime: '08:00', endTime: '12:00' }],
      busy: [],
      blocked: [],
    })
    const times = slots.map((s) => s.time)
    expect(times).not.toContain('08:00')
    expect(times).not.toContain('09:30')
    expect(times[0]).toBe('10:00') // earliest = 08:00 + 2 h
    expect(slots.every((s) => s.startsAt >= new Date(mondayNow.getTime() + MIN_HOURS_BEFORE_BOOKING * 3600 * 1000).toISOString())).toBe(true)
  })

  it('exclut les créneaux occupés par des RDV existants', () => {
    const busyStart = localDateTimeToUtc('2026-01-05', '09:00')
    const slots = computeAvailableSlots({
      ...base,
      durationMinutes: 30,
      schedules: [{ startTime: '09:00', endTime: '10:30' }],
      busy: [{ startsAt: busyStart, endsAt: new Date(busyStart.getTime() + 30 * 60000) }],
    })
    const times = slots.map((s) => s.time)
    expect(times).not.toContain('09:00')
    expect(times).not.toContain('08:45') // chevauche 08:45–09:15
    expect(times).toContain('09:30')
  })

  it('exclut les créneaux couverts par une indisponibilité', () => {
    const slots = computeAvailableSlots({
      ...base,
      durationMinutes: 30,
      schedules: [{ startTime: '08:00', endTime: '12:00' }],
      blocked: [{ startsAt: localDateTimeToUtc('2026-01-05', '09:00'), endsAt: localDateTimeToUtc('2026-01-05', '10:00') }],
    })
    const times = slots.map((s) => s.time)
    expect(times).not.toContain('08:45')
    expect(times).not.toContain('09:00')
    expect(times).not.toContain('09:15')
    expect(times).not.toContain('09:30')
    expect(times).toContain('08:00')
    expect(times).toContain('10:00')
  })

  it('respecte la durée du motif (45 min) pour couper la fin de plage', () => {
    const slots = computeAvailableSlots({
      ...base,
      durationMinutes: 45,
      schedules: [{ startTime: '08:00', endTime: '10:00' }],
    })
    const times = slots.map((s) => s.time)
    expect(times).not.toContain('09:30') // 09:30 + 45 = 10:15 > 10:00
    expect(times).toContain('09:15') // 09:15 + 45 = 10:00 ✓
  })

  it('renvoie un tableau vide sans horaires', () => {
    const slots = computeAvailableSlots({ ...base, durationMinutes: 30, schedules: [] })
    expect(slots).toEqual([])
  })

  it('trie les créneaux par heure croissante', () => {
    const slots = computeAvailableSlots({
      ...base,
      durationMinutes: 30,
      schedules: [{ startTime: '10:00', endTime: '11:00' }, { startTime: '08:00', endTime: '09:00' }],
    })
    const sorted = [...slots].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    expect(slots.map((s) => s.startsAt)).toEqual(sorted.map((s) => s.startsAt))
  })

  it('granularité par défaut : 15 minutes', () => {
    expect(SLOT_GRANULARITY_MINUTES).toBe(15)
  })
})
