'use client';

import { useRouter } from 'next/navigation';
import { ReviewProjectCard } from './review-project-card';

interface Project {
  id: string;
  name: string;
  updated_at: string;
  certCount: number;
}

export function ReviewProjectsClient({ projects }: { projects: Project[] }) {
  const router = useRouter();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {projects.map((project) => (
        <ReviewProjectCard
          key={project.id}
          project={project}
          onClick={() => router.push(`/review/project/${project.id}`)}
        />
      ))}
    </div>
  );
}
