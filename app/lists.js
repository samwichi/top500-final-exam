const db = require('./db');

// Get all the lists for the "List" select. The newest list is first.
async function getLists() {
    const [lists] = await db.query('SELECT * FROM top500_list ORDER BY list_year DESC, list_month DESC');
    return lists;
}

module.exports = getLists;
