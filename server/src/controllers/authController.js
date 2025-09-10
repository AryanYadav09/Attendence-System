import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

// POST /api/auth/register  (Admin creates users OR open signup for students)
export const register = asyncHandler(async (req, res) => {
    const { name, email, password, role = 'student', department, rollNo, subjects = [] } = req.body;

    const exists = await User.findOne({ email });
    if (exists) {
        res.status(400);
        throw new Error('Email already registered');
    }

    // Only admin can create faculty/admin
    if (['faculty', 'admin'].includes(role) && req.user?.role !== 'admin') {
        res.status(403);
        throw new Error('Only admin can create faculty/admin accounts');
    }

    const user = await User.create({ name, email, password, role, department, rollNo, subjects });
    const token = generateToken(user._id);

    res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        rollNo: user.rollNo,
        subjects: user.subjects,
        token
    });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
        res.status(401);
        throw new Error('Invalid email or password');
    }

    const token = generateToken(user._id);
    res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        rollNo: user.rollNo,
        subjects: user.subjects,
        token
    });
});

// GET /api/auth/me
export const me = asyncHandler(async (req, res) => {
    res.json(req.user);
});
