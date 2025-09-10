import mongoose from 'mongoose';

const connectDB = async () => {
    const uri = process.env.MONGO_URI;
    if (!uri) {
        console.error('❌ MONGO_URI not provided in .env');
        process.exit(1);
    }
    try {
        const conn = await mongoose.connect(uri, {
            dbName: uri.includes('/') ? undefined : 'attendance_system'
        });
        console.log(`🗄️  MongoDB connected: ${conn.connection.host}`);
    } catch (err) {
        console.error('Mongo connection error:', err.message);
        process.exit(1);
    }
};

export default connectDB;
