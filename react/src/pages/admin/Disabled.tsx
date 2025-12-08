import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { LoadingSpinner } from '../../components/LoadingSpinner';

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
    return <LoadingSpinner size="lg" message="Memeriksa status fitur..." />;
  }

  if (!data || data.isEnabled) {
    return (
      <div style={{
        fontFamily: 'Arial, sans-serif',
        textAlign: 'center',
        padding: '2rem',
        background: '#f5f5f5',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          maxWidth: '600px',
          margin: '0 auto',
          background: 'white',
          padding: '2rem',
          borderRadius: '8px'
        }}>
          <h1 style={{ color: '#e74c3c' }}>Fitur Tersedia</h1>
          <p>Fitur ini sedang aktif dan tersedia untuk digunakan.</p>
          <p>
            <a href="/explore" style={{ color: '#3498db', textDecoration: 'none' }}>Kembali ke Explore</a>
          </p>
        </div>
      </div>
    );
  }

  const title = data.isGlobal ? 'Fitur Dimatikan Secara Global' : 'Fitur Anda Dimatikan';
  const message = data.isGlobal 
    ? 'Fitur ini telah dimatikan secara global oleh administrator.'
    : 'Fitur ini telah dimatikan untuk akun Anda.';

  return (
    <div style={{
      fontFamily: 'Arial, sans-serif',
      textAlign: 'center',
      padding: '2rem',
      background: '#f5f5f5',
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      <div style={{
        maxWidth: '600px',
        margin: '0 auto',
        background: 'white',
        padding: '2rem',
        borderRadius: '8px'
      }}>
        <h1 style={{ color: '#e74c3c' }}>{title}</h1>
        <p>{message}</p>
        
        {data.reason && (
          <div style={{
            background: '#f8f9fa',
            padding: '1rem',
            borderRadius: '4px',
            margin: '1rem 0',
            textAlign: 'left'
          }}>
            <strong>Alasan:</strong><br />
            {data.reason}
          </div>
        )}

        <div style={{
          background: '#f8f9fa',
          padding: '1rem',
          borderRadius: '4px',
          margin: '1rem 0',
          textAlign: 'left'
        }}>
          <strong>Debug Info:</strong><br />
          Feature: {feature}<br />
          User ID: {userId}<br />
          Global Disabled: {data.isGlobal ? 'Yes' : 'No'}<br />
          Status: Disabled
        </div>

        <p>
          <a href="/explore" style={{ color: '#3498db', textDecoration: 'none' }}>Kembali ke Explore</a>
        </p>
      </div>
    </div>
  );
};

export default Disabled;