import express from 'express';
import { policyRouter } from './modules/policy/policy.controller.js';

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.use('/api/policies', policyRouter);

app.get('/', (req, res) => {
  res.send('API is running');
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});