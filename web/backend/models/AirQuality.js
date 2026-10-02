import mongoose from 'mongoose';

const airQualitySchema = new mongoose.Schema({
  temperature: {
    type: Number,
    required: true,
  },
  humidity: {
    type: Number,
    required: true,
  },
  pm25: {
    type: Number,
    required: true,
  },
  pm10: {
    type: Number,
    required: true,
  },
  predictedClassIndex: {
    type: Number,
    required: true,
  },
  aqiCategory: {
    type: String,
    required: true,
    enum: ['Good', 'Moderate', 'Poor', 'Very Poor', 'Severe'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const AirQuality = mongoose.model('AirQuality', airQualitySchema);

export default AirQuality;
