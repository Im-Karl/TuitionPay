import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import router from './routes/router.js';
import { updateExpiresOTP } from './cron/cronForOTP.js';

dotenv.config();

const app = express();

app.use(express.json());
app.use(cors());

updateExpiresOTP();

app.use('/', router);
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port http://localhost:${PORT}`);
});
