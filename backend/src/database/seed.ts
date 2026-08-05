import 'dotenv/config'
import bcrypt from 'bcryptjs'
import type { RowDataPacket } from 'mysql2'

import { databasePool } from '../config/database'

interface PermissionSeed {
  code: string
  module: string
  description: string
}

interface IdCodeRow extends RowDataPacket {
  id: number
  code: string
}

const permissions: PermissionSeed[] = [
  {
    code: 'dashboard.view',
    module: 'dashboard',
    description: 'Consulter le tableau de bord',
  },

  {
    code: 'users.view',
    module: 'users',
    description: 'Consulter les utilisateurs',
  },
  {
    code: 'users.create',
    module: 'users',
    description: 'Créer un utilisateur',
  },
  {
    code: 'users.update',
    module: 'users',
    description: 'Modifier un utilisateur',
  },
  {
    code: 'users.manage_status',
    module: 'users',
    description: 'Activer ou désactiver un utilisateur',
  },

  {
    code: 'checklists.view',
    module: 'checklists',
    description: 'Consulter les checklists',
  },
  {
    code: 'checklists.create',
    module: 'checklists',
    description: 'Créer une checklist',
  },
  {
    code: 'checklists.update',
    module: 'checklists',
    description: 'Modifier une checklist',
  },
  {
    code: 'checklists.publish',
    module: 'checklists',
    description: 'Publier une checklist',
  },
  {
    code: 'checklists.archive',
    module: 'checklists',
    description: 'Archiver une checklist',
  },

  {
    code: 'inspections.view',
    module: 'inspections',
    description: 'Consulter les inspections',
  },
  {
    code: 'inspections.plan',
    module: 'inspections',
    description: 'Planifier une inspection',
  },
  {
    code: 'inspections.execute',
    module: 'inspections',
    description: 'Réaliser une inspection',
  },
  {
    code: 'inspections.close',
    module: 'inspections',
    description: 'Clôturer une inspection',
  },

  {
    code: 'incidents.view',
    module: 'incidents',
    description: 'Consulter les incidents',
  },
  {
    code: 'incidents.create',
    module: 'incidents',
    description: 'Déclarer un incident',
  },
  {
    code: 'incidents.update',
    module: 'incidents',
    description: 'Modifier un incident',
  },
  {
    code: 'incidents.close',
    module: 'incidents',
    description: 'Clôturer un incident',
  },

  {
    code: 'non_conformities.view',
    module: 'non_conformities',
    description: 'Consulter les non-conformités',
  },
  {
    code: 'non_conformities.create',
    module: 'non_conformities',
    description: 'Créer une non-conformité',
  },
  {
    code: 'non_conformities.update',
    module: 'non_conformities',
    description: 'Modifier une non-conformité',
  },
  {
    code: 'non_conformities.close',
    module: 'non_conformities',
    description: 'Clôturer une non-conformité',
  },

  {
    code: 'corrective_actions.view',
    module: 'corrective_actions',
    description: 'Consulter les actions correctives',
  },
  {
    code: 'corrective_actions.create',
    module: 'corrective_actions',
    description: 'Créer une action corrective',
  },
  {
    code: 'corrective_actions.update',
    module: 'corrective_actions',
    description: 'Modifier une action corrective',
  },
  {
    code: 'corrective_actions.verify',
    module: 'corrective_actions',
    description: 'Vérifier une action corrective',
  },

  {
    code: 'reports.view',
    module: 'reports',
    description: 'Consulter les rapports',
  },
  {
    code: 'reports.generate',
    module: 'reports',
    description: 'Générer un rapport',
  },
  {
    code: 'reports.export',
    module: 'reports',
    description: 'Exporter les données',
  },

  {
    code: 'notifications.view',
    module: 'notifications',
    description: 'Consulter les notifications',
  },
  {
    code: 'notifications.manage',
    module: 'notifications',
    description: 'Gérer les notifications',
  },

  {
    code: 'audit.view',
    module: 'audit',
    description: 'Consulter le journal d’audit',
  },
  {
    code: 'settings.manage',
    module: 'settings',
    description: 'Gérer les paramètres de la plateforme',
  },
]

const permissionsByRole: Record<string, string[]> = {
  ADMIN: permissions.map((permission) => permission.code),

  HSE_MANAGER: [
    'dashboard.view',
    'users.view',
    'checklists.view',
    'checklists.create',
    'checklists.update',
    'checklists.publish',
    'checklists.archive',
    'inspections.view',
    'inspections.plan',
    'inspections.execute',
    'inspections.close',
    'incidents.view',
    'incidents.create',
    'incidents.update',
    'incidents.close',
    'non_conformities.view',
    'non_conformities.create',
    'non_conformities.update',
    'non_conformities.close',
    'corrective_actions.view',
    'corrective_actions.create',
    'corrective_actions.update',
    'corrective_actions.verify',
    'reports.view',
    'reports.generate',
    'reports.export',
    'notifications.view',
    'notifications.manage',
    'audit.view',
  ],

  INSPECTOR: [
    'dashboard.view',
    'checklists.view',
    'inspections.view',
    'inspections.execute',
    'incidents.view',
    'incidents.create',
    'incidents.update',
    'non_conformities.view',
    'non_conformities.create',
    'corrective_actions.view',
    'corrective_actions.update',
    'notifications.view',
    'notifications.manage',
  ],

  AUDITOR: [
    'dashboard.view',
    'checklists.view',
    'inspections.view',
    'incidents.view',
    'non_conformities.view',
    'corrective_actions.view',
    'reports.view',
    'reports.export',
    'notifications.view',
    'audit.view',
  ],
}

