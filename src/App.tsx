import { useState, useEffect } from 'react';
import { Language, i18nService } from './i18n/i18nService';
import { Home } from './components/Home/Home';
import { Scanner } from './components/Scanner/Scanner';
import { MyMedicines } from './components/MyMedicines/MyMedicines';
import { PwaStatus } from './components/Layout/PwaStatus';
import './styles/globals.css';

export function App() {
  const [language, setLanguage] = useState<Language>(
    i18nService.getDefaultLanguage()
  );
  const [currentPage, setCurrentPage] = useState<'home' | 'scan' | 'medicines'>(
    new URLSearchParams(window.location.search).get('action') === 'scan'
      ? 'scan'
      : 'home'
  );

  useEffect(() => {
    i18nService.setPreferredLanguage(language);
  }, [language]);

  const handleLanguageChange = (newLanguage: Language) => {
    setLanguage(newLanguage);
  };

  const handleScanClick = () => {
    setCurrentPage('scan');
  };

  const handleMyMedicinesClick = () => {
    setCurrentPage('medicines');
  };

  const handleHome = () => {
    setCurrentPage('home');
  };

  return (
    <div className="app">
      <PwaStatus language={language} />
      {currentPage === 'home' && (
        <Home
          language={language}
          onLanguageChange={handleLanguageChange}
          onScanClick={handleScanClick}
          onMyMedicinesClick={handleMyMedicinesClick}
        />
      )}

      {currentPage === 'scan' && (
        <Scanner language={language} onBack={handleHome} />
      )}

      {currentPage === 'medicines' && (
        <MyMedicines language={language} onBack={handleHome} />
      )}
    </div>
  );
}

export default App;
