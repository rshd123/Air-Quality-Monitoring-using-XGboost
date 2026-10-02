import axios from 'axios';

const API_URL = 'http://localhost:5000/api/air-quality';

export const getLatestAirQuality = async () => {
    try {
        const response = await axios.get(`${API_URL}/latest`);
        return response.data;
    } catch (error) {
        console.error("Error fetching latest air quality data:", error);
        throw error;
    }
};

export const getAirQualityHistory = async () => {
    try {
        const response = await axios.get(`${API_URL}/history`);
        return response.data;
    } catch (error) {
        console.error("Error fetching air quality history:", error);
        throw error;
    }
};

export const deleteAirQualityRecord = async (id) => {
    try {
        const response = await axios.delete(`${API_URL}/${id}`);
        return response.data;
    } catch (error) {
        console.error("Error deleting air quality record:", error);
        throw error;
    }
};
