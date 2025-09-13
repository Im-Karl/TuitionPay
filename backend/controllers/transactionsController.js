// transactionController.js
import { transferTuitionService } from "../services/transactionService.js"

export const transferTuition = async (req, res) => {
  try {
    const { customerId, mssv } = req.body;
    const transaction = await transferTuitionService(customerId, mssv)
    return res.status(200).json({ transaction })
  } catch (error) {
    return res.status(401).json({ message: error.message || 'Unable to process the transaction' })
  }
}

// const { initiateTransactionService, verifyTransactionService } = require('../services/transactionService');

// const initiateTransaction = async (req, res) => {
//   try {
//     const transactionData = await initiateTransactionService(req.body);
//     res.status(200).json(transactionData);
//   } catch (error) {
//     res.status(500).json({ message: 'Có lỗi xảy ra', error });
//   }
// };

// const verifyTransaction = async (req, res) => {
//   try {
//     const verificationResult = await verifyTransactionService(req.body);
//     res.status(200).json(verificationResult);
//   } catch (error) {
//     res.status(500).json({ message: 'Có lỗi xảy ra', error });
//   }
// };

