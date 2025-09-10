import jwt from 'jsonwebtoken';
import asyncHandler from 'express-async-handler';
import User from '../models/User.js';

export const protect = asyncHandler(async (req, res, next) => {
    let token;

    // Prefer Authorization Bearer, fallback to cookie "jwt"
    if (req.headers.authorization?.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies?.jwt) {
        token = req.cookies.jwt;
    }

    if (!token) {
        res.status(401);
        throw new Error('Not authorized, token missing');
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');
        if (!user) {
            res.status(401);
            throw new Error('User not found for token');
        }
        req.user = user;
        next();
    } catch (err) {
        res.status(401);
        throw new Error('Not authorized, token invalid');
    }
});

export const authorize =
    (...roles) =>
        (req, res, next) => {
            if (!req.user || !roles.includes(req.user.role)) {
                res.status(403);
                throw new Error('Forbidden: insufficient role');
            }
            next();
        };
