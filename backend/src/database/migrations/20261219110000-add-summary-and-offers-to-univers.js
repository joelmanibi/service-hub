'use strict';

/**
 * Ajoute à `univers` :
 *   - `summary` : description courte en français, affichée sur la page
 *     d'accueil du site public (la `description` existante est conservée) ;
 *   - `offers`  : offres de l'univers (slide 7 du portfolio GOS-ICT), une
 *     par ligne — exposées en tableau par le modèle (settings/model.js).
 *
 * Renseigne ensuite ces deux champs pour les 4 univers du modèle
 * opérationnel GOS, reconnus par leur acronyme entre parenthèses, et
 * uniquement s'ils sont encore vides (aucune saisie de l'admin écrasée).
 */

const { UNIVERS_CONTENT } = require('../universContent');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('univers', 'summary', {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
    await queryInterface.addColumn('univers', 'offers', {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    for (const { acronym, summary, offers } of UNIVERS_CONTENT) {
      await queryInterface.sequelize.query(
        `UPDATE univers SET summary = :summary, offers = :offers, updated_at = NOW()
         WHERE name LIKE :acronym AND summary IS NULL AND offers IS NULL`,
        { replacements: { summary, offers: offers.join('\n'), acronym: `%(${acronym})%` } }
      );
    }
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('univers', 'offers');
    await queryInterface.removeColumn('univers', 'summary');
  },
};
