require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const axios = require('axios');

const app = express();

const OMDB_API_KEY = process.env.OMDB_API_KEY;
const ONE_DAY = 24 * 60 * 60 * 1000;
const cache = {};

app.use(morgan('dev'));

app.get('/', (req, res) => {
  const { i, t } = req.query;

  let cacheKey;
  if (i) cacheKey = `i=${i}`;
  else if (t) cacheKey = `t=${t}`;
  else return res.status(400).json({ Error: 'Need ?i= or ?t=' });

  const cached = cache[cacheKey];
  if (cached && (Date.now() - cached.timestamp < ONE_DAY)) {
    console.log('CACHE HIT:', cacheKey);
    return res.json(cached.data);
  }

  let url = `http://www.omdbapi.com/?apikey=${OMDB_API_KEY}`;
  if (i) url += `&i=${i}`;
  else url += `&t=${encodeURIComponent(t)}`;

  axios.get(url)
    .then(response => {
      cache[cacheKey] = {
        data: response.data,
        timestamp: Date.now()
      };
      console.log('FETCHED:', cacheKey);
      res.json(response.data);
    })
    .catch(err => {
      console.log('ERROR:', err.message);
      res.status(500).json({ Error: 'Failed to fetch' });
    });
});

module.exports = app;