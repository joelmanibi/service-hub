const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

const {
  Instance,
  Service,
  Client,
  Country,
  Pod,
  StatutInstance,
  Environment,
  Hosting,
  Composant,
  Inventaire,
  Platform,
} = require('../../database');

/**
 * Export de la liste des instances (site public, utilisateurs connectés) :
 * fiche de chaque instance avec ses composants et leurs serveurs (IP, nom,
 * environnement), en Excel ou en PDF. Les instances exportées sont celles
 * affichées par le site public après filtrage (ids transmis par le site) ;
 * le résumé des filtres n'est repris qu'à titre informatif dans le fichier.
 */

const ORANGE = '#FF7900';
const ORANGE_ARGB = 'FFFF7900';
const DARK = '#1A1A1A';
const MUTED = '#666666';
const BORDER = '#DDDDDD';
const ZEBRA = '#F6F6F6';

async function loadInstances(instanceIds) {
  const instances = await Instance.findAll({
    where: { id: instanceIds },
    attributes: ['id', 'code', 'name'],
    include: [
      { model: Service, as: 'service', attributes: ['id', 'name'] },
      {
        model: Client,
        as: 'client',
        attributes: ['id', 'name', 'countryId'],
        include: [{ model: Country, as: 'country', attributes: ['id', 'name'] }],
      },
      { model: Pod, as: 'pod', attributes: ['id', 'name'] },
      { model: StatutInstance, as: 'statutInstance', attributes: ['id', 'name'] },
      { model: Environment, as: 'environments', attributes: ['id', 'name'], through: { attributes: [] } },
      { model: Hosting, as: 'hostings', attributes: ['id', 'name'], through: { attributes: [] } },
      {
        model: Composant,
        as: 'composants',
        attributes: ['id', 'name', 'description'],
        include: [
          { model: Platform, as: 'platform', attributes: ['id', 'name'] },
          {
            model: Inventaire,
            as: 'inventaires',
            attributes: ['id', 'ip', 'nomServeur'],
            include: [{ model: Environment, as: 'environment', attributes: ['id', 'name'] }],
          },
        ],
      },
    ],
    order: [
      ['name', 'ASC'],
      [{ model: Composant, as: 'composants' }, 'name', 'ASC'],
      [{ model: Composant, as: 'composants' }, { model: Inventaire, as: 'inventaires' }, 'ip', 'ASC'],
    ],
  });

  return instances.map((instance) => ({
    code: instance.code,
    name: instance.name,
    service: instance.service?.name ?? '',
    client: instance.client?.name ?? '',
    country: instance.client?.country?.name ?? '',
    pod: instance.pod?.name ?? '',
    status: instance.statutInstance?.name ?? '',
    environments: instance.environments.map((environment) => environment.name).join(', '),
    hostings: instance.hostings.map((hosting) => hosting.name).join(', '),
    composants: instance.composants.map((composant) => ({
      name: composant.name,
      platform: composant.platform?.name ?? '',
      servers: composant.inventaires.map((inventaire) => ({
        ip: inventaire.ip,
        name: inventaire.nomServeur,
        environment: inventaire.environment?.name ?? '',
      })),
    })),
  }));
}

const serverCount = (instance) => instance.composants.reduce((total, composant) => total + composant.servers.length, 0);

const formatDate = (date) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'UTC' }).format(date) + ' UTC';

// Lignes « Filtre : valeurs » du résumé, ou une seule ligne s'il n'y en a aucun.
function filterLines(meta) {
  const lines = [];
  if (meta.search) lines.push(`Recherche : « ${meta.search} »`);
  for (const filter of meta.filters) {
    if (filter.values.length > 0) lines.push(`${filter.label} : ${filter.values.join(', ')}`);
  }
  return lines.length > 0 ? lines : ['Aucun filtre (toutes les instances)'];
}

// ---------------------------------------------------------------- Excel

function styleHeader(sheet) {
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ORANGE_ARGB } };
  header.alignment = { vertical: 'middle' };
  header.height = 20;
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columnCount } };
}

