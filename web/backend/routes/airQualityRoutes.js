import express from 'express';
import { 
    getAirQualityData, 
    addAirQualityData, 
    getLatestAirQuality,
    getAirQualityHistory,
    deleteAirQualityData
} from '../controllers/airQualityController.js';

const router = express.Router();

router.route('/')
    .get(getAirQualityData)
    .post(addAirQualityData);

router.route('/latest')
    .get(getLatestAirQuality);

router.route('/history')
    .get(getAirQualityHistory);

router.route('/:id')
    .delete(deleteAirQualityData);

export default router;
