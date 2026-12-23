// Requirement 4: total cores of each segment in one country and one list
const express = require('express');
const db = require('../db');
const getLists = require('../lists');

const router = express.Router();

router.get('/', async (req, res) => {
    const lists = await getLists();
    const [countries] = await db.query('SELECT * FROM country ORDER BY country_name');
    res.render('cores/page', { title: 'Cores by segment', lists: lists, countries: countries });
});

router.get('/results', async (req, res) => {
    const [rows] = await db.query(
        `SELECT segment.segment_name, COUNT(*) AS computers, SUM(ranking.total_cores) AS cores
         FROM ranking
         JOIN site_listing ON site_listing.list_id = ranking.list_id AND site_listing.site_id = ranking.site_id
         JOIN segment ON segment.segment_id = site_listing.segment_id
         JOIN site ON site.site_id = ranking.site_id
         WHERE site.country_id = ? AND ranking.list_id = ?
         GROUP BY segment_name
         ORDER BY cores DESC, segment_name`,
        [req.query.country, req.query.list]
    );
    res.render('cores/results', { layout: false, rows: rows });
});

module.exports = router;
