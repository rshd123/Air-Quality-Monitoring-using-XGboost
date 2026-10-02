import React, { useState, useEffect } from 'react';
import { getAirQualityHistory, deleteAirQualityRecord } from '../services/api';
import { Cloud, ThermometerSun, Droplets, Wind, AlertTriangle, Calendar, RefreshCw, Trash2 } from 'lucide-react';

function HistoryDashboard() {
  const [historyDocs, setHistoryDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getAirQualityHistory();
      if (result.success && result.data) {
        setHistoryDocs(result.data);
      } else {
        setError('No historical data found.');
      }
    } catch (err) {
      setError('Failed to fetch history from the server.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      const result = await deleteAirQualityRecord(id);
      if (result.success) {
        setHistoryDocs(currentDocs => currentDocs.filter(doc => doc._id !== id));
      } else {
        alert('Failed to delete record.');
      }
    } catch (error) {
      alert('Error deleting record.');
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const getAqiColor = (category) => {
    if (!category) return 'bg-gray-100 text-gray-800 border-gray-200';
    const lower = category.toLowerCase();
    if (lower.includes('good') || lower.includes('green')) return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (lower.includes('moderate') || lower.includes('yellow')) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (lower.includes('unhealthy for sensitive') || lower.includes('orange')) return 'bg-orange-100 text-orange-800 border-orange-200';
    if (lower.includes('unhealthy') || lower.includes('red')) return 'bg-red-100 text-red-800 border-red-200';
    if (lower.includes('very unhealthy') || lower.includes('purple')) return 'bg-purple-100 text-purple-800 border-purple-200';
    if (lower.includes('hazardous') || lower.includes('maroon')) return 'bg-rose-100 text-rose-800 border-rose-200';
    return 'bg-blue-100 text-blue-800 border-blue-200';
  };

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    const dateFormatted = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'Asia/Kolkata',
    }).format(date);
    const timeString = new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Asia/Kolkata',
    }).format(date);
    const timeFormatted = `${timeString} IST`;
    return { dateFormatted, timeFormatted };
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
        <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <Calendar className="text-indigo-500" size={24} />
          Historical Records
        </h3>
        <button 
          onClick={fetchHistory}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 transition-colors rounded-lg text-sm font-medium disabled:opacity-50 shadow-sm"
        >
          <RefreshCw size={14} className={loading ? "animate-spin text-indigo-500" : "text-indigo-500"} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="p-0">
        {error ? (
          <div className="p-8 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4 text-red-500">
              <AlertTriangle size={32} />
            </div>
            <p className="text-gray-500">{error}</p>
          </div>
        ) : loading && historyDocs.length === 0 ? (
          <div className="p-12 text-center text-gray-500 flex flex-col items-center">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
            Loading historical data...
          </div>
        ) : historyDocs.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            No historical data available yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-gray-50/50 text-gray-500 font-medium border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 rounded-tl-lg">Date</th>
                  <th className="px-6 py-4">Time</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">
                    <div className="flex items-center gap-1.5"><Cloud size={14} /> PM2.5</div>
                  </th>
                  <th className="px-6 py-4">
                    <div className="flex items-center gap-1.5"><Wind size={14} /> PM10</div>
                  </th>
                  <th className="px-6 py-4">
                    <div className="flex items-center gap-1.5"><ThermometerSun size={14} /> Temp</div>
                  </th>
                  <th className="px-6 py-4">
                    <div className="flex items-center gap-1.5"><Droplets size={14} /> Humidity</div>
                  </th>
                  <th className="px-6 py-4 rounded-tr-lg w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {historyDocs.map((doc, idx) => {
                  const { dateFormatted, timeFormatted } = formatDateTime(doc.createdAt);
                  return (
                  <tr key={doc._id || idx} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-6 py-4 text-gray-900 font-medium">
                      {dateFormatted}
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-sm">
                      {timeFormatted}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getAqiColor(doc.aqiCategory)}`}>
                        {doc.aqiCategory || 'Unknown'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600 font-medium">
                      {doc.pm25 !== undefined ? doc.pm25 : '--'} <span className="text-gray-400 text-xs font-normal">µg/m³</span>
                    </td>
                    <td className="px-6 py-4 text-gray-600 font-medium">
                      {doc.pm10 !== undefined ? doc.pm10 : '--'} <span className="text-gray-400 text-xs font-normal">µg/m³</span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {doc.temperature !== undefined ? `${doc.temperature}°C` : '--'}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {doc.humidity !== undefined ? `${doc.humidity}%` : '--'}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button 
                        onClick={() => handleDelete(doc._id)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                        title="Delete Record"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                )})}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default HistoryDashboard;
