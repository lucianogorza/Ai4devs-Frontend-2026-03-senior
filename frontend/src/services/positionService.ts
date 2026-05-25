// URL real del backend: prefijo /position (singular), rutas en minúsculas
const BASE_URL = 'http://localhost:3010';

export interface InterviewStep {
  id: number;
  interviewFlowId: number;
  interviewTypeId: number;
  name: string;
  orderIndex: number;
}

export interface InterviewFlowResponse {
  positionName: string;
  interviewFlow: {
    id: number;
    description: string;
    interviewSteps: InterviewStep[];
  };
}

export interface Candidate {
  fullName: string;
  currentInterviewStep: string;
  averageScore: number;
  applicationId: number;
  id: number;
}

export const getInterviewFlow = async (positionId: string): Promise<InterviewFlowResponse> => {
  const res = await fetch(`${BASE_URL}/position/${positionId}/interviewflow`);
  if (!res.ok) throw new Error('Error al obtener el flujo de entrevistas');
  const data = await res.json();
  // El controlador envuelve la respuesta: { interviewFlow: { positionName, interviewFlow: {...} } }
  return data.interviewFlow as InterviewFlowResponse;
};

export const getCandidatesByPosition = async (positionId: string): Promise<Candidate[]> => {
  const res = await fetch(`${BASE_URL}/position/${positionId}/candidates`);
  if (!res.ok) throw new Error('Error al obtener los candidatos');
  return res.json() as Promise<Candidate[]>;
};

export interface UpdateStageResponse {
  message: string;
  data: {
    id: number;
    positionId: number;
    candidateId: number;
    applicationDate: string;
    currentInterviewStep: number;
    notes: string | null;
    interviews: unknown[];
  };
}

export const updateCandidateStage = async (
  candidateId: number,
  applicationId: number,
  newInterviewStepId: number
): Promise<UpdateStageResponse> => {
  const res = await fetch(`${BASE_URL}/candidates/${candidateId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicationId: String(applicationId),
      currentInterviewStep: String(newInterviewStepId),
    }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error((errorData as { message?: string }).message || 'Error al actualizar la fase del candidato');
  }
  return res.json();
};
