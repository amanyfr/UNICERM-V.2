import { buatApp } from './app.js';
import { config } from './config.js';
import { mulaiJobs } from './jobs/index.js';

const app = buatApp();
app.listen(config.port, () => {
  console.log(`UNICeRM API berjalan di http://localhost:${config.port}`);
  mulaiJobs();
});
