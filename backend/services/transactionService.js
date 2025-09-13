import prisma from "../prisma/prismaClient.js";
import { createAndSendOTPService, verifiOtpForTransaction } from "./otpService.js";

export const transferTuitionService = async (customerId, mssv) => {
    let userId = parseInt(customerId, 10);
    const customer = await prisma.customer.findUnique({
        where: {
            id: userId,
        },
        select: {
            email: true,
            balance: true,
        }
    });

    if (!customer) {
        throw new Error('Customer not found');
    }

    const { email, balance } = customer;

    const student = await prisma.student.findUnique({
        where: {
            mssv: mssv,
        },
        select: {
            tuition_total: true,
            tuition_due: true,
        }
    });
    if (!student) {
        throw new Error('Student not found');
    }
    const { tuition_total, tuition_due } = student;

    // Kiểm tra xem sinh viên đã có giao dịch đang xử lý chưa
    const existingLock = await prisma.transactionLock.findFirst({
        where: {
            receiver_mssv: mssv,
            released_at: null,  // Nếu released_at là null, có nghĩa là giao dịch vẫn đang được khóa
        },
    });

    if (existingLock) {
        throw new Error('Đang có giao dịch với người nhận này.');
    }

    // Kiểm tra xem khách hàng có đang thực hiện giao dịch nào khác chưa
    const ongoingTransaction = await prisma.transaction.findFirst({
        where: {
            user_id: userId,
            is_processing: true,  // Nếu đang xử lý thì không cho phép tạo giao dịch mới
        },
    });

    if (ongoingTransaction) {
        throw new Error('Đang có giao dịch đang xử lý cho người dùng này.');
    }

    await prisma.transactionLock.create({
        data: {
            receiver_mssv: mssv,
            user_id: userId,
        },
    });


    const transaction = await prisma.transaction.create({
        data: {
            user_id: userId,
            mssv: mssv,
            amount: tuition_total,
            status: "PENDING",
            is_processing: true
        }
    });

    const otpResult = await createAndSendOTPService(transaction.id, customer.email);

    return {
        message: 'Get transaction successful',
        transaction,
        otp: otpResult.otp
    }
}


export const confirmTransfer = async (transactionId, otp) => {
    try {
        const otpVerification = await verifiOtpForTransaction(transactionId, otp);

        const transaction = await prisma.transaction.findUnique({
            where: { id: transactionId },
        });

        const customer = await prisma.customer.findUnique({
            where: { id: transaction.user_id }
        })

        if (customer.balance < transaction.amount) {
            throw new Error('Số dư tài khoản không đủ')
        }
        let newBalance = customer.balance - transaction.amount

        await prisma.customer.update({
            where: { id: customer.id },
            data: { balance: newBalance }
        });

        await prisma.transaction.update({
            where: { id: transaction.id },
            data: { is_processing: false, status: "COMPLETED" }
        })

        await prisma.student.update({
            where: { mssv: transaction.mssv },
            data: { tuition_due: tuition_total }
        })

        await prisma.transactionLock.update({
            where: { receiver_mssv: transaction.mssv, released_at: null },
            data: { released_at: new Date() },
        });

        const ledgerEntry = await prisma.ledger.create({
            data: {
                user_id: customer.id,
                delta: -transaction.amount,
                balance_after: customer.balance,
                type: 'TUITION_PAYMENT',
                ref_transaction: transaction.id,
            },
        });

        return { message: "Transaction completed successfully " }

    } catch (error) {
        return res.status(400).json({ message: error.message || 'An error occurred' });
    }
}
