import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api/node';

const Disabled: React.FC = () => {
  const [searchParams] = useSearchParams();
  const feature = searchParams.get('feature')?.toUpperCase(); 
  const userId = searchParams.get('userId');
  const [data, setData] = useState<{ isEnabled: boolean; reason: string | null; isGlobal: boolean } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (feature && userId) {
      axios.get(`${API_BASE_URL}/admin/feature-access/user/${userId}/feature/${feature}`)
        .then(response => {
          setData(response.data);
          setLoading(false);
        })
        .catch(error => {
          console.error('Error fetching feature access:', error);
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, [feature, userId]);

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#00AA5B',
        color: 'white',
        fontSize: '24px'
      }}>
        Loading...
      </div>
    );
  }

  if (!data || data.isEnabled) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: '#00AA5B',
        color: 'white',
        fontSize: '24px'
      }}>
        Fitur ini tersedia.
      </div>
    );
  }

  const message = data.isGlobal
    ? `Fitur dimatikan secara Global : ${data.reason || 'Tidak ada alasan'}`
    : `Fitur anda dimatikan : ${data.reason || 'Tidak ada alasan'}`;

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      backgroundColor: '#00AA5B',
      color: 'white',
      fontSize: '24px',
      textAlign: 'center',
      padding: '20px',
      fontFamily: 'Arial, sans-serif'
    }}>
      {message}
    </div>
  );
};

export default Disabled;