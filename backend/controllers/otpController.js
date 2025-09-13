import { createAndSendOTPService } from "../services/otpService.js";

export const generateOTP = async(req,res) => {
    try {
        const {email} = req.body;
        const otp = await createAndSendOTPService(email);
        return res.status(200).json({otp})
    } catch (error) {
        return res.status(401).json({message: error.message || 'OTP cannot generated!'})
    }
}