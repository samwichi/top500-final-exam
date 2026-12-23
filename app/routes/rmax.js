// Requirement 1: ordered sum of Rmax in different segments and in different lists
const express = require('express');
const db = require('../db');
const getLists = require('../lists');

const router = express.Router();

// The page with the form
router.get('/', async (req, res) => {
    const lists = await getLists();
    const [segments] = await db.query('SELECT * FROM segment ORDER BY segment_name');
    res.render('rmax/page', { title: 'Sum of Rmax', lists: lists, segments: segments });
});

// The table. HTMX asks for it when the form changes. The value 0 means "all".
router.get('/results', async (req, res) => {
    const list = req.query.list || 0;
    const segment = req.query.segment || 0;

    // When two sums are equal, the newest list is first
    let order = 'total DESC, list_year DESC, list_month DESC, segment_name';
    if (req.query.order === 'list') {
        order = 'list_year DESC, list_month DESC, total DESC, segment_name';
    }

    const [rows] = await db.query(
        `SELECT top500_list.list_year, top500_list.list_month, segment.segment_name,
                COUNT(*) AS computers, SUM(ranking.rmax_gflops) AS total
         FROM ranking
         JOIN top500_list ON top500_list.list_id = ranking.list_id
         JOIN site_listing ON site_listing.list_id = ranking.list_id AND site_listing.site_id = ranking.site_id
         JOIN segment ON segment.segment_id = site_listing.segment_id
         WHERE (? = 0 OR ranking.list_id = ?) AND (? = 0 OR segment.segment_id = ?)
         GROUP BY list_year, list_month, segment_name
         ORDER BY ` + order,
        [list, list, segment, segment]
    );
    res.render('rmax/results', { layout: false, rows: rows });
});

module.exports = router;
