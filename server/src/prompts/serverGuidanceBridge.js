import { getGuidanceForLevel, RESEARCHER_GUIDANCE_STEPS } from '@equitygrid/ai';

export function getResearcherGuidance(level = 'BEGINNER') {
  return getGuidanceForLevel(level);
}

export function getAllGuidanceSteps() {
  return RESEARCHER_GUIDANCE_STEPS;
}
