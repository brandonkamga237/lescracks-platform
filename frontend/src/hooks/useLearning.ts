import { useState } from 'react';

import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { api } from '@/services/api';
import type { CourseCardItem, ExamRegistration } from '@/services/types';

const dayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });

export interface ExamStep {
  registration: ExamRegistration;
  to: string;
  text: string;
  action: string;
}

function examStep(registration: ExamRegistration, now: number): ExamStep | null {
  const to = `/examens/${encodeURIComponent(registration.examSlug)}`;
  if (registration.status === 'SITTING') return { registration, to: `${to}/epreuve`, text: 'Ton épreuve est commencée : le décompte continue.', action: 'Reprendre l’épreuve' };
  if (registration.status === 'OPEN') {
    if (registration.opensAt && now < Date.parse(registration.opensAt)) {
      return { registration, to, text: `Ta prochaine tentative s’ouvre le ${dayFormat.format(new Date(registration.opensAt))}.`, action: 'Voir l’examen' };
    }
    return { registration, to, text: 'Ton accès est ouvert. Démarre quand tu es prêt.', action: 'Ouvrir l’examen' };
  }
  if (registration.status === 'PENDING') return { registration, to, text: 'Toutes les copies sont prises pour le moment : l’équipe t’écrit dès que la tienne est prête.', action: 'Voir l’examen' };
  return null;
}

export interface Learning {
  loading: boolean;
  /** The exams the member can act on, a sitting in progress first. */
  exams: ExamStep[];
  /** The courses they started and have not finished. */
  courses: CourseCardItem[];
  /** Every course of the catalogue, for the shelves that suggest the next one. */
  catalogue: CourseCardItem[];
  registered: Set<string>;
}

/** What the member is doing in the courses and the exams, read once for every block of the dashboard. */
export function useLearning(): Learning {
  const { user } = useSession();
  const [now] = useState(() => Date.now());
  const courses = useApi((signal) => api.courses({ size: 50 }, signal), [], `my-courses:${user?.id}`);
  const registrations = useApi((signal) => api.myExamRegistrations(signal), [], `my-exams:${user?.id}`);

  const catalogue = courses.data?.courses.content ?? [];
  const exams = (registrations.data ?? []).map((registration) => examStep(registration, now))
    .filter((step): step is ExamStep => step !== null)
    .sort((a, b) => Number(b.registration.status === 'SITTING') - Number(a.registration.status === 'SITTING'));
  return {
    loading: (courses.loading && !courses.data) || (registrations.loading && !registrations.data),
    exams,
    courses: catalogue.filter((course) => course.done !== null && course.done > 0 && course.done < course.lessons),
    catalogue,
    registered: new Set((registrations.data ?? []).filter((registration) => registration.status !== 'WITHDRAWN' && registration.status !== 'REFUSED').map((registration) => registration.examSlug)),
  };
}
