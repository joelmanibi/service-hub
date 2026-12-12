'use strict';

/**
 * Table `univers` (module settings) : regroupement de services. Un
 * univers possède un ou plusieurs services, un service appartient à un
 * seul univers (cf. 20261208100010-add-univers-id-to-services.js).
 * Uniquement nom + description (pas de `code`, à la différence des
 * référentiels génériques). Pas de contrainte UNIQUE en base sur `name`
 * (incompatible avec le soft delete sous MySQL — cf.
 * 20260718150000-create-countries.js) : l'unicité est vérifiée par le
 * service.
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('univers', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      description: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    await queryInterface.addIndex('univers', ['name']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('univers');
  },
};
