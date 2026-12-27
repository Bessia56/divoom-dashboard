exports.up = function (knex) {
  return knex.schema
    .createTable('layouts', (table) => {
      table.string('id').primary();
      table.text('background_url').notNullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
    })
    .createTable('layout_elements', (table) => {
      table.increments('id');
      table
        .string('layout_id')
        .notNullable()
        .references('id')
        .inTable('layouts')
        .onDelete('CASCADE');
      table.string('key').notNullable();
      table.string('type').notNullable();
      table.text('options').notNullable();
      table.unique(['layout_id', 'key']);
    });
};

exports.down = function (knex) {
  return knex.schema
    .dropTableIfExists('layout_elements')
    .dropTableIfExists('layouts');
};
