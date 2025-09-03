import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSupabaseAuth } from '@/context/SupabaseAuthContext';

const Auth = () => {
  const navigate = useNavigate();
  const { user } = useSupabaseAuth();

  useEffect(() => {
    // If user is already logged in, redirect to home
    if (user) {
      navigate('/');
    } else {
      // Redirect to Supabase auth page
      navigate('/auth');
    }
  }, [user, navigate]);

  // This will redirect to SupabaseAuth page
  return null;
};

export default Auth;