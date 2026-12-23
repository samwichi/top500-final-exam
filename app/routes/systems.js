// Extra feature 1: search a supercomputer and see its history in all the lists
const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/', (req, res) => {
    res.render('systems/page', { title: 'History of a supercomputer' });
});

// Search by the name of the computer or the site. Show only the first 50.
router.get('/results', async (req, res) => {
    const text = '%' + (req.query.text || '') + '%';
    const [rows] = await db.query(
        `SELECT ranking.system_id, MIN(ranking.rank_no) AS best_rank, COUNT(*) AS lists,
                MAX(computer_model.model_name) AS model_name, MAX(site_listing.site_name) AS site_name
         FROM ranking
         JOIN computer_model ON computer_model.model_id = ranking.model_id
         JOIN site_listing ON site_listing.list_id = ranking.list_id AND site_listing.site_id = ranking.site_id
         WHERE computer_model.model_name LIKE ? OR site_listing.site_name LIKE ?
         GROUP BY ranking.system_id
         ORDER BY best_rank, ranking.system_id
         LIMIT 50`,
        [text, text]
    );
    res.render('systems/results', { layout: false, rows: rows });
});

// The history of one supercomputer
router.get('/:id', async (req, res) => {
    const [rows] = await db.query(
        `SELECT ranking.*, top500_list.list_year, top500_list.list_month, computer_model.model_name,
                manufacturer.manufacturer_name, site_listing.site_name, segment.segment_name
         FROM ranking
         JOIN top500_list ON top500_list.list_id = ranking.list_id
         JOIN computer_model ON computer_model.model_id = ranking.model_id
         JOIN manufacturer ON manufacturer.manufacturer_id = ranking.manufacturer_id
         JOIN site_listing ON site_listing.list_id = ranking.list_id AND site_listing.site_id = ranking.site_id
         JOIN segment ON segment.segment_id = site_listing.segment_id
         WHERE ranking.system_id = ?
         ORDER BY list_year, list_month`,
        [req.params.id]
    );
    res.render('systems/history', { title: 'History of a supercomputer', rows: rows });
});

module.exports = router;
