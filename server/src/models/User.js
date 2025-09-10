import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const roles = ['student', 'faculty', 'admin'];

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: {
            type: String,
            required: true,
            lowercase: true,
            unique: true,
            index: true
        },
        password: { type: String, required: true, minlength: 6, select: false },
        role: { type: String, enum: roles, default: 'student', index: true },
        department: { type: String },
        rollNo: { type: String }, // student only (optional unique per college)
        // faculty extras
        subjects: [{ type: String }] // e.g. ["CS101", "MA102"]
    },
    { timestamps: true }
);

userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

userSchema.methods.matchPassword = async function (entered) {
    return bcrypt.compare(entered, this.password);
};

export default mongoose.model('User', userSchema);
export { roles };
