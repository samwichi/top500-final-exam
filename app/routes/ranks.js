// Requirement 5: supercomputers of one list with a rank between a minimum and a maximum
const express = require('express');
const db = require('../db');
const getLists = require('../lists');

const router = express.Router();

router.get('/', async (req, res) => {
    const lists = await getLists();
    res.render('ranks/page', { title: 'Search by rank', lists: lists });
});

router.get('/results', async (req, res) => {
    const min = Number(req.query.min);
    const max = Number(req.query.max);

    // Check the numbers before the search
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max > 500) {
        return res.send('<p class="message">The rank must be a number from 1 to 500.</p>');
    }
    if (min > max) {
        return res.send('<p class="message">The minimum cannot be higher than the maximum.</p>');
    }

    const [rows] = await db.query(
        `SELECT ranking.*, computer_model.model_name, manufacturer.manufacturer_name,
                site_listing.site_name, segment.segment_name, country.country_name
         FROM ranking
         JOIN computer_model ON computer_model.model_id = ranking.model_id
         JOIN manufacturer ON manufacturer.manufacturer_id = ranking.manufacturer_id
         JOIN site_listing ON site_listing.list_id = ranking.list_id AND site_listing.site_id = ranking.site_id
         JOIN segment ON segment.segment_id = site_listing.segment_id
         JOIN site ON site.site_id = ranking.site_id
         JOIN country ON country.country_id = site.country_id
         WHERE ranking.list_id = ? AND ranking.rank_no BETWEEN ? AND ?
         ORDER BY ranking.rank_no`,
        [req.query.list, min, max]
    );
    res.render('ranks/results', { layout: false, rows: rows });
});

module.exports = router;