async function seedDatabase(): Promise<void> {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim()
  const adminPassword = process.env.SEED_ADMIN_PASSWORD

  if (!adminEmail || !adminEmail.includes('@')) {
    throw new Error(
      'SEED_ADMIN_EMAIL est absent ou invalide dans .env',
    )
  }

  if (
    !adminPassword ||
    adminPassword.length < 16 ||
    adminPassword.includes('replace-with')
  ) {
    throw new Error(
      'SEED_ADMIN_PASSWORD doit contenir au moins 16 caractères',
    )
  }

  const connection = await databasePool.getConnection()

  try {
    await connection.beginTransaction()

    for (const permission of permissions) {
      await connection.execute(
        `
          INSERT INTO permissions (
            code,
            module,
            description
          )
          VALUES (?, ?, ?)
          ON DUPLICATE KEY UPDATE
            module = VALUES(module),
            description = VALUES(description)
        `,
        [
          permission.code,
          permission.module,
          permission.description,
        ],
      )
    }

    const [roleRows] = await connection.query<IdCodeRow[]>(
      'SELECT id, code FROM roles',
    )

    const [permissionRows] =
      await connection.query<IdCodeRow[]>(
        'SELECT id, code FROM permissions',
      )

    const roleIds = new Map(
      roleRows.map((role) => [role.code, role.id]),
    )

    const permissionIds = new Map(
      permissionRows.map((permission) => [
        permission.code,
        permission.id,
      ]),
    )

    for (const [roleCode, permissionCodes] of Object.entries(
      permissionsByRole,
    )) {
      const roleId = roleIds.get(roleCode)

      if (!roleId) {
        throw new Error(`Rôle introuvable : ${roleCode}`)
      }

      await connection.execute(
        'DELETE FROM role_permissions WHERE role_id = ?',
        [roleId],
      )

      for (const permissionCode of permissionCodes) {
        const permissionId =
          permissionIds.get(permissionCode)

        if (!permissionId) {
          throw new Error(
            `Permission introuvable : ${permissionCode}`,
          )
        }

        await connection.execute(
          `
            INSERT INTO role_permissions (
              role_id,
              permission_id
            )
            VALUES (?, ?)
          `,
          [roleId, permissionId],
        )
      }
    }

    const adminRoleId = roleIds.get('ADMIN')

    if (!adminRoleId) {
      throw new Error('Le rôle ADMIN est introuvable')
    }

    const [siteRows] = await connection.execute<IdCodeRow[]>(
      `
        SELECT id, code
        FROM sites
        WHERE code = ?
        LIMIT 1
      `,
      ['JFC2'],
    )

    const siteId = siteRows[0]?.id

    if (!siteId) {
      throw new Error('Le site JFC2 est introuvable')
    }

    const passwordHash = await bcrypt.hash(
      adminPassword,
      12,
    )

    await connection.execute(
      `
        INSERT INTO users (
          employee_number,
          first_name,
          last_name,
          email,
          password_hash,
          job_title,
          department,
          role_id,
          site_id,
          is_active,
          password_changed_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
        ON DUPLICATE KEY UPDATE
          first_name = VALUES(first_name),
          last_name = VALUES(last_name),
          email = VALUES(email),
          password_hash = VALUES(password_hash),
          job_title = VALUES(job_title),
          department = VALUES(department),
          role_id = VALUES(role_id),
          site_id = VALUES(site_id),
          is_active = 1,
          password_changed_at = CURRENT_TIMESTAMP
      `,
      [
        'JFC2-ADMIN-001',
        'Zakariae',
        'Shabi',
        adminEmail,
        passwordHash,
        'Administrateur système',
        'JFD / HSE',
        adminRoleId,
        siteId,
      ],
    )

    await connection.commit()

    console.log('')
    console.log('========================================')
    console.log('  Initialisation terminée avec succès')
    console.log(`  Permissions : ${permissions.length}`)
    console.log('  Rôles configurés : 4')
    console.log(`  Administrateur : ${adminEmail}`)
    console.log('========================================')
    console.log('')
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

async function main(): Promise<void> {
  try {
    await seedDatabase()
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Erreur inconnue'

    console.error(
      'Échec de l’initialisation de la base :',
      message,
    )

    process.exitCode = 1
  } finally {
    await databasePool.end()
  }
}

void main()