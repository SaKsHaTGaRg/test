import React , { useState } from 'react';

export default function App() {
  const [bbox, setBbox] = useState('-80.00,43.18,-79.65,43.38');
  const [stationCode, setStationCode] = useState('');
  const [utilityType, setUtilityType] = useState('');
  const [radiusMeters, setRadiusMeters] = useState('250');
  
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
  
    const fetchTickets = async () => {
      setLoading(true);
      setError('');
      try {
        const queryParams = new URLSearchParams({bbox, radiusMeters});
        if(stationCode) queryParams.append('stationCode', stationCode);
        if(utilityType) queryParams.append('utilityType', utilityType);

        const response = await fetch(`http://localhost:3000/tickets/conflicts?{queryParams}`);
        if (!response.ok) {
          throw new Error(`Error: ${response.statusText}`);
        }

        const result = await response.json();
        setDate(result);
      } catch (err: any) {
        setError(err.message || 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    const getRiskBadgeColor = (riskLevel: string) => {
      switch (riskLevel) {
        case 'High':
          return 'red';
        case 'Medium':
          return 'orange';
        default:
          return 'green';
      }
    }
    

    return (
      <div className="p-8 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">utility ticket validator</h1>

        <div className="mb-4"> 
          <input 
          value={bbox}
          onChange={(e) => setBbox(e.target.value)}
          className="border p-2 w-full" 
          placeholder="bbox (minLng,minLat,maxLng,maxLat)" 
          />
        </div>
        
        <div className="mb-4">
          <input
          value={stationCode}
          onChange={(e) => setStationCode(e.target.value)}
          className="border p-2 w-full" 
          placeholder="station code (optional)" 
          />
        </div>
        <select
          value={utilityType}
          onChange={(e) => setUtilityType(e.target.value)}
          className="border p-2 w-full mb-4"
        >
          <option value="">All utility types</option>
          <option value="SANITARY">SANITARY</option>
          <option value="GAS">GAS</option>
          <option value="WATER">WATER</option>
          <option value="TELECOM">ELECTRIC</option>
        </select>

        <input
          value={radiusMeters}
          onChange={(e) => setRadiusMeters(e.target.value)}
          className="border p-2 w-full mb-4"
          placeholder="radius in meters (default 250)"
        />
        
        <button
          onClick={fetchTickets}
          className="bg-blue-500 text-white p-2 rounded"
          disabled={loading}
        >
          {loading ? 'Loading...' : 'Fetch Tickets'}
        </button>

        {error && <p className="text-red-500 mt-4">{error}</p>}
        
        {data && data.summary && (
          <div className="mt-4">
            <h2 className="text-xl font-bold mb-2">Summary</h2>
            <p>Total Tickets: {data.summary.total}</p>
            <p>High Risk: {data.summary.highRisk}</p>
            <p>Medium Risk: {data.summary.mediumRisk}</p>
            <p>Low Risk: {data.summary.lowRisk}</p>
          </div>
        )}

        {data && data.tickets && (
          <div className="mt-4">
            <h2 className="text-xl font-bold mb-2">Tickets</h2>
            <table className="w-full border">
              <thead>
                <tr>
                  <th className="border p-2">Ticket No</th>
                  <th className="border p-2">Status</th>
                  <th className="border p-2">Priority</th>
                  <th className="border p-2">Station Code</th>
                  <th className="border p-2">Utility Type</th>
                  <th className="border p-2">Risk Level</th>
                </tr>
              </thead>
              <tbody>
                {data.tickets.map((ticket: any) => (
                  <tr key={ticket.id}>
                    <td className="border p-2">{ticket.ticketNo}</td>
                    <td className="border p-2">{ticket.status}</td>
                    <td className="border p-2">{ticket.priority}</td>
                    <td className="border p-2">{ticket.stationCode}</td>
                    <td className="border p-2">{ticket.utilityType}</td>
                    <td className="border p-2">
                      <span
                        className="text-white px-2 py-1 rounded"
                        style={{ backgroundColor: getRiskBadgeColor(ticket.riskLevel) }}
                      >
                        {ticket.riskLevel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
} 
