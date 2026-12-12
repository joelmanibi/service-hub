'use strict';

/**
 * Ajoute `criticality` à `services` : chaque service a une criticité
 * parmi HIGH / MEDIUM / LOW. Liste fixe et fermée — un ENUM suffit, même
 * principe que `users.role` (le référentiel générique `criticalities` du
 * module settings n'est pas utilisé ici). Obligatoire : les services
 * existants sont initialisés à MEDIUM via la valeur par défaut, à
 * réajuster ensuite au cas par cas depuis l'admin.
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('services', 'criticality', {
      type: Sequelize.ENUM('HIGH', 'MEDIUM', 'LOW'),
      allowNull: false,
      defaultValue: 'MEDIUM',
    });

    await queryInterface.addIndex('services', ['criticality']);
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('services', 'criticality');
  },
};
