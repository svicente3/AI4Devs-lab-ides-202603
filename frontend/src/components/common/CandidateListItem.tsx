import React from 'react';
import type { CandidateResponse } from '../../types';
import styles from './CandidateListItem.module.css';

interface CandidateListItemProps {
  candidate: CandidateResponse;
}

export const CandidateListItem: React.FC<CandidateListItemProps> = ({ candidate }) => {
  return (
    <div className={styles.candidateItem}>
      <div className={styles.primaryInfo}>
        <div className={styles.nameSection}>
          <h3 className={styles.name}>
            {candidate.firstName} {candidate.lastName}
          </h3>
          <span className={`${styles.status} ${candidate.status === 'REJECTED' ? styles.statusRejected : ''}`}>
            {candidate.status}
          </span>
        </div>
        <div className={styles.contactInfo}>
          <p>
            <strong>Email:</strong> {candidate.email}
          </p>
          {candidate.phone && (
            <p>
              <strong>Phone:</strong> {candidate.phone}
            </p>
          )}
        </div>
      </div>

      <div className={styles.collapsibleSections}>
        {candidate.education.length > 0 ? (
          <details className={styles.detailsSection}>
            <summary className={styles.summary}>
              Education ({candidate.education.length})
            </summary>
            <div className={styles.content}>
              {candidate.education.map((edu) => (
                <div key={edu.id} className={styles.educationItem}>
                  <p>
                    <strong>{edu.institution}</strong>
                  </p>
                  <p>{edu.degree} in {edu.fieldOfStudy}</p>
                  {(edu.startDate || edu.endDate) && (
                    <p className={styles.dates}>
                      {edu.startDate && new Date(edu.startDate).getFullYear()}
                      {edu.endDate && ` - ${new Date(edu.endDate).getFullYear()}`}
                      {edu.endDate === null && edu.startDate && ' - Present'}
                    </p>
                  )}
                  {edu.description && (
                    <p className={styles.description}>{edu.description}</p>
                  )}
                </div>
              ))}
            </div>
          </details>
        ) : (
          <p className={styles.emptyState}>No education records</p>
        )}

        {candidate.experience.length > 0 ? (
          <details className={styles.detailsSection}>
            <summary className={styles.summary}>
              Experience ({candidate.experience.length})
            </summary>
            <div className={styles.content}>
              {candidate.experience.map((exp) => (
                <div key={exp.id} className={styles.experienceItem}>
                  <p>
                    <strong>{exp.jobTitle}</strong> at <strong>{exp.companyName}</strong>
                  </p>
                  <p className={styles.dates}>
                    {new Date(exp.startDate).getFullYear()}
                    {exp.endDate ? ` - ${new Date(exp.endDate).getFullYear()}` : ' - Present'}
                  </p>
                  {exp.description && (
                    <p className={styles.description}>{exp.description}</p>
                  )}
                </div>
              ))}
            </div>
          </details>
        ) : (
          <p className={styles.emptyState}>No experience records</p>
        )}
      </div>
    </div>
  );
};
