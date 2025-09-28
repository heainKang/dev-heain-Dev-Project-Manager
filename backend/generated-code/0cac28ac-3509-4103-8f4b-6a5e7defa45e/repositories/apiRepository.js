const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Database connection
const dbPath = path.join(__dirname, '../../../database.sqlite');
const db = new sqlite3.Database(dbPath);

class ApiRepository {
  // Database operations for api
  static async findAll() {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM api', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }
  
  static async findById(id) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM api WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }
  
  static async create(data) {
    return new Promise((resolve, reject) => {
      const keys = Object.keys(data);
      const values = Object.values(data);
      const placeholders = keys.map(() => '?').join(', ');
      const sql = `INSERT INTO api (${keys.join(', ')}) VALUES (${placeholders})`;
      
      db.run(sql, values, function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, ...data });
      });
    });
  }
  
  static async update(id, data) {
    return new Promise((resolve, reject) => {
      const keys = Object.keys(data);
      const values = Object.values(data);
      const setClause = keys.map(key => `${key} = ?`).join(', ');
      const sql = `UPDATE api SET ${setClause} WHERE id = ?`;
      
      db.run(sql, [...values, id], function(err) {
        if (err) reject(err);
        else resolve({ id, ...data });
      });
    });
  }
  
  static async delete(id) {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM api WHERE id = ?', [id], function(err) {
        if (err) reject(err);
        else resolve({ deletedId: id, changes: this.changes });
      });
    });
  }
}

module.exports = ApiRepository;
