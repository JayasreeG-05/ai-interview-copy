// import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
// // import { Question, Evaluation, TranscriptEntry, FinalReport } from '../types/interview';
// // import { generateQuestions, evaluateAnswer, generateReport } from '../ai-interview-room/lib/openai';

// interface InterviewContextType {
//   stage: 'lobby' | 'interviewing' | 'report';
//   jobRole: string;
//   experienceLevel: string;
//   interviewType: string;
//   questions: Question[];
//   currentQuestionIndex: number;
//   evaluations: Evaluation[];
//   transcript: TranscriptEntry[];
//   finalReport: FinalReport | null;
//   isAIThinking: boolean;
//   setJobRole: (role: string) => void;
//   setExperienceLevel: (level: string) => void;
//   setInterviewType: (type: string) => void;
//   startInterview: () => Promise<void>;
//   submitAnswer: (answer: string) => Promise<void>;
//   endInterview: () => Promise<void>;
//   resetInterview: () => void;
// }

// const InterviewContext = createContext<InterviewContextType | null>(null);

// export function useInterview() {
//   const ctx = useContext(InterviewContext);
//   if (!ctx) throw new Error('useInterview must be used within InterviewProvider');
//   return ctx;
// }

// export function InterviewProvider({ children }: { children: ReactNode }) {
//   const [stage, setStage] = useState<'lobby' | 'interviewing' | 'report'>('lobby');
//   const [jobRole, setJobRole] = useState('Full Stack Developer');
//   const [experienceLevel, setExperienceLevel] = useState('Mid-Level');
//   const [interviewType, setInterviewType] = useState('Technical');
//   const [questions, setQuestions] = useState<Question[]>([]);
//   const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
//   const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
//   const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
//   const [finalReport, setFinalReport] = useState<FinalReport | null>(null);
//   const [isAIThinking, setIsAIThinking] = useState(false);

//   const addToTranscript = useCallback(
//     (role: 'ai' | 'candidate', content: string, evaluation?: Evaluation) => {
//       setTranscript((prev) => [
//         ...prev,
//         {
//           id: Date.now().toString() + Math.random().toString(36).slice(2),
//           role,
//           content,
//           timestamp: new Date(),
//           evaluation,
//         },
//       ]);
//     },
//     []
//   );

//   const startInterview = useCallback(async () => {
//     setIsAIThinking(true);
//     try {
//       const qs = await generateQuestions(jobRole, experienceLevel, interviewType);
//       setQuestions(qs);
//       setCurrentQuestionIndex(0);
//       setEvaluations([]);
//       setTranscript([]);
//       setFinalReport(null);
//       setStage('interviewing');
//       addToTranscript('ai', qs[0].question);
//     } catch (e) {
//       console.error('Failed to start interview:', e);
//     } finally {
//       setIsAIThinking(false);
//     }
//   }, [jobRole, experienceLevel, interviewType, addToTranscript]);

//   const submitAnswer = useCallback(
//     async (answer: string) => {
//       if (!answer.trim() || isAIThinking) return;

//       addToTranscript('candidate', answer);
//       setIsAIThinking(true);

//       try {
//         const currentQuestion = questions[currentQuestionIndex];
//         const previousScores = evaluations.map((e) => e.score);

//         const evaluation = await evaluateAnswer(
//           jobRole,
//           currentQuestion.question,
//           answer,
//           previousScores
//         );
//         const newEvaluations = [...evaluations, evaluation];
//         setEvaluations(newEvaluations);

//         addToTranscript(
//           'ai',
//           `Score: ${evaluation.score}/10 — ${evaluation.level}\n✓ ${evaluation.strengths}\n✗ ${evaluation.missing_points}`,
//           evaluation
//         );

//         const nextIndex = currentQuestionIndex + 1;

//         if (nextIndex < questions.length) {
//           setCurrentQuestionIndex(nextIndex);
//           setTimeout(() => {
//             addToTranscript('ai', questions[nextIndex].question);
//             setIsAIThinking(false);
//           }, 1500);
//         } else {
//           // Generate final report
//           const report = await generateReport(jobRole, experienceLevel, newEvaluations, questions);
//           setFinalReport(report);
//           setStage('report');
//           setIsAIThinking(false);
//         }
//       } catch (e) {
//         console.error('Failed to evaluate:', e);
//         setIsAIThinking(false);
//       }
//     },
//     [questions, currentQuestionIndex, evaluations, isAIThinking, jobRole, experienceLevel, addToTranscript]
//   );

//   const endInterview = useCallback(async () => {
//     setIsAIThinking(true);
//     try {
//       const report = await generateReport(jobRole, experienceLevel, evaluations, questions);
//       setFinalReport(report);
//       setStage('report');
//     } catch (e) {
//       console.error('Failed to generate report:', e);
//     } finally {
//       setIsAIThinking(false);
//     }
//   }, [jobRole, experienceLevel, evaluations, questions]);

//   const resetInterview = useCallback(() => {
//     setStage('lobby');
//     setQuestions([]);
//     setCurrentQuestionIndex(0);
//     setEvaluations([]);
//     setTranscript([]);
//     setFinalReport(null);
//     setIsAIThinking(false);
//   }, []);

//   return (
//     <InterviewContext.Provider
//       value={{
//         stage, jobRole, experienceLevel, interviewType,
//         questions, currentQuestionIndex, evaluations, transcript,
//         finalReport, isAIThinking,
//         setJobRole, setExperienceLevel, setInterviewType,
//         startInterview, submitAnswer, endInterview, resetInterview,
//       }}
//     >
//       {children}
//     </InterviewContext.Provider>
//   );
// }
