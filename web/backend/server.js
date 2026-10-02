import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import airQualityRoutes from "./routes/airQualityRoutes.js";
dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/air-quality", airQualityRoutes);

app.get("/", (req, res) => {
    res.send("Backend running 🚀");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});



await mongoose.connect(process.env.URL)
    .then(() => {
        console.log('✅ MongoDB Atlas connected successfully');
    })
    .catch((err) => {
        console.error('❌ MongoDB connection error:', err.message);
        process.exit(1);
    });


