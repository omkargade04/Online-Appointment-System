const jwt = require("jsonwebtoken");
const User = require("../models/userModel");

module.exports = async(req, res, next) => {
    try {
        const token = req.headers["authorization"].split(" ")[1];
        jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
            if (err) {
                console.log(err);
                return res.status(401).send({
                    message: "Auth failed",
                    success: false,
                });
            } else {
                const user = await User.findById(decoded.id);
                
                if (!user) {
                    return res.status(401).send({
                        message: "User not found",
                        success: false,
                    });
                }
                
                if (!user.isAdmin) {
                    return res.status(403).send({
                        message: "Access denied. Admin privileges required",
                        success: false,
                    });
                }
                
                req.body.userId = decoded.id;
                next();
            }
        });
    } catch (error) {
        return res.status(401).send({
            message: "Auth failed",
            success: false,
        });
    }
}