async function buildWorkbook(instances, meta) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'ServiceHub';
  workbook.created = meta.generatedAt;

  const instancesSheet = workbook.addWorksheet('Instances');
  instancesSheet.columns = [
    { header: 'Code', key: 'code', width: 14 },
    { header: 'Instance', key: 'name', width: 30 },
    { header: 'Service', key: 'service', width: 24 },
    { header: 'Client', key: 'client', width: 26 },
    { header: 'Pays', key: 'country', width: 18 },
    { header: 'POD', key: 'pod', width: 12 },
    { header: 'Statut', key: 'status', width: 16 },
    { header: 'Environnements', key: 'environments', width: 26 },
    { header: 'Hébergements', key: 'hostings', width: 26 },
    { header: 'Composants', key: 'composants', width: 12 },
    { header: 'Serveurs', key: 'servers', width: 10 },
  ];
  instances.forEach((instance) =>
    instancesSheet.addRow({ ...instance, composants: instance.composants.length, servers: serverCount(instance) })
  );
  styleHeader(instancesSheet);

  // Une ligne par serveur (et une ligne vide côté serveur pour un composant
  // sans serveur) : feuille directement filtrable par IP, composant, etc.
  const serversSheet = workbook.addWorksheet('Composants et serveurs');
  serversSheet.columns = [
    { header: 'Code instance', key: 'code', width: 14 },
    { header: 'Instance', key: 'instance', width: 30 },
    { header: 'Service', key: 'service', width: 24 },
    { header: 'Client', key: 'client', width: 26 },
    { header: 'Composant', key: 'composant', width: 26 },
    { header: 'Plateforme', key: 'platform', width: 18 },
    { header: 'Nom du serveur', key: 'serverName', width: 26 },
    { header: 'Adresse IP', key: 'ip', width: 18 },
    { header: 'Environnement', key: 'environment', width: 18 },
  ];
  for (const instance of instances) {
    const base = { code: instance.code, instance: instance.name, service: instance.service, client: instance.client };
    for (const composant of instance.composants) {
      const servers = composant.servers.length > 0 ? composant.servers : [{ ip: '', name: '', environment: '' }];
      for (const server of servers) {
        serversSheet.addRow({
          ...base,
          composant: composant.name,
          platform: composant.platform,
          serverName: server.name,
          ip: server.ip,
          environment: server.environment,
        });
      }
    }
  }
  styleHeader(serversSheet);

  const infoSheet = workbook.addWorksheet('Informations');
  infoSheet.columns = [
    { key: 'label', width: 22 },
    { key: 'value', width: 70 },
  ];
  infoSheet.addRow({ label: 'Export ServiceHub', value: 'Liste des instances' }).font = { bold: true, size: 13 };
  infoSheet.addRow({ label: 'Généré le', value: formatDate(meta.generatedAt) });
  infoSheet.addRow({ label: 'Par', value: meta.userEmail });
  infoSheet.addRow({ label: 'Instances', value: instances.length });
  filterLines(meta).forEach((line, index) => infoSheet.addRow({ label: index === 0 ? 'Filtres' : '', value: line }));
  infoSheet.getColumn('label').font = { bold: true };

  return Buffer.from(await workbook.xlsx.writeBuffer());
}

// ------------------------------------------------------------------ PDF

const SERVER_COLUMNS = [
  { header: 'Composant', key: 'composant', width: 0.24 },
  { header: 'Plateforme', key: 'platform', width: 0.16 },
  { header: 'Nom du serveur', key: 'serverName', width: 0.24 },
  { header: 'Adresse IP', key: 'ip', width: 0.18 },
  { header: 'Environnement', key: 'environment', width: 0.18 },
];

