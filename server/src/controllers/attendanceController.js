import asyncHandler from 'express-async-handler';
import Attendance from '../models/Attendance.js';
import User from '../models/User.js';

// POST /api/attendance/mark  (faculty/admin)
export const markAttendance = asyncHandler(async (req, res) => {
    const { subject, date, lectureId, records, room, notes } = req.body;
    // records: [{ studentId, status: "Present"|"Absent" }, ...]

    if (!subject || !records?.length) {
        res.status(400);
        throw new Error('subject and records are required');
    }

    const lectureDate = date ? new Date(date) : new Date();

    const ops = records.map((r) => ({
        updateOne: {
            filter: {
                student: r.studentId,
                subject,
                date: new Date(lectureDate.toDateString()), // normalize to date only
                lectureId: lectureId || null
            },
            update: {
                $set: {
                    status: r.status,
                    markedBy: req.user._id,
                    meta: { room, notes }
                }
            },
            upsert: true
        }
    }));

    await Attendance.bulkWrite(ops);
    res.json({ success: true, updated: records.length });
});

// GET /api/attendance/student/:id?subject=&from=&to=
export const getStudentAttendance = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { subject, from, to } = req.query;

    if (req.user.role !== 'admin' && req.user._id.toString() !== id && req.user.role !== 'faculty') {
        res.status(403);
        throw new Error('Forbidden');
    }

    const filter = { student: id };
    if (subject) filter.subject = subject;
    if (from || to) {
        filter.date = {};
        if (from) filter.date.$gte = new Date(from);
        if (to) filter.date.$lte = new Date(to);
    }

    const items = await Attendance.find(filter).sort({ date: 1 });
    res.json({ items });
});

// GET /api/attendance/summary/student/:id
export const getStudentSummary = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const pipeline = [
        { $match: { student: new (await import('mongoose')).default.Types.ObjectId(id) } },
        {
            $group: {
                _id: '$subject',
                total: { $sum: 1 },
                present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
                absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } }
            }
        },
        { $project: { subject: '$_id', _id: 0, total: 1, present: 1, absent: 1, percent: { $multiply: [{ $divide: ['$present', '$total'] }, 100] } } },
        { $sort: { subject: 1 } }
    ];

    const summary = await Attendance.aggregate(pipeline);
    res.json({ summary });
});

// GET /api/attendance/summary/subject?subject=CS101&from=&to=
export const getSubjectSummary = asyncHandler(async (req, res) => {
    const { subject, from, to } = req.query;
    if (!subject) {
        res.status(400);
        throw new Error('subject is required');
    }
    const match = { subject };
    if (from || to) {
        match.date = {};
        if (from) match.date.$gte = new Date(from);
        if (to) match.date.$lte = new Date(to);
    }

    const pipeline = [
        { $match: match },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 }
            }
        }
    ];

    const data = await Attendance.aggregate(pipeline);

    // Convert to friendly structure
    const present = data.find((d) => d._id === 'Present')?.count || 0;
    const absent = data.find((d) => d._id === 'Absent')?.count || 0;
    const total = present + absent;

    res.json({
        subject,
        total,
        present,
        absent,
        percent: total ? (present / total) * 100 : 0
    });
});

// GET /api/attendance/defaulters?subject=CS101&threshold=75
export const getDefaulters = asyncHandler(async (req, res) => {
    const { subject, threshold = 75 } = req.query;
    if (!subject) {
        res.status(400);
        throw new Error('subject is required');
    }

    const pipeline = [
        { $match: { subject } },
        {
            $group: {
                _id: '$student',
                total: { $sum: 1 },
                present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } }
            }
        },
        {
            $project: {
                student: '$_id',
                _id: 0,
                total: 1,
                present: 1,
                percent: { $multiply: [{ $divide: ['$present', '$total'] }, 100] }
            }
        },
        { $match: { percent: { $lt: Number(threshold) } } }
    ];

    const list = await Attendance.aggregate(pipeline);
    const populated = await User.populate(list, { path: 'student', select: 'name email rollNo department' });

    res.json({ threshold: Number(threshold), defaulters: populated });
});
