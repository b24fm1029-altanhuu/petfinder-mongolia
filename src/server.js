require('dotenv').config({ quiet: true });
const app = require('./app');

const port = process.env.PORT || 3000;

app.listen(port, (err) => {
  if (err) throw err;
  console.log(`PetFinder API is running on http://localhost:${port}`);
});
