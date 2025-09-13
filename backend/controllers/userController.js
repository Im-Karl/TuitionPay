import { lookUpInfo } from "../services/userService.js";

export const findMore = async(req,res) => {
    try {
        const {mssv} = req.body;
        const student = await lookUpInfo(mssv);
        return res.status(200).json(student);
    } catch (error) {
        return res.status(401).json({message: error.message|| 'Student not found'})
    }
}


