import React from 'react';
// import { SignIn, SignUp, useAuth } from '@clerk/clerk-react';
import { Navigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const ClerkAuth = () => {
  // const { isSignedIn } = useAuth();
  const isSignedIn = false;

  // Redirect to home if already signed in
  if (isSignedIn) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-2xl font-bold text-center mb-8">Welcome to Mori Tea</h1>
          
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>
            
            <TabsContent value="signin">
              <div className="p-6 text-center">
                <h2 className="text-xl font-semibold mb-4">Authentication Temporarily Disabled</h2>
                <p className="text-gray-600">Authentication system is currently disabled for payment processing optimization.</p>
              </div>
            </TabsContent>
            
            <TabsContent value="signup">
              <div className="p-6 text-center">
                <h2 className="text-xl font-semibold mb-4">Authentication Temporarily Disabled</h2>
                <p className="text-gray-600">Authentication system is currently disabled for payment processing optimization.</p>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default ClerkAuth;