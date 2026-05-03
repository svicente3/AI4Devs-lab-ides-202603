import React, { useState } from 'react';
import './App.css';
import { HomePage } from './pages/HomePage';
import { CandidateForm } from './components/forms/CandidateForm';

type PageType = 'home' | 'add-candidate';

function App() {
  const [currentPage, setCurrentPage] = useState<PageType>('home');

  const handleNavigateHome = () => {
    setCurrentPage('home');
  };

  const handleAddCandidate = () => {
    setCurrentPage('add-candidate');
  };

  return (
    <div className="appShell">
      <main className="appMain">
        {currentPage === 'home' ? (
          <HomePage onAddCandidate={handleAddCandidate} />
        ) : (
          <CandidateForm onNavigateHome={handleNavigateHome} />
        )}
      </main>
    </div>
  );
}

export default App;
