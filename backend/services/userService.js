import prisma from "../prisma/prismaClient.js";


export const lookUpInfo = async (mssv) => {
    const student = await prisma.student.findUnique({
        where: { mssv }
    });

    if (!student) {
        throw new Error('Invalid student')
    }

    return {
        message: 'Find successful',
        student: {
            mssv: student.mssv,
            full_name: student.full_name,
            tuition_total: student.tuition_total,
            status: student.status
        }
    };
};