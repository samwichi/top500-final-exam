// Requirement 2: number of supercomputers in each segment of one list
const express = require('express');
const db = require('../db');
const getLists = require('../lists');

const router = express.Router();

router.get('/', async (req, res) => {
    const lists = await getLists();
    res.render('segments/page', { title: 'Supercomputers by segment', lists: lists });
});

router.get('/results', async (req, res) => {
    const [rows] = await db.query(
        `SELECT segment.segment_name, COUNT(*) AS computers
         FROM ranking
         JOIN site_listing ON site_listing.list_id = ranking.list_id AND site_listing.site_id = ranking.site_id
         JOIN segment ON segment.segment_id = site_listing.segment_id
         WHERE ranking.list_id = ?
         GROUP BY segment_name
         ORDER BY computers DESC, segment_name`,
        [req.query.list]
    );
    res.render('segments/results', { layout: false, rows: rows });
});

module.exports = router;
