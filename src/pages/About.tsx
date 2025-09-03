import React from 'react';
import { Header } from '@/components/Header';
// CartSidebar removed for simplicity
import { useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';

const About = () => {
  const { t } = useLanguage();

  return (
    <div className="bg-white flex flex-col overflow-hidden" style={{ fontFamily: "'NectoMono', monospace" }}>
      <Header />
      
      {/* Hero Section */}
      <div className="w-full max-w-4xl mx-auto px-8 max-md:px-4 pt-12">
        
        {/* Main Title */}
        <div className="text-center mb-16">
          <div className="w-24 h-px bg-[rgba(173,29,24,1)] mx-auto mb-8"></div>
          <p className="text-lg text-gray-700 leading-relaxed max-w-2xl mx-auto">
            {t('aboutContent')}
          </p>
        </div>

        {/* Founder's Story */}
        <div className="mb-20">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-normal text-black mb-6" style={{ fontFamily: "'Junge', serif" }}>{t('ourMission')}</h2>
              <p className="text-gray-700 leading-relaxed mb-6">
                {t('missionContent')}
              </p>
              <p className="text-gray-700 leading-relaxed">
                {t('everyTeaCarefully')}
              </p>
            </div>
            <div className="flex justify-center">
              <div className="w-80 h-80 bg-gray-200 rounded-lg flex items-center justify-center">
                <img 
                  src="https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400&h=400&fit=crop" 
                  alt="Tea plantation in mountains" 
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Philosophy Sections */}
        <div className="space-y-16 mb-20">
          
          {/* Section 1 - Loose Leaf Quality */}
          <div className="grid md:grid-cols-3 gap-8 items-center">
            <div className="md:col-span-2">
              <h3 className="text-2xl font-normal text-black mb-4" style={{ fontFamily: "'Junge', serif" }}>{t('artOfLooseLeaf')}</h3>
              <p className="text-gray-700 leading-relaxed">
                {t('looseLeafContent')}
              </p>
            </div>
            <div className="flex justify-center">
              <div className="w-48 h-48 bg-gray-200 rounded-lg flex items-center justify-center">
                <img 
                  src="https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=300&h=300&fit=crop" 
                  alt="Loose tea leaves" 
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Section 2 - Direct Sourcing */}
          <div className="grid md:grid-cols-3 gap-8 items-center">
            <div className="flex justify-center md:order-1">
              <div className="w-48 h-48 bg-gray-200 rounded-lg flex items-center justify-center">
                <img 
                  src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=300&h=300&fit=crop" 
                  alt="Tea farmer working" 
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
            </div>
            <div className="md:col-span-2 md:order-2">
              <h3 className="text-2xl font-normal text-black mb-4" style={{ fontFamily: "'Junge', serif" }}>{t('directFromSource')}</h3>
              <p className="text-gray-700 leading-relaxed">
                {t('directSourceContent')}
              </p>
            </div>
          </div>

          {/* Section 3 - Exploration */}
          <div className="grid md:grid-cols-3 gap-8 items-center">
            <div className="md:col-span-2">
              <h3 className="text-2xl font-normal text-black mb-4" style={{ fontFamily: "'Junge', serif" }}>{t('continuousDiscovery')}</h3>
              <p className="text-gray-700 leading-relaxed">
                {t('discoveryContent')}
              </p>
            </div>
            <div className="flex justify-center">
              <div className="w-48 h-48 bg-gray-200 rounded-lg flex items-center justify-center">
                <img 
                  src="https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=300&h=300&fit=crop" 
                  alt="Tea ceremony" 
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Values Section */}
        <div className="mb-20">
          <h2 className="text-3xl font-normal text-black text-center mb-12" style={{ fontFamily: "'Junge', serif" }}>{t('whyChooseUs')}</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-white text-2xl font-medium">Q</span>
              </div>
              <h3 className="text-xl font-medium text-black mb-3" style={{ fontFamily: "'Junge', serif" }}>{t('qualityTitle')}</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                {t('qualityContent')}
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-white text-2xl font-medium">S</span>
              </div>
              <h3 className="text-xl font-medium text-black mb-3" style={{ fontFamily: "'Junge', serif" }}>{t('sustainabilityTitle')}</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                {t('sustainabilityContent')}
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-white text-2xl font-medium">T</span>
              </div>
              <h3 className="text-xl font-medium text-black mb-3" style={{ fontFamily: "'Junge', serif" }}>{t('transparencyTitle')}</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                {t('transparencyContent')}
              </p>
            </div>
          </div>
        </div>

        {/* Closing Section */}
        <div className="text-center mb-20">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-3xl font-normal text-black mb-6" style={{ fontFamily: "'Junge', serif" }}>{t('joinOurJourney')}</h2>
            <p className="text-gray-700 leading-relaxed mb-8">
              {t('joinContent')}
            </p>
            <div className="w-32 h-px bg-[rgba(173,29,24,1)] mx-auto"></div>
          </div>
        </div>
      </div>

      {/* Decorative Image Section */}
      <div className="w-screen relative left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] flex justify-center mb-16">
        <img
          src="https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=800&h=300&fit=crop"
          alt="Tea plantation landscape"
          className="w-full max-w-4xl h-64 object-cover"
        />
      </div>

      {/* Cart sidebar removed for demo */}
    </div>
  );
};

export default About;