// Extra feature 2: countries of one list, ordered by number of supercomputers or by Rmax
const express = require('express');
const db = require('../db');
const getLists = require('../lists');

const router = express.Router();

router.get('/', async (req, res) => {
    const lists = await getLists();
    res.render('countries/page', { title: 'Top countries', lists: lists });
});

router.get('/results', async (req, res) => {
    let order = 'computers DESC, total DESC, country_name';
    if (req.query.order === 'rmax') {
        order = 'total DESC, country_name';
    }

    const [rows] = await db.query(
        `SELECT country.country_name, COUNT(*) AS computers,
                SUM(ranking.total_cores) AS cores, SUM(ranking.rmax_gflops) AS total
         FROM ranking
         JOIN site ON site.site_id = ranking.site_id
         JOIN country ON country.country_id = site.country_id
         WHERE ranking.list_id = ?
         GROUP BY country_name
         ORDER BY ` + order,
        [req.query.list]
    );
    res.render('countries/results', { layout: false, rows: rows });
});

module.exports = router;
