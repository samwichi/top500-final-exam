const express = require('express');
const { engine } = require('express-handlebars');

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
    position: index => index + 1
};

// Views with Handlebars
app.engine('hbs', engine({ extname: '.hbs', defaultLayout: 'main', helpers: helpers }));
app.set('view engine', 'hbs');
app.set('views', './views');

// CSS and HTMX
app.use(express.static('public'));
app.use(express.static('node_modules/htmx.org/dist'));

// Pages
app.get('/', (req, res) => {
    res.render('home', { title: 'TOP500 Supercomputers' });
});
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