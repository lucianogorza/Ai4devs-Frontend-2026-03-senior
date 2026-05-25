import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Card, Spinner } from 'react-bootstrap';
import {
    getInterviewFlow,
    getCandidatesByPosition,
    updateCandidateStage,
    InterviewStep,
    Candidate,
} from '../services/positionService';

const ScoreDots: React.FC<{ score: number }> = ({ score }) => {
    const count = Math.round(score);
    if (count === 0) return <span className="text-muted small">Sin puntuación</span>;
    return (
        <span aria-label={`Puntuación: ${count} de 5`}>
            {Array.from({ length: count }, (_, i) => (
                <span key={i} style={{ color: '#28a745', fontSize: '1rem', marginRight: 2 }}>●</span>
            ))}
        </span>
    );
};

const PositionDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [positionName, setPositionName] = useState<string>('');
    const [steps, setSteps] = useState<InterviewStep[]>([]);
    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [draggedCandidate, setDraggedCandidate] = useState<Candidate | null>(null);
    const [dragError, setDragError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;
        setLoading(true);
        setError(null);

        Promise.all([getInterviewFlow(id), getCandidatesByPosition(id)])
            .then(([flowData, candidatesData]) => {
                setPositionName(flowData.positionName);
                const sorted = [...flowData.interviewFlow.interviewSteps].sort(
                    (a, b) => a.orderIndex - b.orderIndex
                );
                setSteps(sorted);
                setCandidates(candidatesData);
            })
            .catch((err: Error) => {
                setError(err.message || 'Error al cargar los datos de la posición');
            })
            .finally(() => setLoading(false));
    }, [id]);

    const handleDragStart = (candidate: Candidate) => {
        setDraggedCandidate(candidate);
        setDragError(null);
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
    };

    const handleDragEnd = () => {
        setDraggedCandidate(null);
    };

    const handleDrop = async (e: React.DragEvent<HTMLDivElement>, targetStep: InterviewStep) => {
        e.preventDefault();
        if (!draggedCandidate) return;
        if (draggedCandidate.currentInterviewStep === targetStep.name) {
            setDraggedCandidate(null);
            return;
        }

        const previousCandidates = [...candidates];

        setCandidates(prev =>
            prev.map(c =>
                c.applicationId === draggedCandidate.applicationId
                    ? { ...c, currentInterviewStep: targetStep.name }
                    : c
            )
        );
        setDraggedCandidate(null);

        try {
            await updateCandidateStage(
                draggedCandidate.id,
                draggedCandidate.applicationId,
                targetStep.id
            );
        } catch (err) {
            setCandidates(previousCandidates);
            setDragError(err instanceof Error ? err.message : 'Error al mover el candidato');
        }
    };

    if (loading) {
        return (
            <Container className="mt-5 text-center">
                <Spinner animation="border" role="status" />
                <p className="mt-2">Cargando...</p>
            </Container>
        );
    }

    if (error) {
        return (
            <Container className="mt-5">
                <p className="text-danger">{error}</p>
                <button
                    className="btn btn-link p-0"
                    onClick={() => navigate('/positions')}
                    aria-label="Volver al listado de posiciones"
                >
                    ← Volver al listado
                </button>
            </Container>
        );
    }

    return (
        <Container className="mt-4">
            <div className="d-flex align-items-center mb-4 gap-3">
                <button
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => navigate('/positions')}
                    aria-label="Volver al listado de posiciones"
                >
                    ←
                </button>
                <h2 className="mb-0">{positionName}</h2>
            </div>

            {dragError && (
                <div className="alert alert-danger alert-dismissible mb-3" role="alert">
                    {dragError}
                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setDragError(null)}
                        aria-label="Cerrar"
                    />
                </div>
            )}

            {steps.length === 0 ? (
                <p className="text-muted">Este proceso no tiene fases configuradas</p>
            ) : (
                <Row className="g-3">
                        {steps.map((step) => {
                            const stepCandidates = candidates.filter(
                                (c) => c.currentInterviewStep === step.name
                            );
                            const colSize = Math.max(2, Math.floor(12 / steps.length));
                            return (
                                <Col
                                    key={step.id}
                                    xs={12}
                                    md={colSize}
                                >
                                    <div
                                        className="bg-light rounded p-3 h-100"
                                        style={{ minHeight: 200 }}
                                        data-testid={`column-${step.id}`}
                                        onDragOver={handleDragOver}
                                        onDrop={(e) => handleDrop(e, step)}
                                        aria-dropeffect="move"
                                    >
                                        <h6 className="fw-semibold mb-3">{step.name}</h6>
                                        {stepCandidates.map((candidate) => (
                                            <Card
                                                key={candidate.applicationId}
                                                className="mb-2 shadow-sm"
                                                role="article"
                                                aria-label={`Candidato: ${candidate.fullName}`}
                                                draggable
                                                onDragStart={() => handleDragStart(candidate)}
                                                onDragEnd={handleDragEnd}
                                                aria-grabbed={draggedCandidate?.applicationId === candidate.applicationId}
                                                style={{
                                                    opacity: draggedCandidate?.applicationId === candidate.applicationId ? 0.5 : 1,
                                                    cursor: 'grab',
                                                }}
                                            >
                                                <Card.Body className="py-2 px-3">
                                                    <div className="fw-medium">{candidate.fullName}</div>
                                                    <div className="mt-1">
                                                        <ScoreDots score={candidate.averageScore} />
                                                    </div>
                                                </Card.Body>
                                            </Card>
                                        ))}
                                    </div>
                                </Col>
                            );
                        })}
                </Row>
            )}
        </Container>
    );
};

export default PositionDetail;
