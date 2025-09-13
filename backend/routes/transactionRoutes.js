import express from 'express';
const transactionRoutes = express.Router();
import { transferTuition } from '../controllers/transactionsController.js';


transactionRoutes.post('/transaction', transferTuition)

// import { initiateTransaction, verifyTransaction } from ('../controllers/transactionsController.');

// Route khởi tạo giao dịch
// router.post('/initiate', initiateTransaction);

// Route xác nhận giao dịch
// router.post('/verify', verifyTransaction);

export default transactionRoutes;