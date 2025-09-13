import prisma from '../prisma/prismaClient.js';
import jwt from 'jsonwebtoken';

export const loginService = async (username, password) => {
    const customer = await prisma.customer.findUnique({
        where: { username }
    });

    if (!customer) {
        throw new Error('Invalid username or password');
    }

    if (customer.password !== password) {
        throw new Error('Invalid username or password');
    }

    const token = jwt.sign(
        { customerId: customer.id, username: customer.username },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
    );

    return {
        message: 'Login successful',
        token,
        customer: {
            id: customer.id,
            full_name: customer.full_name,
            email: customer.email,
            balance: customer.balance
        }
    };
};
