import AirQuality from '../models/AirQuality.js';

// @desc    Get all air quality records
// @route   GET /api/air-quality
// @access  Public
export const getAirQualityData = async (req, res) => {
    try {
        const data = await AirQuality.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, count: data.length, data });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// @desc    Add new air quality record
// @route   POST /api/air-quality
// @access  Public
export const addAirQualityData = async (req, res) => {
    try {
        const { temperature, humidity, pm25, pm10, predictedClassIndex, aqiCategory } = req.body;

        const newData = await AirQuality.create({
            temperature,
            humidity,
            pm25,
            pm10,
            predictedClassIndex,
            aqiCategory
        });

        res.status(201).json({ success: true, data: newData });
    } catch (error) {
        res.status(400).json({ success: false, message: 'Invalid data', error: error.message });
    }
};

// @desc    Get latest air quality record
// @route   GET /api/air-quality/latest
// @access  Public
export const getLatestAirQuality = async (req, res) => {
    try {
        const latestData = await AirQuality.findOne().sort({ createdAt: -1 });
        
        if (!latestData) {
            return res.status(404).json({ success: false, message: 'No data found' });
        }
        
        res.status(200).json({ success: true, data: latestData });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// @desc    Get air quality history (supports limit query param)
// @route   GET /api/air-quality/history
// @access  Public
export const getAirQualityHistory = async (req, res) => {
    try {
        const limit = req.query.limit ? parseInt(req.query.limit) : 0; // 0 returns all
        const data = await AirQuality.find().sort({ createdAt: -1 }).limit(limit);
        res.status(200).json({ success: true, count: data.length, data });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};

// @desc    Delete air quality record
// @route   DELETE /api/air-quality/:id
// @access  Public
export const deleteAirQualityData = async (req, res) => {
    try {
        const data = await AirQuality.findById(req.params.id);
        
        if (!data) {
            return res.status(404).json({ success: false, message: 'No data found' });
        }
        
        await data.deleteOne();
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server Error', error: error.message });
    }
};
