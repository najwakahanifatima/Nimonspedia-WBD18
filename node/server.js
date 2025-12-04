import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import adminController from './controller/adminController.js'; 

const app = new Hono();

app.route('/api/node', adminController);

const port = 3000;
console.log(`Server running on port ${port}`);
export default {
  port,
  fetch: app.fetch,
};

serve({
  fetch: app.fetch,
  port,
});