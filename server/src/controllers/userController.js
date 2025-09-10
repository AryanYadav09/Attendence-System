import asyncHandler from 'express-async-handler';
import User from '../models/User.js';

// GET /api/users  (admin only, with filters & pagination)
export const listUsers = asyncHandler(async (req, res) => {
    const { role, q, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (q) filter.$or = [{ name: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }, { rollNo: new RegExp(q, 'i') }];

    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
        User.find(filter).select('-password').skip(skip).limit(Number(limit)).sort({ createdAt: -1 }),
        User.countDocuments(filter)
    ]);

    res.json({ items, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

// PATCH /api/users/:id  (admin or self update limited fields)
export const updateUser = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (req.user.role !== 'admin' && req.user._id.toString() !== id) {
        res.status(403);
        throw new Error('Forbidden');
    }

    const allowed = ['name', 'department', 'subjects', 'rollNo'];
    const update = {};
    for (const key of allowed) {
        if (req.body[key] !== undefined) update[key] = req.body[key];
    }

    const user = await User.findByIdAndUpdate(id, update, { new: true }).select('-password');
    if (!user) {
        res.status(404);
        throw new Error('User not found');
    }
    res.json(user);
});
