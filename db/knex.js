const path = require('path');
const knex = require('knex');

const db = knex({
  client: 'sqlite3',
  connection: {
    filename: path.join(__dirname, 'divoom.sqlite3'),
  },
  useNullAsDefault: true,
  pool: {
    afterCreate: (connection, done) => {
      connection.run('PRAGMA foreign_keys = ON', done);
    },
  },
  migrations: {
    directory: path.join(__dirname, 'migrations'),
  },
});

module.exports = db;
