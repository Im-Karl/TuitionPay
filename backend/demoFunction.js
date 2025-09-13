// POST /login
app.post('/login', async (req, res) => {
    const { username, password } = req.body;

    // Tìm người dùng theo username
    const user = await prisma.user.findUnique({
        where: { username },
    });

    if (!user) {
        return res.status(400).json({ message: 'User not found' });
    }

    // Kiểm tra mật khẩu
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        return res.status(400).json({ message: 'Invalid password' });
    }

    // Tạo JWT Token
    const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '1h' });

    res.json({ token });
});


// GET /student/:mssv
app.get('/student/:mssv', async (req, res) => {
    const { mssv } = req.params;

    // Tìm sinh viên theo mã số sinh viên
    const student = await prisma.student.findUnique({
        where: { mssv },
        select: {
            name: true,
            tuitionFee: true,
        },
    });

    if (!student) {
        return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
});


// POST /transaction/initiate
app.post('/transaction/initiate', async (req, res) => {
    const { userId, amount } = req.body;

    // Kiểm tra số dư tài khoản
    const balance = await prisma.user.findUnique({
        where: { id: userId },
        select: { balance: true },
    });

    if (balance.balance < amount) {
        return res.status(400).json({ message: 'Insufficient balance' });
    }

    // Tạo giao dịch
    const transaction = await prisma.transaction.create({
        data: {
            userId,
            amount,
            status: 'pending',
        },
    });

    res.json({ message: 'Transaction initiated', transactionId: transaction.id });
});
// POST /transaction/confirm
app.post('/transaction/confirm', async (req, res) => {
    const { transactionId, otp } = req.body;

    // Kiểm tra giao dịch
    const transaction = await prisma.transaction.findUnique({
        where: { id: transactionId },
    });

    if (!transaction) {
        return res.status(404).json({ message: 'Transaction not found' });
    }

    // Xác thực OTP (Giả sử OTP là một chuỗi có sẵn hoặc được gửi qua email/SMS)
    if (otp !== '123456') { // Ở đây bạn có thể thay đổi để dùng một phương thức gửi OTP thực tế
        return res.status(400).json({ message: 'Invalid OTP' });
    }

    // Cập nhật trạng thái giao dịch
    await prisma.transaction.update({
        where: { id: transactionId },
        data: { status: 'confirmed' },
    });

    res.json({ message: 'Transaction confirmed' });
});
// GET /transaction/history
app.get('/transaction/history', async (req, res) => {
    const { userId } = req.query;

    // Lấy lịch sử giao dịch của người dùng
    const transactions = await prisma.transaction.findMany({
        where: { userId },
    });

    res.json(transactions);
});
// GET /balance
app.get('/balance', async (req, res) => {
    const { userId } = req.query;

    // Lấy số dư tài khoản
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { balance: true },
    });

    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }

    res.json({ balance: user.balance });
});


const newTransaction = await prisma.transaction.create({
    data: {
        user_id: 1,
        mssv: '12345',
        amount: 100.00,
    },
});


// không hề chạy, chỉ dùng để tham khảo nhanh phương thức chạy với prisma chuẩn


// Đảm bảo rằng người dùng không đang xử lý giao dịch trước khi bắt đầu
const lock = await prisma.transactionLock.findFirst({
  where: {
    receiver_mssv: studentMssv,
    released_at: null,  // Kiểm tra xem giao dịch có bị khóa hay không
  },
});

if (lock) {
  throw new Error('Đang có giao dịch với người nhận này.');
}

// Tiến hành tạo giao dịch
await prisma.transactionLock.create({
  data: {
    receiver_mssv: studentMssv,
    user_id: userId,
  },
});

await prisma.transactionLock.update({
  where: { id: lock.id },
  data: { released_at: new Date() },
})
//  cái vừa rồi dùng để khoá giao dịch để tránh xung đột trong 1 tài khoản giao dịch đồng thời 2 lần

// Giải pháp 2: Session hoặc Token

// Một cách khác để giải quyết vấn đề này là sử dụng session hoặc token. Khi một tài khoản đang thực hiện giao dịch, bạn có thể lưu trữ một session (hoặc một mã token) trên server và yêu cầu người dùng phải cung cấp mã này trước khi thực hiện giao dịch khác.

// Ví dụ, bạn có thể lưu trữ một session ID trong cơ sở dữ liệu hoặc Redis, và khi một tài khoản bắt đầu giao dịch, hệ thống sẽ tạo một session ID đặc biệt cho giao dịch đó. Tất cả các yêu cầu khác từ tài khoản này trên thiết bị khác sẽ cần phải cung cấp session ID hợp lệ.


// Giải pháp cho việc thực hiện nhiều giao dịch cùng lúc 
const result = await prisma.$transaction([
    prisma.payment.create({
        data: {
            sender_account_id: accountId1,
            receiver_account_id: receiverId,
            amount: amount1,
            transaction_status: 'processing',
        },
    }),
    prisma.payment.create({
        data: {
            sender_account_id: accountId2,
            receiver_account_id: receiverId,
            amount: amount2,
            transaction_status: 'processing',
        },
    }),
    // Các giao dịch khác
]);


// Để đảm bảo tính toàn vẹn, bạn có thể kiểm tra trạng thái của các giao dịch trước khi thực hiện. 
// Trước khi bắt đầu một giao dịch mới, hệ thống sẽ kiểm tra xem có bất kỳ giao dịch nào khác đang bị treo, 
// hoặc có một giao dịch nào đó đang thực hiện với cùng một tài khoản hoặc người nhận.

const ongoingTransaction = await prisma.transaction.findFirst({
  where: {
    user_id: userId,
    is_processing: true,
  },
});

if (ongoingTransaction) {
  throw new Error('Đang có giao dịch đang xử lý cho người nhận này.');
}