'use strict';

/**
 * Ajoute `environment_id` à `inventaires` : un serveur est déployé dans un
 * environnement donné (référentiel `environments` — DEV, PREPROD, PROD...),
 * information jusque-là portée seulement au niveau de l'instance
 * (instance_environments). Facultatif : les serveurs existants n'en ont
 * pas et sont complétés progressivement. `onDelete: 'SET NULL'` : la
 * suppression d'un environnement détache le serveur sans le supprimer.
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('inventaires', 'environment_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: { model: 'environments', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });

    await queryInterface.addIndex('inventaires', ['environment_id']);
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('inventaires', 'environment_id');
  },
};