function buildPdf(instances, meta) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36, bufferPages: true });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const left = doc.page.margins.left;
    const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const bottom = () => doc.page.height - doc.page.margins.bottom - 20;
    const ensureSpace = (height) => {
      if (doc.y + height > bottom()) doc.addPage();
    };

    // En-tête du document.
    doc.rect(left, doc.y, width, 4).fill(ORANGE);
    doc.moveDown(0.6);
    doc.fillColor(DARK).font('Helvetica-Bold').fontSize(18).text('Export des instances', left, doc.y);
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(MUTED)
      .text(`ServiceHub · généré le ${formatDate(meta.generatedAt)} par ${meta.userEmail} · ${instances.length} instance(s)`);
    doc.moveDown(0.4);
    filterLines(meta).forEach((line) => doc.text(line, { width }));
    doc.moveDown(0.8);

    const drawServerHeader = () => {
      const y = doc.y;
      doc.rect(left, y, width, 16).fill(DARK);
      let x = left;
      doc.font('Helvetica-Bold').fontSize(8).fillColor('#FFFFFF');
      for (const column of SERVER_COLUMNS) {
        doc.text(column.header, x + 4, y + 4, { width: width * column.width - 8, lineBreak: false });
        x += width * column.width;
      }
      doc.y = y + 16;
    };

    // Composant affiché sur la première ligne de son groupe (et en haut de
    // page quand le groupe continue après un saut de page) seulement.
    const cellText = (row, key, showComposant) => {
      if (key === 'composant' || key === 'platform') return showComposant ? row[key] || '—' : '';
      return row[key] || '—';
    };

    const drawServerRow = (row, index, instanceName) => {
      let showComposant = row.firstOfComposant;
      doc.font('Helvetica').fontSize(8);
      const heights = SERVER_COLUMNS.map((column) =>
        doc.heightOfString(cellText(row, column.key, true) || ' ', { width: width * column.width - 8 })
      );
      const height = Math.max(...heights) + 6;
      if (doc.y + height > bottom()) {
        doc.addPage();
        doc.font('Helvetica-Bold').fontSize(9).fillColor(MUTED).text(`${instanceName} (suite)`, left, doc.y);
        doc.moveDown(0.3);
        drawServerHeader();
        showComposant = true;
      }
      const y = doc.y;
      if (index % 2 === 1) doc.rect(left, y, width, height).fill(ZEBRA);
      let x = left;
      doc.font('Helvetica').fontSize(8).fillColor(DARK);
      for (const column of SERVER_COLUMNS) {
        doc.text(cellText(row, column.key, showComposant), x + 4, y + 3, { width: width * column.width - 8 });
        x += width * column.width;
      }
      doc.moveTo(left, y + height).lineTo(left + width, y + height).lineWidth(0.5).strokeColor(BORDER).stroke();
      doc.y = y + height;
    };

    instances.forEach((instance) => {
      ensureSpace(90);

      // Bandeau de l'instance.
      const y = doc.y;
      doc.rect(left, y, 3, 18).fill(ORANGE);
      doc
        .fillColor(DARK)
        .font('Helvetica-Bold')
        .fontSize(12)
        .text(`${instance.name}`, left + 10, y + 2, { continued: true })
        .font('Helvetica')
        .fillColor(MUTED)
        .fontSize(9)
        .text(`   ${instance.code}`);
      doc.y = y + 22;

      const details = [
        ['Service', instance.service],
        ['Client', instance.client],
        ['Pays', instance.country],
        ['POD', instance.pod],
        ['Statut', instance.status],
        ['Environnements', instance.environments],
        ['Hébergements', instance.hostings],
      ];
      doc.fontSize(8.5);
      const detailText = details.map(([label, value]) => `${label} : ${value || '—'}`).join('     ');
      doc.fillColor(DARK).font('Helvetica').text(detailText, left + 10, doc.y, { width: width - 10 });
      doc.moveDown(0.5);

      const rows = instance.composants.flatMap((composant) =>
        (composant.servers.length > 0 ? composant.servers : [{ ip: '', name: '', environment: '' }]).map(
          (server, serverIndex) => ({
            firstOfComposant: serverIndex === 0,
            composant: composant.name,
            platform: composant.platform,
            serverName: server.name,
            ip: server.ip,
            environment: server.environment,
          })
        )
      );

      if (rows.length === 0) {
        doc.fillColor(MUTED).fontSize(8.5).text('Aucun composant renseigné.', left + 10, doc.y);
      } else {
        drawServerHeader();
        rows.forEach((row, index) => drawServerRow(row, index, instance.name));
      }
      doc.moveDown(1.2);
    });

    // Pied de page : numérotation, une fois toutes les pages connues.
    const range = doc.bufferedPageRange();
    for (let index = range.start; index < range.start + range.count; index += 1) {
      doc.switchToPage(index);
      const footerY = doc.page.height - doc.page.margins.bottom - 10;
      // Marge basse neutralisée le temps d'écrire le pied de page : sans
      // cela, pdfkit ajouterait une page vide en écrivant sous la limite.
      doc.page.margins.bottom = 0;
      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor(MUTED)
        .text(`ServiceHub · Export des instances · page ${index + 1} / ${range.count}`, left, footerY, {
          width,
          align: 'right',
          lineBreak: false,
        });
    }

    doc.end();
  });
}

async function exportInstances({ format, instanceIds, search, filters }, user) {
  const instances = await loadInstances(instanceIds);
  const meta = { generatedAt: new Date(), userEmail: user?.email ?? '', search, filters: filters ?? [] };
  const stamp = meta.generatedAt.toISOString().slice(0, 10);

  if (format === 'pdf') {
    return {
      buffer: await buildPdf(instances, meta),
      contentType: 'application/pdf',
      filename: `instances-servicehub-${stamp}.pdf`,
      count: instances.length,
    };
  }

  return {
    buffer: await buildWorkbook(instances, meta),
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    filename: `instances-servicehub-${stamp}.xlsx`,
    count: instances.length,
  };
}

module.exports = { exportInstances };
