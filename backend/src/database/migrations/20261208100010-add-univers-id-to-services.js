'use strict';

/**
 * Ajoute `univers_id` à `services` : un service appartient à un seul
 * univers. Obligatoire côté API à la création d'un service (cf.
 * modules/catalog/validator.js), mais nullable en base : les services
 * existants n'ont pas encore d'univers et sont rattachés progressivement
 * depuis l'admin. `onDelete: 'RESTRICT'` : un univers encore référencé
 * ne peut pas être supprimé physiquement (la suppression douce est en
 * plus bloquée par le service tant que des services y sont rattachés).
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('services', 'univers_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'univers', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });

    await queryInterface.addIndex('services', ['univers_id']);
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('services', 'univers_id');
  },
};
