exports.up = function (knex) {
  return knex.schema.createTable('layout_schedules', (table) => {
    table.string('layout_id').primary();
    table
      .foreign('layout_id')
      .references('id')
      .inTable('layouts')
      .onDelete('CASCADE');
    table.text('background_urls').notNullable();
    table.integer('interval_minutes').notNullable();
    table.string('text_element_key').notNullable();
    table.boolean('enabled').notNullable().defaultTo(true);
    table.text('applied_background_url');
    table.text('applied_text');
    table.string('last_status');
    table.text('last_error');
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('layout_schedules');
};
