exports.up = async function (knex) {
  await knex.schema.dropTableIfExists('layout_schedules');

  await knex.schema.createTable('display_schedules', (table) => {
    table.integer('id').primary();
    table.text('slots').notNullable();
    table.integer('interval_minutes').notNullable();
    table.boolean('enabled').notNullable().defaultTo(true);
    table.string('applied_layout_id');
    table.text('applied_text');
    table.string('last_status');
    table.text('last_error');
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('display_schedules');
};
