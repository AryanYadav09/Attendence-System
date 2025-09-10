import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
    {
        student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        subject: { type: String, required: true, index: true },   // e.g. "CS101"
        date: { type: Date, required: true, index: true },        // lecture date
        status: { type: String, enum: ['Present', 'Absent'], required: true },
        markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // faculty/admin
        lectureId: { type: String }, // optional to group multiple sessions in a day
        meta: {
            room: String,
            notes: String
        }
    },
    { timestamps: true }
);

// One student can have at most one record per subject per date per lecture
attendanceSchema.index({ student: 1, subject: 1, date: 1, lectureId: 1 }, { unique: true });

export default mongoose.model('Attendance', attendanceSchema);
