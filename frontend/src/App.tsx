import React from 'react';
import './App.css';
import { CandidateForm } from './components/forms/CandidateForm';

function App() {
  return (
    <div className="appShell">
      <main className="appMain">
        <CandidateForm />
      </main>
    </div>
  );
}

export default App;
