import { useState, useEffect } from 'react';
import { getLatestAirQuality } from './services/api';
import { Cloud, ThermometerSun, Droplets, Wind, AlertTriangle, Activity, RefreshCw } from 'lucide-react';
import HistoryDashboard from './components/HistoryDashboard';

function StatCard({ title, value, unit, icon: Icon, colorClass, highlightClass }) {
  return (
    <div className={`p-6 bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between transition-all duration-300 hover:shadow-md hover:-translate-y-1 ${highlightClass || ''}`}>
      <div>
        <h3 className="text-gray-500 font-medium text-sm mb-1">{title}</h3>
        <div className="flex items-baseline">
          <span className="text-3xl font-bold text-gray-800">{value !== null ? value : '-'}</span>
          {unit && <span className="ml-1 text-gray-500 text-sm">{unit}</span>}
        </div>
      </div>
      <div className={`p-4 rounded-full ${colorClass}`}>
        <Icon size={24} />
      </div>
    </div>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [currentView, setCurrentView] = useState('live');

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getLatestAirQuality();
      if (result.success && result.data) {
        setData(result.data);
        setLastUpdated(new Date(result.data.createdAt));
      } else {
        setError('No data found');
      }
    } catch (err) {
      setError('Failed to fetch data from the server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Refresh every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const getAqiColor = (category) => {
    if (!category) return 'bg-gray-100 text-gray-600 border-gray-200';
    const lower = category.toLowerCase();
    if (lower.includes('good') || lower.includes('green')) return 'bg-emerald-50 text-emerald-600 border-emerald-200';
    if (lower.includes('moderate') || lower.includes('yellow')) return 'bg-yellow-50 text-yellow-600 border-yellow-200';
    if (lower.includes('unhealthy for sensitive') || lower.includes('orange')) return 'bg-orange-50 text-orange-600 border-orange-200';
    if (lower.includes('unhealthy') || lower.includes('red')) return 'bg-red-50 text-red-600 border-red-200';
    if (lower.includes('very unhealthy') || lower.includes('purple')) return 'bg-purple-50 text-purple-600 border-purple-200';
    if (lower.includes('hazardous') || lower.includes('maroon')) return 'bg-rose-50 text-rose-800 border-rose-200';
    return 'bg-blue-50 text-blue-600 border-blue-200'; // Default fallback
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-12">
      {/* Header section with gradient */}
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white pb-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pt-10">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
                <Cloud size={28} className="text-white" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight">Air Quality <span className="text-indigo-200">Monitor</span></h1>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex bg-white/10 rounded-lg p-1 backdrop-blur-md border border-white/10">
                <button 
                  onClick={() => setCurrentView('live')} 
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${currentView === 'live' ? 'bg-white text-indigo-600 shadow-sm' : 'text-indigo-100 hover:text-white hover:bg-white/10'}`}
                >
                  Live
                </button>
                <button 
                  onClick={() => setCurrentView('history')} 
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${currentView === 'history' ? 'bg-white text-indigo-600 shadow-sm' : 'text-indigo-100 hover:text-white hover:bg-white/10'}`}
                >
                  History
                </button>
              </div>
              
              {currentView === 'live' && (
                <button 
                  onClick={fetchData}
                  disabled={loading}
                  className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 transition-colors rounded-lg backdrop-blur-md text-sm font-medium disabled:opacity-50 border border-white/10"
                >
                  <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                  <span className="hidden sm:inline">{loading ? 'Updating...' : 'Refresh'}</span>
                </button>
              )}
            </div>
          </div>
          
          <div className="mt-8">
            <h2 className="text-3xl font-bold tracking-tight mt-2">Live Dashboard</h2>
            <p className="text-indigo-100 mt-1 max-w-2xl">
              Real-time monitoring of environmental conditions and particulate matter concentrations.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Dashboard */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-10">
        
        {currentView === 'history' ? (
          <HistoryDashboard />
        ) : error ? (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-red-100 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4 text-red-500">
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Data Unavailable</h3>
            <p className="text-gray-500 max-w-sm">{error}</p>
            <button 
              onClick={fetchData} 
              className="mt-6 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* Primary Status Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row">
              <div className={`p-8 md:w-1/3 flex flex-col justify-center border-b md:border-b-0 md:border-r border-gray-100 ${getAqiColor(data?.aqiCategory)} relative overflow-hidden`}>
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Activity size={120} />
                </div>
                <h3 className="text-sm font-bold uppercase tracking-wider mb-2 z-10">Current Status</h3>
                <div className="text-4xl md:text-5xl font-black mb-2 z-10 capitalize">
                  {data?.aqiCategory || 'Pending'}
                </div>
                <div className="text-sm opacity-80 z-10">
                  {lastUpdated ? `Last updated: ${lastUpdated.toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata' })} IST` : 'Waiting for data...'}
                </div>
              </div>
              
              <div className="p-8 md:w-2/3 grid grid-cols-2 gap-8 md:gap-12 bg-white">
                <div>
                  <div className="flex items-center gap-2 text-gray-500 mb-2">
                    <Cloud size={18} />
                    <span className="font-medium">PM2.5 Level</span>
                  </div>
                  <div className="text-4xl font-bold flex items-baseline">
                    {data?.pm25 !== undefined ? data.pm25 : '--'} <span className="text-lg text-gray-400 font-normal ml-1">µg/m³</span>
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 text-gray-500 mb-2">
                    <Wind size={18} />
                    <span className="font-medium">PM10 Level</span>
                  </div>
                  <div className="text-4xl font-bold flex items-baseline">
                    {data?.pm10 !== undefined ? data.pm10 : '--'} <span className="text-lg text-gray-400 font-normal ml-1">µg/m³</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Environmental Conditions Grid */}
            <h3 className="text-xl font-bold text-gray-900 mt-10 mb-4 px-2">Environmental Metrics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard 
                title="Temperature" 
                value={data?.temperature} 
                unit="°C" 
                icon={ThermometerSun} 
                colorClass="bg-orange-50 text-orange-500" 
              />
              <StatCard 
                title="Humidity" 
                value={data?.humidity} 
                unit="%" 
                icon={Droplets} 
                colorClass="bg-blue-50 text-blue-500" 
              />
              <StatCard 
                title="PM2.5" 
                value={data?.pm25} 
                unit="µg/m³" 
                icon={Cloud} 
                colorClass="bg-indigo-50 text-indigo-500" 
              />
              <StatCard 
                title="PM10" 
                value={data?.pm10} 
                unit="µg/m³" 
                icon={Wind} 
                colorClass="bg-teal-50 text-teal-500" 
              />
            </div>
            
            {/* System Info Optional Block */}
            {data?.predictedClassIndex !== undefined && (
              <div className="mt-8 p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between text-sm text-gray-500">
                <div className="flex items-center gap-2">
                  <Activity size={16} />
                  <span>AI Prediction Model Active</span>
                </div>
                <div>
                  Class Index: <span className="font-mono font-bold bg-white px-2 py-1 rounded border border-gray-200">{data.predictedClassIndex}</span>
                </div>
              </div>
            )}
            
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
