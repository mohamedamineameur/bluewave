import type { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "site_settings",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        key: { type: "VARCHAR(80)", allowNull: false, unique: true },
        value: { type: "JSONB", allowNull: false, defaultValue: queryInterface.sequelize.literal("'{}'::jsonb") },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
      },
      { transaction },
    );
    await queryInterface.addIndex("site_settings", ["key"], { unique: true, transaction });

    await queryInterface.createTable(
      "footer_columns",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        slug: { type: "VARCHAR(64)", allowNull: false, unique: true },
        titleFr: { type: "VARCHAR(120)", allowNull: false },
        titleEn: { type: "VARCHAR(120)", allowNull: false },
        position: { type: "INTEGER", allowNull: false, defaultValue: 0 },
        isActive: { type: "BOOLEAN", allowNull: false, defaultValue: true },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
      },
      { transaction },
    );
    await queryInterface.addIndex("footer_columns", ["position"], { transaction });
    await queryInterface.addIndex("footer_columns", ["isActive"], { transaction });

    await queryInterface.createTable(
      "footer_links",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        footerColumnId: {
          type: "UUID",
          allowNull: false,
          references: { model: "footer_columns", key: "id" },
          onDelete: "CASCADE",
        },
        labelFr: { type: "VARCHAR(120)", allowNull: false },
        labelEn: { type: "VARCHAR(120)", allowNull: false },
        href: { type: "VARCHAR(500)", allowNull: false },
        position: { type: "INTEGER", allowNull: false, defaultValue: 0 },
        isExternal: { type: "BOOLEAN", allowNull: false, defaultValue: false },
        isActive: { type: "BOOLEAN", allowNull: false, defaultValue: true },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
      },
      { transaction },
    );
    await queryInterface.addIndex("footer_links", ["footerColumnId"], { transaction });
    await queryInterface.addIndex("footer_links", ["position"], { transaction });
    await queryInterface.addIndex("footer_links", ["isActive"], { transaction });
    await queryInterface.addIndex("footer_links", ["footerColumnId", "position"], { transaction });

    await queryInterface.sequelize.query(
      `INSERT INTO site_settings (key, value) VALUES
      ('contact.phone','{"value":"+1-819-555-0123"}'::jsonb),
      ('contact.email','{"value":"contact@bluewave.ca"}'::jsonb),
      ('contact.addresses','{"items":[{"label":"Gatineau","line1":"Gatineau, QC"},{"label":"Ottawa","line1":"Ottawa, ON"}]}'::jsonb),
      ('footer.bottomText','{"fr":"Gatineau · Ottawa","en":"Gatineau · Ottawa"}'::jsonb)`,
      { transaction },
    );

    await queryInterface.sequelize.query(
      `INSERT INTO footer_columns (slug, "titleFr", "titleEn", position, "isActive") VALUES
      ('services','Services','Services',1,true),
      ('company','Entreprise','Company',2,true),
      ('contact','Contact','Contact',3,true)`,
      { transaction },
    );

    await queryInterface.sequelize.query(
      `INSERT INTO footer_links ("footerColumnId", "labelFr", "labelEn", href, position, "isExternal", "isActive")
      SELECT c.id,
        v."labelFr",
        v."labelEn",
        v.href,
        v.position,
        v."isExternal",
        v."isActive"
      FROM footer_columns c
      JOIN (
        VALUES
          ('services','Ouverture/Fermeture','Opening/Closing','/fr/services',1,false,true),
          ('services','Entretien piscine','Pool Maintenance','/fr/services',2,false,true),
          ('services','Homme à tout faire','Handyman','/fr/services',3,false,true),
          ('company','Soumission','Quote','/fr/soumission',1,false,true),
          ('company','Réservation','Booking','/fr/reservation',2,false,true),
          ('company','Avis clients','Reviews','/fr/avis',3,false,true),
          ('contact','Appeler','Call','tel:+18195550123',1,true,true),
          ('contact','Écrire','Email','mailto:contact@bluewave.ca',2,true,true)
      ) AS v(slug, "labelFr", "labelEn", href, position, "isExternal", "isActive")
      ON v.slug = c.slug`,
      { transaction },
    );
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("footer_links", { transaction });
    await queryInterface.dropTable("footer_columns", { transaction });
    await queryInterface.dropTable("site_settings", { transaction });
  });
}

