// src/server.js
import dotenv from 'dotenv';
dotenv.config(); // must run before we read process.env below

import express from 'express';
import http from 'http';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

// Import route modules and middleware (these should NOT try to connect to DB during import)
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

// --- DB connect function (in-file so dotenv is already applied) ---
const connectDB = async () => {
    const uri = process.env.MONGO_URI;
    if (!uri) {
        console.error('❌ MONGO_URI not provided in .env');
        process.exit(1);
    }

    try {
        const conn = await mongoose.connect(uri, {
            // recommended mongoose options are default in v6+, keep minimal
            // you can add useNewUrlParser/useUnifiedTopology if desired
        });
        console.log(`MongoDB connected: `);
    } catch (err) {
        console.error('Mongo connection error:', err.message);
        process.exit(1);
    }
};

// --- Express app setup (all in one file) ---
const app = express();

// middlewares
app.use(helmet());
app.use(
    cors({
        origin: process.env.CLIENT_ORIGIN?.split(',') || '*',
        credentials: true
    })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

// health
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// mount routes (these route files should export routers)
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/attendance', attendanceRoutes);

// 404 + error handler
app.use(notFound);
app.use(errorHandler);

// --- start server after DB connect ---
const PORT = process.env.PORT || 5000;

const start = async () => {
    try {
       

        await connectDB();

        const server = http.createServer(app);
        server.listen(PORT, () => {
            console.log(`✅ Server running on http://localhost:${PORT}`);
        });

        // optional: handle graceful shutdown
        process.on('SIGINT', async () => {
            console.log('SIGINT received, closing server...');
            await mongoose.disconnect();
            server.close(() => process.exit(0));
        });
    } catch (err) {
        console.error('Startup error:', err);
        process.exit(1);
    }
};

start();
