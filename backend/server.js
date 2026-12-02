import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';

import routes from './modules/routes.js';
import { connectdb } from './database/db.js';

const app = express();
const port = 3000;

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/', routes);

app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// app.use((error, _req, res, _next) => {
//   console.error(error);
//   res.status(error.status || 500).json({
//     message: error.message || 'Internal server error',
//   });
// });

connectdb()
  .then(() => {
    app.listen(port, () => {
      console.log(`Server started on http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error('Database connection error:', error);
    process.exit(1);
  });