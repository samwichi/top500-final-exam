// Requirement 3: countries of one region
const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
    const [regions] = await db.query('SELECT * FROM region ORDER BY region_name');
    res.render('regions/page', { title: 'Countries by region', regions: regions });
});

router.get('/results', async (req, res) => {
    const [rows] = await db.query(
        `SELECT country.country_name, continent.continent_name
         FROM country
         JOIN continent ON continent.continent_id = country.continent_id
         WHERE country.region_id = ?
         ORDER BY country_name`,
        [req.query.region]
    );
    res.render('regions/results', { layout: false, rows: rows });
});

module.exports = router;
