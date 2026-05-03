import React, { useEffect, useState } from 'react';
import styles from './HomePage.module.css';
import { CandidateListItem } from '../components/common/CandidateListItem';
import { CandidateResponse } from '../types';

interface HomePageProps {
  onAddCandidate: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onAddCandidate }) => {
  const [candidates, setCandidates] = useState<CandidateResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCandidates = async () => {
      try {
        setLoading(true);
        setError(null);

        const baseUrl = process.env.REACT_APP_API_URL?.trim() || '/api';
        const url = `${baseUrl.replace(/\/$/, '')}/candidates`;

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(`Failed to fetch candidates (${response.status})`);
        }

        const data = await response.json();

        // Handle both array and object responses
        const candidateList = Array.isArray(data) ? data : data.data || [];

        // Sort by createdAt descending (newest first)
        const sorted = candidateList.sort(
          (a:any , b:any) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );

        setCandidates(sorted);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load candidates';
        setError(message);
        console.error('Error fetching candidates:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCandidates();
  }, []);

  return (
    <div className={styles.homePage}>
      <header className={styles.header}>
        <h1 className={styles.mainTitle}>ATS</h1>
        <button className={styles.addButton} onClick={onAddCandidate}>
          + Add Candidate
        </button>
      </header>

      <section className={styles.candidatesSection}>
        <h2 className={styles.sectionTitle}>Candidates</h2>

        {loading && <div className={styles.loading}>Loading candidates...</div>}

        {error && <div className={styles.error}>{error}</div>}

        {!loading && !error && candidates.length === 0 && (
          <div className={styles.empty}>
            <p>No candidates yet.</p>
            <button className={styles.addButtonSecondary} onClick={onAddCandidate}>
              Add your first candidate
            </button>
          </div>
        )}

        {!loading && !error && candidates.length > 0 && (
          <div className={styles.candidatesList}>
            {candidates.map((candidate) => (
              <CandidateListItem key={candidate.id} candidate={candidate} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
