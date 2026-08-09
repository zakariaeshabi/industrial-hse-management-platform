import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'

interface ChecklistCategoryRow extends RowDataPacket {
  id: number
  code: string
  name: string
  description: string | null
}

export async function listChecklistCategories() {
  const [rows] =
    await databasePool.execute<ChecklistCategoryRow[]>(
      `
        SELECT
          id,
          code,
          name,
          description
        FROM checklist_categories
        WHERE is_active = 1
        ORDER BY name ASC
      `,
    )

  return rows.map((category) => ({
    id: category.id,
    code: category.code,
    name: category.name,
    description: category.description,
  }))
}