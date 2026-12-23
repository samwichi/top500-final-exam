const express = require('express');
const { engine } = require('express-handlebars');
const db = require('./db');

const app = express();

// Functions to show the data in the pages
const helpers = {
    // 6 and 2018 -> June 2018
    listName: (month, year) => (month === 6 ? 'June ' : 'November ') + year,
    // 2282544 -> 2,282,544
    number: value => Number(value).toLocaleString('en-US'),
    // GFlop/s to PFlop/s, with 2 decimals
    petaflops: value => (value / 1000000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    // The first row is 0, so add 1
    position: index => index + 1,
    // Mark the page that is open in the menu
    active: (path, url) => (path.startsWith(url) ? 'active' : '')
};

// Views with Handlebars
app.engine('hbs', engine({ extname: '.hbs', defaultLayout: 'main', helpers: helpers }));
app.set('view engine', 'hbs');
app.set('views', './views');

// CSS and HTMX
app.use(express.static('public'));
app.use(express.static('node_modules/htmx.org/dist'));

// Save the address of the page for the menu
app.use((req, res, next) => {
    res.locals.path = req.path;
    next();
});

// Home: the 500 supercomputers of the newest list with their segment
app.get('/', async (req, res) => {
    const [computers] = await db.query(
        `SELECT ranking.rank_no, site_listing.site_name, segment.segment_name
         FROM ranking
         JOIN site_listing ON site_listing.list_id = ranking.list_id AND site_listing.site_id = ranking.site_id
         JOIN segment ON segment.segment_id = site_listing.segment_id
         WHERE ranking.list_id = (SELECT list_id FROM top500_list ORDER BY list_year DESC, list_month DESC LIMIT 1)
         ORDER BY ranking.rank_no`
    );
    const [segments] = await db.query('SELECT * FROM segment ORDER BY segment_name');
    res.render('home', { title: 'The 500 fastest supercomputers', computers: computers, segments: segments });
});

// The other pages
app.use('/rmax', require('./routes/rmax'));
app.use('/segments', require('./routes/segments'));
app.use('/regions', require('./routes/regions'));
app.use('/cores', require('./routes/cores'));
app.use('/ranks', require('./routes/ranks'));
app.use('/systems', require('./routes/systems'));
app.use('/countries', require('./routes/countries'));

// If there is an error, show it in the terminal and tell the user
app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).send('<p class="message">There was an error. Please try again.</p>');
});

app.listen(80, () => {
    console.log('Web server listening on port 80');
});
