'use strict';

/**
 * Migration de données (aucun changement de schéma) : rattache chaque
 * service à son univers d'après son périmètre d'exploitation.
 *   - « GOS : application et infrastructure » → univers ASM
 *   - « GOS : infrastructure uniquement »      → univers IM
 *
 * Exécutée une seule fois (suivi SequelizeMeta) : un rattachement modifié
 * ensuite à la main depuis l'administration n'est jamais écrasé.
 *
 * Ne touche que les services sans univers, rattachés à l'ancien univers
 * « DOC », ou (pour le périmètre infrastructure) rattachés à ASM — c'est
 * l'état laissé par le renommage de « DOC » en ASM. Les univers ASM et IM
 * sont créés s'ils n'existent pas encore (l'initialisation au démarrage,
 * src/database/referenceData.js, les crée aussi, mais les migrations
 * tournent avant le redémarrage).
 */

const ASM = {
  name: 'Applications and services management (ASM)',
  description:
    'For the run dedicated to the operation of business applications and interfaced services (microservices API, etc.) Its scope covers continuous availability, performance and the upgrade of functionalities and versions',
};
const IM = {
  name: 'Infrastructure Management (IM)',
  description:
    'For the run dedicated to delegated management of IT infrastructures. The IM mainly takes care of the management of the systems, its network and storage. The scope covered is continuous availability and performance',
};

async function findOrCreateUnivers(queryInterface, transaction, { name, description }, acronym) {
  const [rows] = await queryInterface.sequelize.query(
    'SELECT id FROM univers WHERE deleted_at IS NULL AND (name = :name OR name LIKE :acronym) ORDER BY id LIMIT 1',
    { replacements: { name, acronym: `%(${acronym})%` }, transaction }
  );
  if (rows.length) return rows[0].id;

  const now = new Date();
  await queryInterface.bulkInsert('univers', [{ name, description, created_at: now, updated_at: now }], {
    transaction,
  });
  const [created] = await queryInterface.sequelize.query('SELECT id FROM univers WHERE name = :name ORDER BY id DESC LIMIT 1', {
    replacements: { name },
    transaction,
  });
  return created[0].id;
}

async function perimetreId(queryInterface, transaction, name) {
  const [rows] = await queryInterface.sequelize.query(
    'SELECT id FROM perimetres_exploitation WHERE deleted_at IS NULL AND name = :name ORDER BY id LIMIT 1',
    { replacements: { name }, transaction }
  );
  return rows.length ? rows[0].id : null;
}

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const asmId = await findOrCreateUnivers(queryInterface, transaction, ASM, 'ASM');
      const imId = await findOrCreateUnivers(queryInterface, transaction, IM, 'IM');
      const appPerimetreId = await perimetreId(queryInterface, transaction, 'GOS : application et infrastructure');
      const infraPerimetreId = await perimetreId(queryInterface, transaction, 'GOS : infrastructure uniquement');

      const [docRows] = await queryInterface.sequelize.query("SELECT id FROM univers WHERE name = 'DOC'", { transaction });
      const docIds = docRows.map((row) => row.id);
      const legacy = docIds.length ? ' OR univers_id IN (:docIds)' : '';

      if (appPerimetreId) {
        await queryInterface.sequelize.query(
          `UPDATE services SET univers_id = :asmId, updated_at = NOW()
           WHERE deleted_at IS NULL AND perimetre_exploitation_id = :perimetre
             AND (univers_id IS NULL${legacy})`,
          { replacements: { asmId, perimetre: appPerimetreId, docIds }, transaction }
        );
      }

      if (infraPerimetreId) {
        await queryInterface.sequelize.query(
          `UPDATE services SET univers_id = :imId, updated_at = NOW()
           WHERE deleted_at IS NULL AND perimetre_exploitation_id = :perimetre
             AND (univers_id IS NULL OR univers_id = :asmId${legacy})`,
          { replacements: { imId, asmId, perimetre: infraPerimetreId, docIds }, transaction }
        );
      }
    });
  },

  // Migration de données : pas de retour arrière automatique (l'état
  // précédent n'est pas conservé). Restaurer la sauvegarde si besoin.
  async down() {},
};
